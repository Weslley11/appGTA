import { For, Show, createMemo, createSignal } from "solid-js";
import { LEVEL_LABELS, TROPHIES, type TrophyLevel } from "../trophies";

const trophyStoreKey = "gta6-trophies";

export function PlatinumPanel() {
  const [completed, setCompleted] = createSignal<Set<string>>(readCompleted());
  const [query, setQuery] = createSignal("");
  const [level, setLevel] = createSignal<"all" | TrophyLevel>("all");
  const [category, setCategory] = createSignal("Todas");
  const categories = [...new Set(TROPHIES.map((t) => t.category))];
  const doneCount = createMemo(() => completed().size);
  const percent = createMemo(() => Math.round((doneCount() / TROPHIES.length) * 100));
  const filtered = createMemo(() => {
    const q = query().trim().toLocaleLowerCase("pt-BR");
    return TROPHIES.filter(
      (t) =>
        (!q || `${t.name} ${t.description}`.toLocaleLowerCase("pt-BR").includes(q)) &&
        (level() === "all" || t.level === level()) &&
        (category() === "Todas" || t.category === category()),
    );
  });

  function toggle(id: string) {
    const next = new Set(completed());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCompleted(next);
    localStorage.setItem(trophyStoreKey, JSON.stringify([...next]));
  }

  function clear() {
    setCompleted(new Set<string>());
    localStorage.removeItem(trophyStoreKey);
  }

  return (
    <section class="platinum" aria-labelledby="platinum-title">
      <div class="platinum-hero">
        <div class="platinum-medal" aria-hidden="true">✦</div>
        <div>
          <span class="eyebrow">GUIA DE CONQUISTA</span>
          <h2 id="platinum-title">Rumo à Platina</h2>
          <p>Marque cada troféu de GTA VI e acompanhe sua jornada até 100%.</p>
        </div>
      </div>
      <div class="trophy-progress" aria-label={`${percent()}% concluído`}>
        <div class="trophy-progress-top"><strong>{doneCount()} de {TROPHIES.length}</strong><span>{percent()}%</span></div>
        <div class="trophy-progress-track"><span style={{ width: `${percent()}%` }} /></div>
      </div>
      <div class="trophy-summary">
        <span><i class="trophy-dot platinum-dot">✦</i> 1 Platina</span>
        <span><i class="trophy-dot gold-dot">●</i> 2 Ouro</span>
        <span><i class="trophy-dot silver-dot">●</i> 6 Prata</span>
        <span><i class="trophy-dot bronze-dot">●</i> 46 Bronze</span>
      </div>
      <div class="trophy-filters">
        <label class="trophy-search"><span class="sr">Pesquisar troféus</span><input value={query()} onInput={(e) => setQuery(e.currentTarget.value)} placeholder="Pesquisar troféu..." /></label>
        <select aria-label="Filtrar por tipo" value={level()} onChange={(e) => setLevel(e.currentTarget.value as "all" | TrophyLevel)}>
          <option value="all">Todos os tipos</option>
          <option value="platinum">Platina</option><option value="gold">Ouro</option><option value="silver">Prata</option><option value="bronze">Bronze</option>
        </select>
        <select aria-label="Filtrar por categoria" value={category()} onChange={(e) => setCategory(e.currentTarget.value)}>
          <option>Todas</option><For each={categories}>{(item) => <option>{item}</option>}</For>
        </select>
      </div>
      <div class="trophy-actions"><span>{filtered().length} exibidos</span><button class="btn" type="button" onClick={clear}>Limpar progresso</button></div>
      <div class="trophy-list">
        <For each={filtered()}>
          {(trophy) => (
            <label class={`trophy-card${completed().has(trophy.id) ? " done" : ""}`}>
              <input type="checkbox" checked={completed().has(trophy.id)} onChange={() => toggle(trophy.id)} />
              <span class={`trophy-icon ${trophy.level}`} aria-hidden="true">{trophy.level === "platinum" ? "✦" : "●"}</span>
              <span class="trophy-copy"><strong>{trophy.name}</strong><small>{trophy.hidden ? "Troféu oculto · " : ""}{trophy.description}</small><em>{trophy.category} · {LEVEL_LABELS[trophy.level]}</em></span>
            </label>
          )}
        </For>
      </div>
      <Show when={filtered().length === 0}><p class="trophy-empty">Nenhum troféu encontrado. Tente outro filtro.</p></Show>
      <p class="trophy-note">Seu progresso fica salvo neste dispositivo. A lista e os requisitos podem receber ajustes conforme novas informações oficiais forem confirmadas.</p>
    </section>
  );
}

function readCompleted() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(trophyStoreKey) ?? "[]");
    return new Set<string>(Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
  }
  catch { return new Set<string>(); }
}
