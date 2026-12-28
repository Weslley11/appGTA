import { describe, expect, it } from "vitest";
import { compileData, pinFor, usualKinds } from "./data";

const pins = new Set(["bank", "collectible-card", "magazine", "street-food", "bar"]);

describe("pinFor", () => {
  it("uses the pin named after the location's type", () => {
    expect(pinFor({ id: "bank-001", kind: "bank" }, pins)).toBe("bank");
  });

  it("maps every card series to the collectible card pin", () => {
    expect(pinFor({ id: "card-vice-city-narcos-006", kind: "card" }, pins)).toBe("collectible-card");
  });

  it("uses an alias for types without their own pin", () => {
    expect(pinFor({ id: "comics-001", kind: "magazine" }, pins)).toBe("magazine");
    expect(pinFor({ id: "cafe-takeout-012", kind: "food" }, pins)).toBe("street-food");
  });

  it("falls back to the category's pin, e.g. for places with L-numbered ids", () => {
    expect(pinFor({ id: "L42", kind: "food" }, pins)).toBe("bar");
  });

  it("returns null when nothing fits, so the map draws the category badge", () => {
    expect(pinFor({ id: "meteorite-001", kind: "meteorite" }, pins)).toBeNull();
  });
});

describe("usualKinds and mismatched categories", () => {
  const items = [
    { id: "hidden-package-001", kind: "card" },
    { id: "hidden-package-002", kind: "package" },
    { id: "hidden-package-003", kind: "package" },
  ];
  const usual = usualKinds(items);
  const withPackagePin = new Set([...pins, "hidden-package"]);

  it("finds the category most locations of an id type are in", () => {
    expect(usual.get("hidden-package")).toBe("package");
  });

  it("gives a location filed under another category its category's pin", () => {
    expect(pinFor(items[0], withPackagePin, usual)).toBe("collectible-card");
    expect(pinFor(items[1], withPackagePin, usual)).toBe("hidden-package");
  });
});

describe("compileData", () => {
  const cats = {
    groups: ["Places"],
    kinds: [{ key: "shop", name: "Shops", colour: "#fff", icon: "x", group: "Places", pinnable: false }],
  };
  const at = { kind: "shop", x: 1, y: 1 };
  const { core, details } = compileData(
    cats,
    [
      { ...at, id: "clothing-001", name: "Stock 305", description: "A store.", area: "" },
      { ...at, id: "x-001", kind: "unknown", name: "Not shown" },
    ],
    [{ ...at, id: "L1", x: 50, name: "Marina", screenshot: null, real_life: "Miami Marina" }],
    [{ name: "Hamlet", x: 1, y: 1, rings: [[[0, 0], [2, 0], [2, 2], [0, 2]]] }], // prettier-ignore
    [],
    { names: { Marina: "A marina" } },
  );

  it("keeps the opening file to what the hub and the pins need, and the texts in step with it", () => {
    expect(core.items.map((it) => it.id)).toEqual(["L1", "clothing-001"]);
    expect(core.items[0]).toEqual({ ...at, id: "L1", x: 50, name: "Marina", label: "A marina", pin: null });
    expect(core.items[1].district).toBe("Hamlet");
    expect(details).toEqual([{ real_life: "Miami Marina" }, { description: "A store." }]);
  });
});
