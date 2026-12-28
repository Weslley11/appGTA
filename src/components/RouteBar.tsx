import "../guide.css";
import { createMemo, Show } from "solid-js";
import { useApp } from "../state";
import { ROUTES, type Stop } from "../guide/routes";
import { follow, openRoute, routeAt, routeId, startId, stopFollowing, stopsOf } from "../guide/progress";

/** While a route is being followed, sits over the map: which stop you are at, and the way to the next one. */
export function RouteBar() {
  const app = useApp();
  const active = createMemo(() => {
    const id = routeId();
    const def = ROUTES.find((r) => r.id === id);
    if (!def || app.page() !== "map") return undefined;
    const stops = stopsOf(app, def.id, startId());
    const at = Math.min(routeAt(), stops.length - 1);
    return stops.length ? { def, stops, at, stop: stops[at] } : undefined;
  });
  const done = (s: Stop) => s.ids.every((id) => app.found().has(id));

  const go = (at: number) => {
    const a = active();
    if (!a) return;
    follow(a.def.id, at);
    app.openPin(a.stops[at].ids[0]);
  };
  const next = () => {
    const a = active()!;
    // The next stop still missing; past the end, wrap to one that was skipped.
    const order = [...a.stops.keys()].map((i) => (a.at + 1 + i) % a.stops.length);
    const at = order.find((i) => i !== a.at && !done(a.stops[i]));
    if (at !== undefined) go(at);
  };
  const markAndGo = () => {
    const a = active()!;
    for (const id of a.stop.ids) if (!app.isFound(id)) app.toggleFound(id);
    next();
  };

  return (
    <Show when={active()}>
      {(a) => (
        <section class="route-bar" aria-label={`Rota: ${a().def.name}`}>
          <button class="route-name" type="button" onClick={() => openRoute(app, a().def.id)}>
            <small>
              {a().def.name} · {a().at + 1} de {a().stops.length}
            </small>
            <strong>{a().stop.name}</strong>
          </button>
          <div class="route-btns">
            <button
              class="btn"
              type="button"
              aria-label="Parada anterior"
              disabled={a().at === 0}
              onClick={() => go(a().at - 1)}
            >
              ‹
            </button>
            <button class="btn" type="button" onClick={next}>
              Pular
            </button>
            <button class="btn primary" type="button" onClick={markAndGo}>
              {done(a().stop) ? "Próxima" : "Feito, próxima"}
            </button>
            <button class="btn" type="button" aria-label="Sair da rota" onClick={stopFollowing}>
              ✕
            </button>
          </div>
        </section>
      )}
    </Show>
  );
}
