/**
 * The vector base map: land, shallows, sand, parks, built-up ground, buildings, roads and railways
 * from public/data/*.json (map units), simplified and moved to MapLibre's longitude/latitude, in one
 * file the map draws on the GPU. Being vectors, streets and buildings stay sharp at every zoom.
 * Run again when those data files change:
 *
 *   node scripts/build-basemap.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import simplify from "simplify-js";
import { unitsToLngLat } from "../src/coords.ts";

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
for (const rings of streets.urban) polygon("urban", rings, 0.03);
for (const f of surface.features) if (f.properties.layer === "paved") polygon("paved", f.geometry.coordinates, 0.04);
for (const rings of streets.park) polygon("park", rings, 0.03);
// Buildings traced from Rockstar's poster (scripts/tiles/buildings.py). The poster, like the game's own
// map, draws two blues: the dark one is taken as a building you can go into.
const buildings = read<{ features: { properties: { enterable: boolean }; geometry: { coordinates: XY[][] } }[] }>(
  "buildings",
);
for (const f of buildings.features)
  polygon("building", f.geometry.coordinates, 0.01, { enterable: f.properties.enterable ? "1" : "0" });
for (const rings of streets.road) polygon("street-area", rings, 0.015);
for (const rings of streets.highway) polygon("highway-area", rings, 0.015);
for (const f of read<{ features: { geometry: { coordinates: XY[] } }[] }>("rails").features)
  line("rail", f.geometry.coordinates, 0.03);
const roads = read<{ features: { properties: { kind: string }; geometry: { coordinates: XY[] } }[] }>("roads");
for (const kind of ["minor", "street", "main", "highway"])
  for (const f of roads.features) if (f.properties.kind === kind) line("road", f.geometry.coordinates, 0.025, kind);

// Buildings go in a file of their own: the "Oficial" style needs only them, for "where can I go in".
const save = (name: string, features: Feature[]) => {
  writeFileSync(`public/data/${name}`, JSON.stringify({ type: "FeatureCollection", features }));
  console.log(`${name}: ${features.length} features`);
};
save(
  "basemap.json",
  out.filter((f) => f.properties.layer !== "building"),
);
save(
  "basemap-buildings.json",
  out.filter((f) => f.properties.layer === "building"),
);
