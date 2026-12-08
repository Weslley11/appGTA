import { describe, expect, it } from "vitest";
import { enterableByRule } from "./interiors";

describe("enterableByRule", () => {
  it("counts shops, bars and safehouses as places you can go into", () => {
    expect(enterableByRule({ type: "Ammu-Nation" })).toBe(true);
    expect(enterableByRule({ type: "Bar" })).toBe(true);
    expect(enterableByRule({ type: "safehouse" })).toBe(true);
  });
  it("leaves out street things", () => {
    expect(enterableByRule({ type: "ATM" })).toBe(false);
    expect(enterableByRule({ type: "Street food" })).toBe(false);
  });
  it("trusts a description that says it has an interior", () => {
    expect(enterableByRule({ type: "Landmark", description: "A hotel with a fully enterable interior." })).toBe(true);
  });
});
