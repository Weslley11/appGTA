/**
 * What the app reads at start, put together at build time (vite.config.ts) instead of on the phone:
 *   - the data: locations and places already merged, translated and placed in their districts, without
 *     the fields only the scripts use. One file opens the app; the texts come in a second, for the map;
 *   - the icon file: every category icon in one request instead of dozens.
 * They get content-hashed names, so a phone downloads them again only when they change.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { compileData, type Item } from "../src/data";
import { vehicleFinder } from "../src/vehicles/match";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as never;

/** Tells each vehicle on the map which of the game's vehicles it is, for its photo and its sheet. */
function withVehicles(locations: Item[]) {
  const find = vehicleFinder(read("src/vehicles/vehicles.json"));
  return locations.map((it) => (it.kind === "vehicle" ? { ...it, vehicle: find(it.name) } : it));
}

export function buildAppData() {
  const { core, details } = compileData(
    read("public/data/categories.json"),
    withVehicles(read("public/data/locations.json")),
    read("public/data/places.json"),
    read("public/data/districts.json"),
    read("public/icons/pins/index.json"),
    read("public/data/l10n-pt-BR.json"),
  );
  return { core: JSON.stringify(core), details: JSON.stringify(details) };
}

/** Category icons as SVG text, by category. */
export const buildIcons = () =>
  JSON.stringify(
    Object.fromEntries(
      readdirSync("public/icons")
        .filter((f) => f.endsWith(".svg"))
        .sort()
        .map((f) => [f.slice(0, -4), readFileSync(`public/icons/${f}`, "utf8")]),
    ),
  );

/** Short hash of the files under some folders, by name and size: tile links carry it, so they can be cached for good. */
export function folderVersion(...dirs: string[]) {
  const h = createHash("sha256");
  for (const dir of dirs)
    for (const f of (readdirSync(dir, { recursive: true }) as string[]).sort()) {
      const s = statSync(`${dir}/${f}`);
      if (s.isFile()) h.update(`${dir}/${f}:${s.size};`);
    }
  return h.digest("hex").slice(0, 8);
}
