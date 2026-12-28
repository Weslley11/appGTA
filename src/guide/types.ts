/** How far a claim can be trusted: several guides agree, only one says so, or they contradict each other. */
export type Trust = "ok" | "one" | "split";

export const TRUST_LABEL: Record<Trust, string> = {
  ok: "Várias fontes",
  one: "Uma fonte só",
  split: "Fontes divergem",
};

/** A location on our own map that a guide entry points to. */
export type Pin = { id: string; label: string };
