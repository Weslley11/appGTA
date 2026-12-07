import { createEffect, Show, untrack } from "solid-js";
import type { Data } from "./data";
import { AppContext, createAppState } from "./state";
import { MapView } from "./components/MapView";
import { Panel } from "./components/Panel";
import { EmbedDialog } from "./components/EmbedDialog";
import { ProgressDialog } from "./components/ProgressDialog";
import { Central } from "./components/Central";
import { PlatinumPage } from "./components/PlatinumPanel";
import { NavBar } from "./components/NavBar";

export function App(props: { data: Data }) {
  const app = createAppState(untrack(() => props.data)); // loaded once before render; never changes

  document.body.classList.toggle("embed", app.init.embed);
  // The address bar always holds the current filters and view, so any view can be shared.
  createEffect(
    () => ({ ready: !!app.map(), query: app.link(), moves: app.moves(), page: app.page() }),
    ({ ready, query, page }) => {
      if (ready && !app.init.embed)
        history.replaceState(null, "", `${location.pathname}?${query}${app.pageHash(page)}`);
    },
  );
  createEffect(
    () => app.page(),
    (page) => {
      document.body.dataset.page = page;
      // Under a page, the map and its panel are out of reach for the keyboard and screen readers.
      for (const id of ["side", "map"]) document.getElementById(id)?.toggleAttribute("inert", page !== "map");
      document.title =
        page === "platinum"
          ? "Platina — Central GTA VI"
          : page === "map"
            ? "Mapa de Leonida — Central GTA VI"
            : "Central GTA VI — GTA & RDR Guide";
    },
  );

  return (
    <AppContext value={app}>
      <MapView />
      <Panel />
      <Show when={app.page() === "central"}>
        <Central />
      </Show>
      <Show when={app.page() === "platinum"}>
        <PlatinumPage />
      </Show>
      <Show when={!app.init.embed}>
        <NavBar />
      </Show>
      <EmbedDialog />
      <ProgressDialog />
    </AppContext>
  );
}
