import type { Vehicle } from "./vehicles.ts";

const words = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
const YEAR = /['’](\d\d)(?!\d)|\b(?:19|20)(\d\d)\b/;
const yearOf = (s: string) => {
  const m = YEAR.exec(s);
  return m?.[1] ?? m?.[2];
};
const english = (v: Vehicle) => v.en ?? v.name;

/**
 * Finds which of the game's vehicles a map location is, from the name a player gave it: "Maibatsu Punk
 * Putter Caddy", "Dominator Buggy '67 (Standard)". Every word of the vehicle's name must be there, the
 * maker and the year being optional; another maker or another year rules it out. The fullest match wins,
 * so a one-off is never taken for the model it is made from. No sure match gives undefined.
 */
export function vehicleFinder(vehicles: Vehicle[]) {
  const regular = vehicles.filter((v) => !v.standout);
  const maker = (v: Vehicle) => {
    const w = words(english(v).replace(YEAR, " "));
    return w.length > 1 ? w[0] : undefined;
  };
  const makers = new Set(regular.map(maker));
  const makerByName = new Map(regular.map((v) => [v.name, maker(v)]));
  const known = vehicles.map((v) => {
    const all = words(english(v).replace(YEAR, " "));
    return {
      id: v.id,
      year: yearOf(english(v)),
      standout: !!v.standout,
      maker: v.standout ? makerByName.get(v.based ?? "") : maker(v),
      words: v.standout || all.length < 2 ? all : all.slice(1),
    };
  });

  return (name: string): string | undefined => {
    const has = new Set(words(name.replace(YEAR, " ")));
    const year = yearOf(name);
    const named = [...has].filter((w) => makers.has(w));
    let best: string | undefined;
    let top = 0;
    let tied = false;
    for (const k of known) {
      if (!k.words.every((w) => has.has(w))) continue;
      if (named.length && k.maker && !named.includes(k.maker)) continue;
      if (year && k.year !== year && !k.standout) continue;
      const score = k.words.length * 4 + (year && k.year === year ? 2 : 0) + (!year && k.year ? 0 : 1);
      if (score > top) [best, top, tied] = [k.id, score, false];
      else if (score === top) tied = true;
    }
    return tied ? undefined : best;
  };
}
