import { createEffect, onSettled, untrack } from "solid-js";
import { useApp } from "../state";

/** The map code and its library: most of the app's weight, so it has a file of its own. */
export const loadMapCode = () => import("../map");

/** Hosts the imperative MapLibre map and keeps it in step with the shared state. */
export function MapView() {
  const app = useApp();
  let el!: HTMLDivElement;

  onSettled(() => {
    void start().catch((err: unknown) => {
      el.innerHTML = `<p class="load-error">O mapa não carregou. Confira a conexão e recarregue a página.</p>`;
      throw err;
    });
  });
  const start = async () => {
    const { createMap } = await loadMapCode();
    const map = await createMap({
      el,
      data: app.data,
      filters: untrack(app.filters),
      view: app.init.view,
      embed: app.init.embed,
      isFound: app.isFound,
      toggleFound: (id) => app.toggleFound(id),
      onMove: app.moved,
      openPanel: () => app.setPanelOpen(true),
      openVehicle: (id) => app.openVehicle(id),
      onDistrict: (name) => app.showDistrict(name),
      panelWidth: () => (untrack(app.panelOpen) && innerWidth >= 800 ? 348 : 0),
    });
    app.setMap(() => map);
    el.dataset.ready = ""; // lets tests (and anything else) wait until pins and handlers exist
    const pending = app.takePendingFocus();
    if (pending) app.focus(pending, map);
  };

  createEffect(
    () => ({ map: app.map(), filters: app.filters() }),
    ({ map, filters }) => map?.setFilters(filters),
  );
  createEffect(
    () => ({ map: app.map(), found: app.found() }),
    // The map has just drawn the found set itself when it first appears here.
    ({ map }, before) => {
      if (before?.map) map?.foundChanged();
    },
  );

  return <div id="map" ref={el} aria-label="Mapa de Leonida" />;
}
