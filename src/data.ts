import { districtAt } from "./geo";
import { mergePlaces } from "./merge";
import { KIND_PT } from "./i18n";
import { localize, type L10n } from "./l10n";
export type Kind = { key: string; name: string; colour: string; icon: string; group: string; pinnable: boolean };
export type Item = {
  id: string;
  kind: string;
  x: number;
  y: number;
  name: string;
  type?: string;
  description?: string;
  area?: string;
  real_life?: string;
  /** Exact real-world spot, when known; links use it instead of searching the address. */
  real_life_lat?: number;
  real_life_lng?: number;
  real_life_street_view_pano?: string;
  service?: string;
  screenshot?: string | null;
  /** For a vehicle: which one of the game's it is (src/vehicles/vehicles.json), when its name says so. */
  vehicle?: string;
  /** Pin image slug in icons/pins/, or null to draw the category badge. */
  pin: string | null;
  /** The district whose outline contains it (data/districts.json), if any. */
  district?: string;
  /** Search areas, for something that roams rather than sits at the pin: [x, y, radius] in map units. */
  areas?: [x: number, y: number, r: number][];
  /** Set when only the Ultimate Edition has it. */
  edition?: "ultimate";
  /** The name to show, in Portuguese when it is descriptive (src/l10n.ts). */
  label: string;
  /** Portuguese type and description, where there is an up-to-date translation. */
  l10n?: { type?: string; description?: string };
};
export type District = { name: string; x: number; y: number; rings: [number, number][][] };

const json = async <T>(path: string): Promise<T> => {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json() as Promise<T>;
};

// Pins: hand-drawn map pins in icons/pins/<type>.webp, listed in icons/pins/index.json.
// A location's type is its id without the number (bank-001 is a bank). Types without their
// own pin borrow a close one; anything left uses the category badge.
const PIN_ALIASES: Record<string, string> = {
  comics: "magazine",
  "cafe-takeout": "street-food",
  "food-and-drink": "bar",
  "phone-store": "electronics",
  parachuting: "base-jump",
  "gang-compound": "gang-operation",
  "vehicle-mod-shop": "pay-n-spray",
};
const KIND_PINS: Record<string, string> = {
  card: "collectible-card",
  magazine: "magazine",
  bookswap: "book-swap",
  waink: "waink-curiosity",
  food: "bar",
  transport: "bus-stop",
  safehouse: "safehouse",
  fence: "fence",
  loot: "yellow-loot-box",
  watch: "luxury-watch",
  easteregg: "easter-egg",
};

const typeOf = (id: string) => id.replace(/-\d+$/, "");

/** For each id type, the category most of its locations are in (hidden-package-* is mostly "package"). */
export function usualKinds(items: { id: string; kind: string }[]): Map<string, string> {
  const tally = new Map<string, Map<string, number>>();
  for (const it of items) {
    const t = tally.get(typeOf(it.id)) ?? new Map<string, number>();
    t.set(it.kind, (t.get(it.kind) ?? 0) + 1);
    tally.set(typeOf(it.id), t);
  }
  return new Map([...tally].map(([type, t]) => [type, [...t].sort((a, b) => b[1] - a[1])[0][0]]));
}

/**
 * The pin slug for a location: its own type's pin, a close stand-in, its category's pin, or null.
 * A location filed under another category than its type usually is (a card with a hidden-package id)
 * gets its category's pin, so the pin matches what it is rather than how it was numbered.
 */
export function pinFor(
  it: { id: string; kind: string },
  pinNames: Set<string>,
  usual?: Map<string, string>,
): string | null {
  const type = typeOf(it.id);
  const want = PIN_ALIASES[type] ?? (type.startsWith("card-") ? "collectible-card" : type);
  const typeFits = !usual || usual.get(type) === undefined || usual.get(type) === it.kind;
  if (typeFits && pinNames.has(want)) return want;
  const fallback = KIND_PINS[it.kind];
  return fallback && pinNames.has(fallback) ? fallback : null;
}

type Raw = Omit<Item, "pin" | "label" | "l10n">;
/** What the hub, the filters and the pins need; the rest is only read in a popup or a search. */
const CORE = ["id", "kind", "x", "y", "name", "label", "type", "pin", "district", "areas", "edition"] as const;
const DETAILS = [
  "description",
  "l10n",
  "area",
  "real_life",
  "real_life_lat",
  "real_life_lng",
  "real_life_street_view_pano",
  "service",
  "screenshot",
  "vehicle",
] as const;
type Core = Pick<Item, (typeof CORE)[number]>;
type Details = Pick<Item, (typeof DETAILS)[number]>;

/**
 * Everything worked out ahead of time by the build (scripts/app-bundle.ts), so opening the app is a
 * download and a JSON.parse: merging the lists, finding each location's district and checking each
 * translation took a phone seconds. Two files: `core` to open the app, `details` (same order) for the map.
 */
export function compileData(
  cats: { groups: string[]; kinds: Kind[] },
  locations: Raw[],
  places: Raw[],
  districts: District[],
  pinList: string[],
  l10n: L10n,
) {
  const known = new Set(cats.kinds.map((k) => k.key));
  const pinNames = new Set(pinList);
  const { items: all, merged } = mergePlaces(locations, places);
  const shown = all.filter((it) => known.has(it.kind));
  const usual = usualKinds(shown);
  const items = shown.map((it): Item => ({
    ...it,
    pin: pinFor(it, pinNames, usual),
    district: districtAt(it.x, it.y, districts),
    ...localize(it, l10n),
  }));
  // Empty fields are left out, except `pin`, where null means "draw the badge".
  const pick = (it: Item, fields: readonly (keyof Item)[]) =>
    Object.fromEntries<unknown>(
      fields
        .map((f): [string, unknown] => [f, it[f]])
        .filter(([f, v]) => f === "pin" || (v !== undefined && v !== null && v !== "")),
    );
  return {
    core: {
      cats: {
        ...cats,
        kinds: cats.kinds.map((k) => ({ ...k, name: KIND_PT[k.key] ?? l10n.kinds?.[k.key] ?? k.name })),
      },
      // Most labels are the name itself: loadData puts those back.
      items: items.map((it) => pick(it.label === it.name ? { ...it, label: "" } : it, CORE) as Core),
      merged: [...merged],
      districts,
      facts: l10n.facts ?? {},
    },
    details: items.map((it) => pick(it, DETAILS) as Details),
  };
}
type Compiled = ReturnType<typeof compileData>;

async function fillDetails(items: Item[], url: string) {
  const details = await json<Compiled["details"]>(url);
  items.forEach((it, i) => Object.assign(it, details[i]));
}

export async function loadData(url: string, detailsUrl: string) {
  const { cats, items: core, merged, districts, facts } = await json<Compiled["core"]>(url);
  const items: Item[] = core.map((it) => ({ ...it, label: it.label || it.name }));
  let details: Promise<void> | undefined;
  const catBy: Record<string, Kind> = Object.fromEntries(cats.kinds.map((k) => [k.key, k]));

  const counts: Record<string, number> = {};
  const tally: Record<string, Record<string, number>> = {};
  for (const it of items) {
    counts[it.kind] = (counts[it.kind] ?? 0) + 1;
    if (it.pin) {
      const t = (tally[it.kind] ??= {});
      t[it.pin] = (t[it.pin] ?? 0) + 1;
    }
  }
  // The legend shows, for each category, the pin most of its items use.
  const kindPin: Record<string, string> = Object.fromEntries(
    Object.entries(tally).map(([k, t]) => [k, Object.entries(t).sort((a, b) => b[1] - a[1])[0][0]]),
  );

  const shownKinds = cats.kinds.filter((k) => counts[k.key]);
  return {
    groups: cats.groups.filter((g) => shownKinds.some((k) => k.group === g)),
    catBy,
    items,
    counts,
    kindPin,
    shownKinds,
    districts,
    defaultKinds: shownKinds.filter((k) => k.group !== "Places").map((k) => k.key),
    /** Place ids folded into a location (src/merge.ts), so old ?id= links still open it. */
    merged: new Map(merged),
    /** A description's fact label ("Take value") in Portuguese. */
    factLabel: (label: string) => facts[label] || label,
    /** Fills in every item's texts, photo and real-world place. Fetched once, however often it's called. */
    loadDetails: () => (details ??= fillDetails(items, detailsUrl)),
  };
}
export type Data = Awaited<ReturnType<typeof loadData>>;
