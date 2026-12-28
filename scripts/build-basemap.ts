/**
 * The vector base map: land, shallows, sand, parks, built-up ground, buildings, roads and railways
 * from public/data/*.json (map units), simplified, moved to MapLibre's longitude/latitude and cut into
 * vector tiles (public/basemap/<z>/<x>/<y>.pbf) the map draws on the GPU. Being vectors, streets and
 * buildings stay sharp at every zoom; being tiles, a phone reads only the part on screen instead of
 * the whole 11 MB of shapes.
 * Run again when those data files change:
 *
 *   node scripts/build-basemap.ts
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { GeoJSONVT } from "@maplibre/geojson-vt";
import { fromGeojsonVt } from "@maplibre/vt-pbf";
import simplify from "simplify-js";
import { OFFSET, TILES, unitsToLngLat, WORLD } from "../src/coords.ts";

type XY = [number, number];
type Feature = {
  type: "Feature";
  properties: Record<string, string>;
  geometry: { type: string; coordinates: unknown };
};

const read = <T>(name: string): T => JSON.parse(readFileSync(`public/data/${name}.json`, "utf8")) as T;
const round = (v: number) => Math.round(v * 1e5) / 1e5;
const toLL = (pts: XY[], tolerance: number): XY[] =>
  simplify(
    pts.map(([x, y]) => ({ x, y })),
    tolerance,
    true,
  ).map(({ x, y }) => {
    const p = unitsToLngLat(x, y);
    return [round(p.lng), round(p.lat)];
  });
const ring = (pts: XY[], tolerance: number) => {
  const r = toLL(pts, tolerance);
  if (r.length && (r[0][0] !== r.at(-1)![0] || r[0][1] !== r.at(-1)![1])) r.push(r[0]);
  return r.length >= 4 ? r : null;
};

/**
 * Shapes traced from the poster follow its pixels, a staircase that shows when zoomed in. Two rounds
 * of Chaikin corner cutting (each corner replaced by points at 1/4 and 3/4 of its sides) turn it into
 * the smooth edge the poster's artist drew.
 */
const chaikin = (pts: XY[], rounds = 2): XY[] => {
  let p = pts.at(-1)![0] === pts[0][0] && pts.at(-1)![1] === pts[0][1] ? pts.slice(0, -1) : pts;
  for (let k = 0; k < rounds && p.length >= 3; k++) {
    const next: XY[] = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[(i + 1) % p.length];
      next.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
    }
    p = next;
  }
  return p;
};
/** A poster-traced ring: the pixel staircase dropped first (under one poster pixel, 1/12 unit), then rounded. */
const smooth = (r: XY[]): XY[] =>
  chaikin(
    simplify(
      r.map(([x, y]) => ({ x, y })),
      0.07,
      true,
    ).map(({ x, y }): XY => [x, y]),
  );

const out: Feature[] = [];
const polygon = (layer: string, rings: XY[][], tolerance: number, extra: Record<string, string> = {}) => {
  const rs = rings.map((r) => ring(r, tolerance)).filter((r): r is XY[] => !!r);
  if (rs.length)
    out.push({ type: "Feature", properties: { layer, ...extra }, geometry: { type: "Polygon", coordinates: rs } });
};
const line = (layer: string, pts: XY[], tolerance: number, kind?: string) => {
  const l = toLL(pts, tolerance);
  if (l.length >= 2)
    out.push({
      type: "Feature",
      properties: kind ? { layer, kind } : { layer },
      geometry: { type: "LineString", coordinates: l },
    });
};

for (const poly of read<XY[][][]>("land")) polygon("land", poly, 0.05);
const surface = read<{ features: { properties: { layer: string }; geometry: { coordinates: XY[][] } }[] }>("surface");
// Drawn bottom to top in this order, so it matters here too: geojson-vt keeps feature order.
for (const layer of ["shallow", "sand"])
  for (const f of surface.features) if (f.properties.layer === layer) polygon(layer, f.geometry.coordinates, 0.04);
// Built-up ground, parks and every street as areas, traced from the poster (scripts/tiles/streets.py):
// the poster draws far more streets than data/roads.json has lines for.
const streets = read<Record<"urban" | "park" | "road" | "highway", XY[][][]>>("streets");
for (const rings of streets.urban) polygon("urban", rings.map(smooth), 0.02);
for (const f of surface.features)
  if (f.properties.layer === "paved") polygon("paved", f.geometry.coordinates.map(smooth), 0.02);
for (const rings of streets.park) polygon("park", rings.map(smooth), 0.02);
// Buildings traced from Rockstar's poster (scripts/tiles/buildings.py). The poster, like the game's own
// map, draws two blues: the dark one is taken as a building you can go into.
const buildings = read<{ features: { properties: { enterable: boolean }; geometry: { coordinates: XY[][] } }[] }>(
  "buildings",
);
for (const f of buildings.features)
  polygon("building", f.geometry.coordinates, 0.01, { enterable: f.properties.enterable ? "1" : "0" });
for (const rings of streets.road) polygon("street-area", rings.map(smooth), 0.01);
for (const rings of streets.highway) polygon("highway-area", rings.map(smooth), 0.01);
for (const f of read<{ features: { geometry: { coordinates: XY[] } }[] }>("rails").features)
  line("rail", f.geometry.coordinates, 0.03);
const roads = read<{ features: { properties: { kind: string }; geometry: { coordinates: XY[] } }[] }>("roads");
for (const kind of ["minor", "street", "main", "highway"])
  for (const f of roads.features) if (f.properties.kind === kind) line("road", f.geometry.coordinates, 0.025, kind);

// One tile layer per map layer, each from the zoom where src/basemap.ts starts drawing it.
const MIN_ZOOM = 3;
const MAX_ZOOM = 8; // 1/128 of a map unit, under a pixel at the closest zoom; MapLibre stretches these past it
const EXTENT = 4096;
const FROM: Record<string, number> = { building: 4, rail: 4, "street-area": 5, "highway-area": 5 };
const ROAD_FROM: Record<string, number> = { minor: 5, street: 4 };

const names = [...new Set(out.map((f) => f.properties.layer))];
const cut = names.map((name) => ({
  name,
  tiles: new GeoJSONVT(
    {
      type: "FeatureCollection",
      features: out.filter((f) => f.properties.layer === name),
    } as GeoJSON.FeatureCollection,
    { maxZoom: MAX_ZOOM, indexMaxZoom: 5, indexMaxPoints: 0, extent: EXTENT, buffer: 64, tolerance: 1.5 },
  ),
}));

rmSync("public/basemap", { recursive: true, force: true });
let files = 0,
  bytes = 0;
for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
  // Every tile the raster map covers gets a file, even an empty one: a missing file is a failed request.
  const tileOf = (units: number) => Math.floor(((units + OFFSET) / WORLD) * 2 ** z);
  for (let x = tileOf(TILES.minX); x <= tileOf(TILES.maxX); x++) {
    mkdirSync(`public/basemap/${z}/${x}`, { recursive: true });
    for (let y = tileOf(TILES.minY); y <= tileOf(TILES.maxY); y++) {
      const layers: Parameters<typeof fromGeojsonVt>[0] = {};
      for (const { name, tiles } of cut) {
        const tile = z >= (FROM[name] ?? 0) ? tiles.getTile(z, x, y) : null;
        if (!tile) continue;
        const features = tile.features.filter((f) => z >= (ROAD_FROM[String(f.tags?.kind)] ?? 0));
        if (features.length) layers[name] = { ...tile, features } as typeof tile;
      }
      const pbf = fromGeojsonVt(layers, { version: 2, extent: EXTENT });
      writeFileSync(`public/basemap/${z}/${x}/${y}.pbf`, pbf);
      files++;
      bytes += pbf.length;
    }
  }
}
console.log(`basemap: ${out.length} features, ${files} tiles, ${(bytes / 1e6).toFixed(1)} MB`);
