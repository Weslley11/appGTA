import { createMemo, createSignal, For, Show } from "solid-js";
import type { Item } from "../data";
import { useApp } from "../state";
import { ChevronIcon } from "./icons";

const LIMIT = 40;

/**
 * The locations currently on screen as a list of buttons: a keyboard and screen-reader way to reach
 * the pins, which are drawn on a canvas. Follows the filters and the view as you pan and zoom.
 */
export function InView() {
  const app = useApp();
  const [open, setOpen] = createSignal(false);
  // Follows the map only while it can be seen: on a phone the panel is closed as you pan.
  const list = createMemo(() => {
    if (!app.panelOpen()) return { total: 0, items: [] as Item[] };
    app.moves();
    app.found();
    return app.map()?.inView(app.filters(), open() ? LIMIT : 0) ?? { total: 0, items: [] as Item[] };
  });

  return (
    <details class="group in-view" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary class="group-head">
        <h2>
          Na tela <span class="count">({list().total})</span>
        </h2>
        <ChevronIcon />
      </summary>
      <Show when={list().total > LIMIT}>
        <p class="hint">
          Os {LIMIT} mais perto do centro, de {list().total}. Aproxime para filtrar.
        </p>
      </Show>
      <ul aria-label="Locais no mapa">
        <For each={list().items}>{(it) => <InViewRow item={it} />}</For>
      </ul>
    </details>
  );
}

function InViewRow(props: { item: Item }) {
  const app = useApp();
  const done = () => app.found().has(props.item.id);
  return (
    <li>
      <button type="button" onClick={() => app.focus(props.item.id)}>
        <img src={app.map()?.itemIcon(props.item)} alt="" />
        <span>
          {props.item.label}
          <small>
            {props.item.l10n?.type || props.item.type || app.data.catBy[props.item.kind].name}
            {done() ? ", encontrado" : ""}
          </small>
        </span>
      </button>
    </li>
  );
}
