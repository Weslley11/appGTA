import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TROPHIES } from "../trophies";
import { CHECKS, closedPercent, progressOf } from "./checklist";
import { PHASES } from "./roadmap";
import { ROUTES, STARTS, buildRoute, lengthKm, orderStops, toStops, type Spot } from "./routes";
import { SECRETS } from "./secrets";
import { TIPS } from "./tips";

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}.json`, "utf8")) as Spot[];
const items = [...read("locations"), ...read("places")];
const ids = new Set(items.map((it) => it.id));
const routes = new Set(ROUTES.map((r) => r.id));

describe("the guide's content", () => {
  it("has the game's 55 trophies by tier, each with a tip", () => {
    const tier = (l: string) => TROPHIES.filter((t) => t.level === l).length;
    expect([tier("platinum"), tier("gold"), tier("silver"), tier("bronze")]).toEqual([1, 2, 6, 46]);
    expect(TROPHIES.filter((t) => t.hidden)).toHaveLength(28);
    expect(Object.keys(TIPS).sort()).toEqual(TROPHIES.map((t) => t.id).sort());
  });

  it("covers the 35 lines of the 100%, which add up to 100", () => {
    expect(CHECKS).toHaveLength(35);
    expect(closedPercent((c) => c.need)).toBe(100);
    expect(closedPercent(() => 0)).toBe(0);
  });

  it("only points at locations and routes that exist", () => {
    const pins = [...Object.values(TIPS), ...SECRETS].flatMap((e) => e.pins ?? []).map((p) => p.id);
    const used = [...Object.values(TIPS), ...CHECKS, ...SECRETS].flatMap((e) => (e.route ? [e.route] : []));
    expect(pins.filter((id) => !ids.has(id))).toEqual([]);
    expect(used.filter((id) => !routes.has(id))).toEqual([]);
  });

  it("gives every tickable entry its own id", () => {
    const all = [...PHASES.flatMap((p) => p.steps), ...SECRETS].map((e) => e.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("takes the larger of the typed and the marked count, up to the target", () => {
    const c = CHECKS.find((x) => x.id === "flamingos")!;
    expect(progressOf(c, 12, 30)).toBe(30);
    expect(progressOf(c, 120, 30)).toBe(100);
  });
});

describe("routes", () => {
  it("visit every location once, whatever the start", () => {
    for (const def of ROUTES)
      for (const start of STARTS) {
        const got = buildRoute(def, items, start).flatMap((s) => s.ids);
        const want = def.ids
          ? [...def.ids, ...(def.last ? [def.last] : [])]
          : items.filter((it) => it.type && def.types!.includes(it.type)).map((it) => it.id);
        expect(want.length, def.id).toBeGreaterThan(0);
        expect([...got].sort(), def.id).toEqual([...want].sort());
      }
  });

  it("group the three trials of a drone site, and leave the summit meditation for last", () => {
    const route = (id: string) =>
      buildRoute(
        ROUTES.find((r) => r.id === id)!,
        items,
        STARTS[0],
      );
    expect(route("drones").map((s) => s.ids.length)).toEqual(Array(14).fill(3));
    expect(route("meditacao").at(-1)!.ids).toEqual(["meditation-010"]);
  });

  it("untangle a crossed path", () => {
    const spot = (id: string, x: number, y: number): Spot => ({ id, name: id, kind: "k", x, y });
    const stops = toStops([spot("a", 1, 0), spot("b", -2, 0), spot("c", 5, 0), spot("d", -3, 0)]);
    const start = { x: 0, y: 0 };
    const length = lengthKm([start, ...orderStops(stops, start)]) / 0.032;
    expect(length).toBeCloseTo(11);
  });
});
