import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROUTES, STARTS, buildRoute, type Spot } from "./routes";
import { SECRETS } from "./secrets";
import { closeUp, placeIn, tilesOf, viewOf, WILD, type Point } from "./snap";
import { TIPS } from "./tips";

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}.json`, "utf8")) as Spot[];
const items = [...read("locations"), ...read("places")];
const inside = (n: number) => n >= 0 && n <= 1;

describe("the guide's map pictures", () => {
  it("cover their window with tiles that exist, with every point in it", () => {
    const pins = [...Object.values(TIPS), ...SECRETS].flatMap((e) => e.pins ?? []).map((p) => p.id);
    const places: Point[][] = items.filter((it) => pins.includes(it.id)).map((it) => [it]);
    const routes: Point[][] = ROUTES.map((r) => buildRoute(r, items, STARTS[0]));
    const wrong: string[] = [];
    for (const points of [...places, ...routes, ...routes.flat().map((p) => [p])])
      for (const [width, pixels] of [
        [72, undefined],
        [80, 160],
      ] as const) {
        const view = viewOf(points, width, 4 / 3);
        const tiles = tilesOf(view, pixels);
        for (const t of tiles) if (!existsSync(`public/${t.path}`)) wrong.push(t.path);
        for (const p of points) {
          const at = placeIn(view, p);
          if (!inside(at.left) || !inside(at.top)) wrong.push(`outside: ${p.x},${p.y}`);
          if (
            !tiles.some(
              (t) => at.left >= t.left && at.left <= t.left + t.width && at.top >= t.top && at.top <= t.top + t.height,
            )
          )
            wrong.push(`no tile: ${p.x},${p.y}`);
        }
      }
    expect(wrong).toEqual([]);
  });

  it("have a close-up for every place (scripts/build-guide-snaps.ts)", () => {
    const pins = [...Object.values(TIPS), ...SECRETS].flatMap((e) => e.pins ?? []).map((p) => p.id);
    expect(pins.filter((id) => !existsSync(`public/${closeUp(id)}`))).toEqual([]);
    expect([...WILD].filter((id) => !pins.includes(id))).toEqual([]);
  });

  it("stay on the drawn map near its edges", () => {
    const view = viewOf([{ x: 165, y: 795 }], 72, 16 / 9);
    expect(view.x).toBe(160);
    expect(view.y + view.h).toBe(800);
  });
});
