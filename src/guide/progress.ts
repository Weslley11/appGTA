import { createSignal, untrack } from "solid-js";
import type { AppState } from "../state";
import { ROUTES, STARTS, buildRoute, type Stop } from "./routes";

const KEY = "gta6-guide";
type Saved = { done: string[]; counts: Record<string, number>; start: string; route?: string; at: number };
const EMPTY: Saved = { done: [], counts: {}, start: "vice", at: 0 };

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null;
    return { ...EMPTY, ...raw };
  } catch {
    return EMPTY;
  }
}

/** Guide progress on this device: roadmap steps ticked, 100% counts typed in, and the route being followed. */
const [saved, setSaved] = createSignal<Saved>(load());
const save = (change: Partial<Saved>) => {
  const next = { ...untrack(saved), ...change };
  setSaved(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: keep it in memory only */
  }
};

export const isDone = (id: string) => saved().done.includes(id);
export function toggleDone(id: string) {
  const { done } = untrack(saved);
  save({ done: done.includes(id) ? done.filter((d) => d !== id) : [...done, id] });
}
export const countOf = (id: string) => saved().counts[id] ?? 0;
export const setCount = (id: string, n: number) =>
  save({ counts: { ...untrack(saved).counts, [id]: Math.max(0, Math.floor(n) || 0) } });

export type Tab = "roteiro" | "cem" | "segredos" | "rotas";
export const [tab, setTab] = createSignal<Tab>("roteiro");
/** The route open in the Rotas tab. */
export const [shownRoute, setShownRoute] = createSignal<string | undefined>(undefined);

export const startId = () => saved().start;
export const setStart = (id: string) => save({ start: id });

export const routeId = () => saved().route;
export const routeAt = () => saved().at;
export const follow = (route: string, at: number) => save({ route, at });
export const stopFollowing = () => save({ route: undefined, at: 0 });

const cache = new Map<string, Stop[]>();
/** The ordered stops of a route from the chosen start. The data never changes after load, so each is built once. */
export function stopsOf(app: AppState, id: string, start: string): Stop[] {
  const key = `${id}/${start}`;
  let stops = cache.get(key);
  if (!stops) {
    const def = ROUTES.find((r) => r.id === id);
    stops = def ? buildRoute(def, app.data.items, STARTS.find((s) => s.id === start) ?? STARTS[0]) : [];
    cache.set(key, stops);
  }
  return stops;
}

/** Opens a route in the guide, from wherever the button was. */
export function openRoute(app: AppState, id: string) {
  setTab("rotas");
  setShownRoute(id);
  app.setPage("guide");
}
