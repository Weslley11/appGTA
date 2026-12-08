// Which places you can walk into. There is no complete public list, so this is a rule of thumb by
// type (shops, bars, clubs, gyms, safehouses...), plus anything whose description says it has an
// interior, plus the player's own corrections, kept in the browser.
import type { Item } from "./data";

/** Types whose places have an interior in the game, as far as players have reported. */
const ENTER_TYPES = new Set(
  [
    "Ammu-Nation",
    "Arcade",
    "Bank",
    "Bar",
    "Cinema",
    "Clothes shop",
    "Comics",
    "Convenience store",
    "Electronics",
    "Garage",
    "Gym",
    "Hair salon",
    "Hospital",
    "Liquor store",
    "Mod shop",
    "Nightclub",
    "Pay 'n' Spray",
    "Phone Store",
    "Pool",
    "Safehouse",
    "Shoe shop",
    "Shooting range",
    "Tattoo parlour",
  ].map((t) => t.toLowerCase()),
);
const SAYS_INTERIOR = /\b(enterable|fully enterable|interior you can|can be entered|go inside)\b/i;

const KEY = "gta6-interiors";
type Marks = Record<string, boolean>;
const load = (): Marks => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Marks) ?? {};
  } catch {
    return {};
  }
};
let marks = load();

/** What the rule says, before any correction. */
export const enterableByRule = (it: Pick<Item, "type" | "description">) =>
  ENTER_TYPES.has((it.type ?? "").toLowerCase()) || SAYS_INTERIOR.test(it.description ?? "");

export type EnterInfo = { enterable: boolean; source: "rule" | "mine" };

export function enterInfo(it: Item): EnterInfo {
  const mine = marks[it.id];
  return mine === undefined ? { enterable: enterableByRule(it), source: "rule" } : { enterable: mine, source: "mine" };
}
export const isEnterable = (it: Item) => enterInfo(it).enterable;

/** Saves the player's own answer; setting it back to what the rule says forgets the correction. */
export function markEnterable(it: Item, enterable: boolean) {
  marks = { ...marks };
  if (enterable === enterableByRule(it)) delete marks[it.id];
  else marks[it.id] = enterable;
  try {
    localStorage.setItem(KEY, JSON.stringify(marks));
  } catch {
    /* private mode: kept for this visit only */
  }
}
