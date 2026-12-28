import { For, Show, createMemo, createSignal } from "solid-js";
import { LEVEL_LABELS, TROPHIES, type TrophyLevel } from "../trophies";
import { useApp } from "../state";
import { TIPS } from "../guide/tips";
import { openRoute } from "../guide/progress";
import { Pins, TrustTag } from "./GuideBits";

const LEVELS: TrophyLevel[] = ["platinum", "gold", "silver", "bronze"];

/** The trophy checklist as a page of its own, with its progress saved on this device. */
export default function PlatinumPage() {
  const app = useApp();
  const [query, setQuery] = createSignal("");
  const [level, setLevel] = createSignal<"all" | TrophyLevel>("all");
  const [category, setCategory] = createSignal("Todas");
  const [hideDone, setHideDone] = createSignal(false);
  const categories = [...new Set(TROPHIES.map((t) => t.category))];
  const doneCount = createMemo(() => TROPHIES.filter((t) => app.trophies().has(t.id)).length);
  const percent = createMemo(() => Math.round((doneCount() / TROPHIES.length) * 100));
  const byLevel = (l: TrophyLevel) => TROPHIES.filter((t) => t.level === l);
  const filtered = createMemo(() => {
    const q = query().trim().toLocaleLowerCase("pt-BR");
    return TROPHIES.filter(
      (t) =>
        (!q || `${t.name} ${t.description}`.toLocaleLowerCase("pt-BR").includes(q)) &&
        (level() === "all" || t.level === level()) &&
        (category() === "Todas" || t.category === category()) &&
        (!hideDone() || !app.trophies().has(t.id)),
    );
  });

  return (
    <main class="page platinum-page" aria-labelledby="platinum-title">
      <section class="trophies">
        <div class="platinum-hero">
          <div class="platinum-medal" aria-hidden="true">
            ✦
          </div>
          <div>
            <span class="eyebrow">GUIA DE CONQUISTA</span>
            <h1 id="platinum-title">Rumo à Platina</h1>
            <p>Marque cada troféu de GTA VI e acompanhe sua jornada até 100%.</p>
          </div>
        </div>
        <div class="trophy-progress" aria-label={`${percent()}% concluído`}>
          <div class="trophy-progress-top">
            <strong>
              {doneCount()} de {TROPHIES.length} troféus
            </strong>
            <span>{percent()}%</span>
          </div>
          <div class="trophy-progress-track">
            <span style={{ width: `${percent()}%` }} />
          </div>
          <div class="trophy-summary">
            <For each={LEVELS}>
              {(l) => (
                <button
                  type="button"
                  class={`trophy-level ${l}${level() === l ? " on" : ""}`}
                  aria-pressed={level() === l ? "true" : "false"}
                  onClick={() => setLevel(level() === l ? "all" : l)}
                >
                  <i class={`trophy-icon ${l}`} aria-hidden="true">
                    {l === "platinum" ? "✦" : "●"}
                  </i>
                  {byLevel(l).filter((t) => app.trophies().has(t.id)).length}/{byLevel(l).length} {LEVEL_LABELS[l]}
                </button>
              )}
            </For>
          </div>
        </div>
        <div class="trophy-filters">
          <label class="trophy-search">
            <span class="sr">Pesquisar troféus</span>
            <input
              type="search"
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              placeholder="Pesquisar troféu..."
            />
          </label>
          <select
            aria-label="Filtrar por tipo"
            value={level()}
            onChange={(e) => setLevel(e.currentTarget.value as "all" | TrophyLevel)}
          >
            <option value="all">Todos os tipos</option>
            <For each={LEVELS}>{(l) => <option value={l}>{LEVEL_LABELS[l]}</option>}</For>
          </select>
          <select
            aria-label="Filtrar por categoria"
            value={category()}
            onChange={(e) => setCategory(e.currentTarget.value)}
          >
            <option>Todas</option>
            <For each={categories}>{(item) => <option>{item}</option>}</For>
          </select>
        </div>
        <div class="trophy-actions">
          <label class="chip">
            <input type="checkbox" checked={hideDone()} onChange={(e) => setHideDone(e.currentTarget.checked)} />{" "}
            Esconder conquistados
          </label>
          <span>{filtered().length} exibidos</span>
          <button
            class="btn"
            type="button"
            onClick={() => {
              if (confirm("Apagar todo o progresso de troféus deste aparelho?")) app.clearTrophies();
            }}
          >
            Limpar progresso
          </button>
        </div>
        <div class="trophy-list">
          <For each={filtered()}>
            {(trophy) => (
              <div class="trophy-item">
                <label class={`trophy-card${app.trophies().has(trophy.id) ? " done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={app.trophies().has(trophy.id)}
                    onChange={() => app.toggleTrophy(trophy.id)}
                  />
                  <span class={`trophy-icon ${trophy.level}`} aria-hidden="true">
                    {trophy.level === "platinum" ? "✦" : "●"}
                  </span>
                  <span class="trophy-copy">
                    <strong>{trophy.name}</strong>
                    <small>
                      {trophy.hidden ? "Troféu oculto · " : ""}
                      {trophy.description}
                    </small>
                    <em>
                      {trophy.category} · {LEVEL_LABELS[trophy.level]}
                    </em>
                  </span>
                </label>
                <details class="how">
                  <summary>Como fazer</summary>
                  <p>{TIPS[trophy.id].how}</p>
                  <Pins pins={TIPS[trophy.id].pins} />
                  <div class="guide-row">
                    <TrustTag trust={TIPS[trophy.id].trust} />
                    <Show when={TIPS[trophy.id].route}>
                      {(route) => (
                        <button class="btn" type="button" onClick={() => openRoute(app, route())}>
                          Ver rota
                        </button>
                      )}
                    </Show>
                  </div>
                </details>
              </div>
            )}
          </For>
        </div>
        <Show when={filtered().length === 0}>
          <p class="trophy-empty">Nenhum troféu encontrado. Tente outro filtro.</p>
        </Show>
        <p class="trophy-note">
          Seu progresso fica salvo neste aparelho. Lista conferida em dezembro de 2026. As dicas são nossas, escritas a
          partir de guias publicados; não é um guia oficial.
        </p>
      </section>
    </main>
  );
}
