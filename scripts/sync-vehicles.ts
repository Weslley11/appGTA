/**
 * The vehicle list and its photos, from LeonidaPedia (leonidapedia.wiki): every vehicle in the game's
 * Progress menu, with the game's own Portuguese name and description. Writes src/vehicles/vehicles.json
 * and public/vehicles/<id>.webp. Run by hand: node scripts/sync-vehicles.ts
 * Photos already here are kept; delete one to fetch it again.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Vehicle } from "../src/vehicles/vehicles.ts";

const SITE = "https://leonidapedia.wiki";
const OUT = "src/vehicles/vehicles.json";
const PHOTOS = "public/vehicles";
const AT_ONCE = 4; // it's a fan site: go easy on it

async function get(path: string, tries = 3): Promise<Response> {
  const r = await fetch(SITE + path);
  if (r.ok) return r;
  if (tries <= 1) throw new Error(`${path}: ${r.status}`);
  await new Promise((done) => setTimeout(done, 2000));
  return get(path, tries - 1);
}
const html = async (path: string) => (await get(path)).text();

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const text = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/g, (all, n: string) => NAMED[n] ?? all)
    .replace(/\s+/g, " ")
    .trim();
const first = (s: string, re: RegExp) => text(re.exec(s)?.[1] ?? "");

type Card = { id: string; slug: string; type: string; photo: string; en: string; standout: boolean };

/** One card per vehicle on a list page. */
const cards = (page: string, standout: boolean): Card[] =>
  page
    .split("<article ")
    .slice(1)
    .map((a) => ({
      id: first(a, /\/vehicles\/([^"]+)"/),
      slug: first(a, /href="\/vehicles\/([^"]+)"/),
      type: first(a, /data-g="([^"]*)"/),
      photo: first(a, /<img[^>]* src="([^"]+)"/),
      en: first(a, /class="sx-link"[^>]*>([\s\S]*?)<\/a>/),
      standout,
    }));

/** A row of the fact table, by its Portuguese heading. */
const fact = (page: string, name: string) =>
  first(page, new RegExp(`<th scope="row">${name}(?: <span[^>]*>[^<]*</span>)?</th><td>([\\s\\S]*?)</td>`));
const meter = (page: string, name: string) => {
  const v = /^([\d,.]+) \/ 10$/.exec(fact(page, name))?.[1];
  return v ? Number(v.replace(",", ".")) : null;
};

async function vehicle(c: Card): Promise<Vehicle> {
  const page = await html(`/pt-br/vehicles/${c.slug}`);
  const file = `${PHOTOS}/${c.id}.webp`;
  if (!existsSync(file)) {
    const bytes = Buffer.from(await (await get(c.photo)).arrayBuffer());
    if (bytes.toString("latin1", 8, 12) !== "WEBP") throw new Error(`${c.photo}: not a WebP`);
    writeFileSync(file, bytes);
  }
  const name = first(page, /<h1[^>]*>([\s\S]*?)<\/h1>/);
  const price = /<th scope="row">List price[^<]*<\/th><td>\$([\d,]+)/.exec(page)?.[1];
  const based = fact(page, "Versão exclusiva de");
  return {
    id: c.id,
    name,
    ...(c.en !== name && { en: c.en }),
    type: c.type,
    class: fact(page, "Classe no menu"),
    ...(c.standout && { standout: true as const }),
    ...(based && { based }),
    text: first(page, /<blockquote class="game-text">([\s\S]*?)<\/blockquote>/),
    ...(price && { price: Number(price.replaceAll(",", "")) }),
    stats: ["Velocidade", "Aceleração", "Manuseio no asfalto", "Manuseio off-road", "Força"].map((n) => meter(page, n)),
  };
}

mkdirSync(PHOTOS, { recursive: true });
const list = [...cards(await html("/vehicles/"), false), ...cards(await html("/vehicles/standouts"), true)];
const done: Vehicle[] = new Array<Vehicle>(list.length);
let next = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (next < list.length) {
      const i = next++;
      done[i] = await vehicle(list[i]);
      if (i % 50 === 0) console.log(`${i}/${list.length}`);
    }
  }),
);
// A few one-offs are filed under "Other": they go with the model they are made from.
for (const v of done) if (v.type === "Other") v.type = done.find((b) => b.name === v.based)?.type ?? "Service";
if (new Set(done.map((v) => v.id)).size !== done.length) throw new Error("two vehicles share an id");
writeFileSync(OUT, `[\n${done.map((v) => JSON.stringify(v)).join(",\n")}\n]\n`);
console.log(`${done.length} vehicles, ${readFileSync(OUT).length} bytes`);
