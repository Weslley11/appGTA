import { createEffect, untrack, Show } from "solid-js";
import { useApp } from "../state";
import { Brand } from "./Brand";
import { Search } from "./Search";
import { MapOptions } from "./MapOptions";
import { CategoryList } from "./CategoryList";
import { InView } from "./InView";
import { PanelFooter } from "./PanelFooter";
import { PlatinumPanel } from "./PlatinumPanel";

/** The floating side panel. It slides away when closed; the map's Filters button brings it back. */
export function Panel() {
  const app = useApp();

  createEffect(
    () => app.panelOpen(),
    (open) => {
      document.body.classList.toggle("closed", !open);
      const t = setTimeout(() => untrack(app.map)?.invalidate(), 260); // after the slide
      return () => clearTimeout(t);
    },
  );

  return (
    <aside id="side" aria-label="Map options">
      <header>
        <Brand />
        <Search />
      </header>
      <div class="view-tabs" role="tablist" aria-label="Área do guia">
        <button class={app.viewMode() === "map" ? "active" : ""} type="button" role="tab" aria-selected={app.viewMode() === "map" ? "true" : "false"} onClick={() => app.setViewMode("map")}>Mapa</button>
        <button class={app.viewMode() === "platinum" ? "active" : ""} type="button" role="tab" aria-selected={app.viewMode() === "platinum" ? "true" : "false"} onClick={() => app.setViewMode("platinum")}>🏆 Platina</button>
      </div>
      <Show when={app.viewMode() === "map"} fallback={<div id="scroll"><PlatinumPanel /></div>}>
        <MapOptions />
        <div id="scroll">
          <InView />
          <CategoryList />
        </div>
      </Show>
      <PanelFooter />
    </aside>
  );
}
