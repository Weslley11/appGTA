import { createMemo, createSignal, For, Show } from "solid-js";
import { useApp } from "../state";
import { PHASES } from "../guide/roadmap";
import { CHECKS, closedPercent, progressOf, type Check, type CheckGroup } from "../guide/checklist";
import { CHECKED_ON, KIND_LABEL, SECRETS, SOURCES, type SecretKind } from "../guide/secrets";
import { ROUTES, STARTS, lengthKm, type RouteDef, type Stop } from "../guide/routes";
import {
  countOf,
  follow,
  isDone,
  openRoute,
  setCount,
  setShownRoute,
  setStart,
  setTab,
  shownRoute,
  startId,
  stopsOf,
  tab,
  toggleDone,
  type Tab,
} from "../guide/progress";
import { Pins, TrustTag } from "./GuideBits";
import { LegSnap, ThumbSnap } from "./MapSnap";

const TABS: { id: Tab; label: string }[] = [
  { id: "roteiro", label: "Roteiro" },
  { id: "cem", label: "100%" },
  { id: "segredos", label: "Segredos" },
  { id: "rotas", label: "Rotas" },
];
const num = (n: number) => n.toLocaleString("pt-BR");

/** The platinum guide: what to do in each chapter, the 100% checklist, the secrets, and routes over the map. */
export default function GuidePage() {
  return (
    <main class="page guide-page" aria-labelledby="guide-title">
      <header class="guide-head">
        <span class="eyebrow">GUIA DA PLATINA</span>
        <h1 id="guide-title">Do zero à Platina</h1>
      </header>
      <div class="guide-tabs" role="group" aria-label="Partes do guia">
        <For each={TABS}>
          {(t) => (
            <button
              type="button"
              class={tab() === t.id ? "on" : ""}
              aria-pressed={tab() === t.id ? "true" : "false"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          )}
        </For>
      </div>
      <Show when={tab() === "roteiro"}>
        <Roadmap />
      </Show>
      <Show when={tab() === "cem"}>
        <Hundred />
      </Show>
      <Show when={tab() === "segredos"}>
        <Secrets />
      </Show>
      <Show when={tab() === "rotas"}>
        <Routes />
      </Show>
      <footer class="guide-foot">
        <p>
          Conferido em {CHECKED_ON}. Guia de fã: a Rockstar não publicou estes detalhes, e nós comparamos guias em vez
          de testar no jogo. O selo de cada item diz se as fontes concordam. Fontes:{" "}
          <For each={SOURCES}>
            {(s, i) => (
              <>
                {i() ? ", " : ""}
                <a href={s.url} target="_blank" rel="noopener">
                  {s.name}
                </a>
              </>
            )}
          </For>
          . Imagens do mapa:{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">
            Open GTA 6 Map, CC BY 4.0
          </a>
          .
        </p>
      </footer>
    </main>
  );
}

function Roadmap() {
  // Opens on the first phase with something left to do.
  const current = PHASES.find((p) => p.steps.some((s) => !isDone(s.id)))?.id;
  return (
    <>
      <p class="guide-lead">
        Nenhum troféu se perde de vez, segundo a maioria dos guias. Conte com umas 200 horas. Marque o que já fez.
      </p>
      <For each={PHASES}>
        {(p) => (
          <details class={`guide-card${p.steps.every((s) => isDone(s.id)) ? " done" : ""}`} open={p.id === current}>
            <summary>
              <strong>{p.title}</strong>
              <span class="tally">
                {p.steps.filter((s) => isDone(s.id)).length}/{p.steps.length}
              </span>
            </summary>
            <p>{p.lead}</p>
            <For each={p.warn ?? []}>
              {(w) => (
                <p class="warn">
                  {w.text} <TrustTag trust={w.trust} />
                </p>
              )}
            </For>
            <ul class="steps">
              <For each={p.steps}>
                {(s) => (
                  <li>
                    <label class={isDone(s.id) ? "done" : ""}>
                      <input type="checkbox" checked={isDone(s.id)} onChange={() => toggleDone(s.id)} />
                      <span>{s.text}</span>
                    </label>
                  </li>
                )}
              </For>
            </ul>
          </details>
        )}
      </For>
    </>
  );
}

const GROUPS: CheckGroup[] = ["História e crimes", "Exploração", "Atividades", "Descobertas"];

function Hundred() {
  const app = useApp();
  const foundByType = createMemo(() => {
    const tally = new Map<string, number>();
    for (const id of app.found()) {
      const type = app.itemById.get(id)?.type;
      if (type) tally.set(type, (tally.get(type) ?? 0) + 1);
    }
    return tally;
  });
  const onMap = (c: Check) => (c.mapTypes ?? []).reduce((n, t) => n + (foundByType().get(t) ?? 0), 0);
  const value = (c: Check) => progressOf(c, countOf(c.id), onMap(c));
  const percent = createMemo(() => closedPercent(value));
  const closed = createMemo(() => CHECKS.filter((c) => value(c) >= c.need).length);

  return (
    <>
      <div class="trophy-progress">
        <div class="trophy-progress-top">
          <strong>
            {closed()} de {CHECKS.length} linhas fechadas
          </strong>
          <span>{percent()}%</span>
        </div>
        <div class="trophy-progress-track">
          <span style={{ width: `${percent()}%` }} />
        </div>
      </div>
      <p class="guide-lead">
        Digite o número que aparece no jogo. O que você marca como encontrado no mapa entra sozinho. O percentual soma
        só as linhas fechadas.
      </p>
      <For each={GROUPS}>
        {(g) => (
          <section>
            <h2 class="guide-h2">{g}</h2>
            <For each={CHECKS.filter((c) => c.group === g)}>
              {(c) => (
                <article class={`guide-card check${value(c) >= c.need ? " done" : ""}`}>
                  <div class="check-top">
                    <strong>{c.name}</strong>
                    <Show
                      when={c.need > 1}
                      fallback={
                        <input
                          type="checkbox"
                          aria-label={c.name}
                          checked={value(c) >= 1}
                          onChange={(e) => setCount(c.id, e.currentTarget.checked ? 1 : 0)}
                        />
                      }
                    >
                      <span class="check-count">
                        <input
                          type="number"
                          inputmode="numeric"
                          min="0"
                          aria-label={`${c.name}: quanto você já fez`}
                          value={value(c)}
                          onChange={(e) => setCount(c.id, Number(e.currentTarget.value))}
                        />
                        <span>
                          / {c.money ? "US$ " : ""}
                          {num(c.need)}
                        </span>
                      </span>
                    </Show>
                  </div>
                  <p>
                    {c.total && c.total > c.need ? `São ${num(c.total)} no jogo. ` : ""}
                    {c.tip}
                  </p>
                  <Show when={c.route}>
                    {(route) => (
                      <button class="btn" type="button" onClick={() => openRoute(app, route())}>
                        Ver rota
                      </button>
                    )}
                  </Show>
                </article>
              )}
            </For>
          </section>
        )}
      </For>
    </>
  );
}

const KINDS: SecretKind[] = ["missao", "bonus", "egg"];

function Secrets() {
  const app = useApp();
  const [only, setOnly] = createSignal<SecretKind | "all">("all");
  return (
    <>
      <p class="guide-lead">Contém spoilers. Toque num item para ver o passo a passo e onde fica no mapa.</p>
      <div class="pins">
        <button class={`pin-btn${only() === "all" ? " on" : ""}`} type="button" onClick={() => setOnly("all")}>
          Tudo
        </button>
        <For each={KINDS}>
          {(k) => (
            <button class={`pin-btn${only() === k ? " on" : ""}`} type="button" onClick={() => setOnly(k)}>
              {KIND_LABEL[k]}
            </button>
          )}
        </For>
      </div>
      <For each={KINDS}>
        {(k) => (
          <Show when={only() === "all" || only() === k}>
            <section>
              <h2 class="guide-h2">{KIND_LABEL[k]}</h2>
              <For each={SECRETS.filter((s) => s.kind === k)}>
                {(s) => (
                  <details class={`guide-card secret${isDone(s.id) ? " done" : ""}`}>
                    <summary>
                      <span>
                        <strong>{s.name}</strong>
                        <small>{s.where}</small>
                      </span>
                      <Show when={isDone(s.id)}>
                        <span class="tally">✓</span>
                      </Show>
                    </summary>
                    <Show when={s.when}>
                      <p>
                        <b>Quando:</b> {s.when}
                      </p>
                    </Show>
                    <ol>
                      <For each={s.steps}>{(step) => <li>{step}</li>}</For>
                    </ol>
                    <Show when={s.reward}>
                      <p>
                        <b>Ganha:</b> {s.reward}
                      </p>
                    </Show>
                    <Show when={s.doubt}>
                      <p class="warn">{s.doubt}</p>
                    </Show>
                    <Pins pins={s.pins} />
                    <Show when={s.route}>
                      {(route) => (
                        <button class="btn" type="button" onClick={() => openRoute(app, route())}>
                          Ver rota
                        </button>
                      )}
                    </Show>
                    <div class="guide-row">
                      <TrustTag trust={s.trust} />
                      <Show when={s.counts}>
                        <span class="trust">Strangers &amp; Freaks</span>
                      </Show>
                      <label class="chip">
                        <input type="checkbox" checked={isDone(s.id)} onChange={() => toggleDone(s.id)} /> Feito
                      </label>
                    </div>
                  </details>
                )}
              </For>
            </section>
          </Show>
        )}
      </For>
    </>
  );
}

function Routes() {
  return (
    <Show when={ROUTES.find((r) => r.id === shownRoute())} fallback={<RouteList />}>
      {(r) => <RouteView def={r()} />}
    </Show>
  );
}

const stopDone = (found: Set<string>, s: Stop) => s.ids.every((id) => found.has(id));

function StartPicker() {
  return (
    <div class="pins" role="group" aria-label="Ponto de partida">
      <span class="pins-label">Sair de</span>
      <For each={STARTS}>
        {(s) => (
          <button class={`pin-btn${startId() === s.id ? " on" : ""}`} type="button" onClick={() => setStart(s.id)}>
            {s.name}
          </button>
        )}
      </For>
    </div>
  );
}

function RouteList() {
  const app = useApp();
  return (
    <>
      <p class="guide-lead">
        Cada rota liga os pontos do nosso mapa num caminho curto. No mapa, uma barra leva você de parada em parada.
      </p>
      <For each={ROUTES}>
        {(r) => {
          const stops = () => stopsOf(app, r.id, startId());
          return (
            <button
              class={`guide-card route-card${stops().every((s) => stopDone(app.found(), s)) ? " done" : ""}`}
              type="button"
              onClick={() => setShownRoute(r.id)}
            >
              <span>
                <strong>{r.name}</strong>
                <small>{r.vehicle}</small>
              </span>
              <span class="tally">
                {stops().filter((s) => stopDone(app.found(), s)).length}/{stops().length}
              </span>
            </button>
          );
        }}
      </For>
    </>
  );
}

const LEG = 12;

function RouteView(props: { def: RouteDef }) {
  const app = useApp();
  const stops = createMemo(() => stopsOf(app, props.def.id, startId()));
  const legs = createMemo(() =>
    Array.from({ length: Math.ceil(stops().length / LEG) }, (_, i) => stops().slice(i * LEG, (i + 1) * LEG)),
  );
  const left = () => stops().findIndex((s) => !stopDone(app.found(), s));
  const start = (at: number) => {
    follow(props.def.id, at);
    app.openPin(stops()[at].ids[0]);
  };
  const fixed = () => !!props.def.ids && !props.def.last;

  return (
    <>
      <button class="btn" type="button" onClick={() => setShownRoute(undefined)}>
        ‹ Todas as rotas
      </button>
      <h2 class="guide-h2">{props.def.name}</h2>
      <p class="guide-lead">
        <b>Vá de:</b> {props.def.vehicle}. {props.def.tip}
      </p>
      <Show when={!fixed()}>
        <StartPicker />
      </Show>
      <button class="btn primary big route-go" type="button" onClick={() => start(Math.max(0, left()))}>
        {left() > 0 ? "Continuar no mapa" : "Começar no mapa"}
      </button>
      <p class="guide-lead">
        {num(stops().length)} paradas, cerca de {num(Math.round(lengthKm(stops())))} km em linha reta. A ordem não
        considera ruas nem água.
      </p>
      <For each={legs()}>
        {(leg, i) => (
          <details class="guide-card" open={Math.max(0, left()) >= i() * LEG && Math.max(0, left()) < (i() + 1) * LEG}>
            <summary>
              <strong>{legs().length > 1 ? `Trecho ${i() + 1}` : "Paradas"}</strong>
              <span class="tally">
                {leg.filter((s) => stopDone(app.found(), s)).length}/{leg.length}
              </span>
            </summary>
            <LegSnap stops={leg} first={i() * LEG + 1} done={(n) => stopDone(app.found(), leg[n])} />
            <ol class="stops" start={i() * LEG + 1}>
              <For each={leg}>
                {(s, n) => (
                  <li class={stopDone(app.found(), s) ? "done" : ""}>
                    <button type="button" onClick={() => start(i() * LEG + n())}>
                      <b class="snap-num">{i() * LEG + n() + 1}</b>
                      <span class="stop-name">
                        <span>{s.name}</span>
                        <Show when={s.district}>
                          <small>{s.district}</small>
                        </Show>
                      </span>
                      <ThumbSnap point={s} />
                    </button>
                  </li>
                )}
              </For>
            </ol>
          </details>
        )}
      </For>
    </>
  );
}
