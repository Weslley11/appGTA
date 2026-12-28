/**
 * Street names for the map. No data set names Leonida's streets, but bus stops do: "Catalan Blvd - C" is
 * a stop on Catalan Boulevard. Each stop is snapped to the nearest road line (data/roads.json) and the
 * stretch of road around it carries the name, for the map to letter along the street. Run again when
 * locations or roads change:
 *
 *   node scripts/build-streetnames.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { unitsToLngLat } from "../src/coords.ts";

type XY = [number, number];
const read = <T>(name: string): T => JSON.parse(readFileSync(`public/data/${name}.json`, "utf8")) as T;

const SNAP = 1.2; // map units: a stop further than this from any road names nothing
const REACH = 7; // map units of road named on each side of the stop

const stops = read<{ name: string; type: string; x: number; y: number }[]>("locations")
  .filter((l) => /^bus stop$/i.test(l.type ?? ""))
  .map((l) => ({ street: l.name.replace(/\s*-\s*[A-Z0-9]{1,2}$/, "").trim(), x: l.x, y: l.y }))
  .filter((s) => s.street && !/^(bus stop|stop)$/i.test(s.street));
const roads = read<{ features: { properties: { kind: string }; geometry: { coordinates: XY[] } }[] }>(
  "roads",
).features.map((f) => f.geometry.coordinates);

/** Nearest point on any road: which road, which segment, how far along it, and the distance. */
function snap(x: number, y: number) {
  let best = { road: -1, seg: 0, t: 0, d: Infinity };
  roads.forEach((line, road) => {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = line[i],
        [bx, by] = line[i + 1];
      const dx = bx - ax,
        dy = by - ay,
        len2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      const d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
      if (d < best.d) best = { road, seg: i, t, d };
    }
  });
  return best;
}

/** The part of a line within `reach` units (along it) of a point on segment `seg` at fraction `t`. */
function around(line: XY[], seg: number, t: number, reach: number): XY[] {
  const lerp = (a: XY, b: XY, f: number): XY => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const at = lerp(line[seg], line[seg + 1], t);
  const walk = (dir: 1 | -1) => {
    const out: XY[] = [];
    let left = reach,
      prev = at,
      i = dir === 1 ? seg + 1 : seg;
    while (i >= 0 && i < line.length) {
      const d = Math.hypot(line[i][0] - prev[0], line[i][1] - prev[1]);
      if (d >= left) {
        out.push(lerp(prev, line[i], left / d));
        break;
      }
      out.push(line[i]);
      left -= d;
      prev = line[i];
      i += dir;
    }
    return out;
  };
  return [...walk(-1).reverse(), at, ...walk(1)];
}

const features = [];
for (const s of stops) {
  const hit = snap(s.x, s.y);
  if (hit.d > SNAP) continue;
  let part = around(roads[hit.road], hit.seg, hit.t, REACH);
  if (part.length < 2) continue;
  // The map letters the name as a picture along the line, which it can't flip: run lines west to east.
  if (part[part.length - 1][0] < part[0][0]) part = part.reverse();
  features.push({
    type: "Feature",
    properties: { name: s.street },
    geometry: {
      type: "LineString",
      coordinates: part.map(([x, y]) => {
        const p = unitsToLngLat(x, y);
        return [Math.round(p.lng * 1e5) / 1e5, Math.round(p.lat * 1e5) / 1e5];
      }),
    },
  });
}
writeFileSync("public/data/streetnames.json", JSON.stringify({ type: "FeatureCollection", features }));
console.log(
  `streetnames.json: ${features.length} stretches, ${new Set(features.map((f) => f.properties.name)).size} streets, from ${stops.length} stops`,
);
