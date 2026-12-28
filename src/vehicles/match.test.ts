import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { vehicleFinder } from "./match";
import type { Vehicle } from "./vehicles";

const vehicles = JSON.parse(readFileSync("src/vehicles/vehicles.json", "utf8")) as Vehicle[];
const find = vehicleFinder(vehicles);

describe("vehicleFinder", () => {
  it("reads the year and the maker in any order, and skips notes in brackets", () => {
    expect(find("Karin Futo '85 (scrap)")).toBe("85-karin-futo");
    expect(find("Infernus 1996")).toBe("96-pegassi-infernus");
  });
  it("tells a one-off from the model it is made from", () => {
    expect(find("Maibatsu Punk Putter Caddy")).toBe("punk-putter-caddy");
    expect(find("Maibatsu Caddy")).toBe("maibatsu-caddy");
  });
  it("doesn't guess: another maker, another year or a vague name finds nothing", () => {
    expect(find("Buckingham DH-7 Iron Mule")).toBeUndefined();
    expect(find("Vapid Riata '70")).toBeUndefined();
    expect(find("Military Helicopter")).toBeUndefined();
  });
});

it("every vehicle has a photo", () => {
  for (const v of vehicles) expect(readFileSync(`public/vehicles/${v.id}.webp`).length).toBeGreaterThan(500);
});
