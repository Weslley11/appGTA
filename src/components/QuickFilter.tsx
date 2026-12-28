import { For } from "solid-js";
import { useApp } from "../state";

/** Short chip names for the categories people hunt one at a time; the rest use their full name. */
const SHORT: Record<string, string> = {
  hoop: "Cestas",
  card: "Cartas",
  easteregg: "Segredos",
  flamingo: "Flamingos",
  package: "Pacotes",
  meteorite: "Meteoritos",
  loot: "Caixas amarelas",
  treasure: "Tesouros",
  doubloon: "Dobrões",
  watch: "Relógios",
  scoop: "SCOOP",
  waink: "WAiNK",
  magazine: "Revistas",
  streetart: "Arte de rua",
  vehicle: "Veículos",
  safe: "Cofres",
  weapon: "Armas",
  stunt: "Saltos",
  underwater: "Subaquáticos",
  clothing: "Roupas",
};
const FIRST = ["hoop", "card", "easteregg", "flamingo", "package", "meteorite", "loot", "treasure"];

/**
 * A row of chips over the map: one tap shows only that category ("só as cestas"), a second tap or
 * "Tudo" brings every category back.
 */
export function QuickFilter() {
  const app = useApp();
  const kinds = () => {
    const all = app.data.shownKinds.filter((k) => k.pinnable);
    const rank = (key: string) => (FIRST.includes(key) ? FIRST.indexOf(key) : FIRST.length);
    return [...all].sort((a, b) => rank(a.key) - rank(b.key));
  };
  const only = () => (app.kinds().size === 1 ? [...app.kinds()][0] : undefined);
  const everything = () =>
    app.kinds().size === app.data.defaultKinds.length && app.data.defaultKinds.every((k) => app.kinds().has(k));
  return (
    <nav class="quick" aria-label="Ver só uma categoria">
      <button type="button" class="chip" aria-pressed={everything() ? "true" : "false"} onClick={() => app.showAll()}>
        Tudo
      </button>
      <For each={kinds()}>
        {(k) => (
          <button
            type="button"
            class="chip"
            aria-pressed={only() === k.key ? "true" : "false"}
            title={`Ver só: ${k.name}`}
            onClick={() => (only() === k.key ? app.showAll() : app.showOnly(k.key))}
          >
            <img src={app.map()?.kindIcon(k.key)} alt="" />
            {SHORT[k.key] ?? k.name}
          </button>
        )}
      </For>
    </nav>
  );
}
