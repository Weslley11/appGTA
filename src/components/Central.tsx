import { createMemo, For } from "solid-js";
import { useApp } from "../state";
import { TROPHIES } from "../trophies";
import { groupName } from "../i18n";
import { LICENSE_URL } from "../repo";
import { vehiclePhoto } from "../build";

const GROUP_LOOK: Record<string, { icon: string; tone: string; blurb: string }> = {
  Collectibles: {
    icon: "🦩",
    tone: "pink",
    blurb: "Flamingos, cartas, pacotes escondidos e tudo o que dá para colecionar.",
  },
  Activities: { icon: "🏁", tone: "teal", blurb: "Corridas, acrobacias, pesca, caça e passatempos pela cidade." },
  Crime: { icon: "💰", tone: "sand", blurb: "Bancos, lojas, cofres e operações de gangue." },
  Places: {
    icon: "📍",
    tone: "violet",
    blurb: "Esconderijos, lojas, hotéis e os lugares reais que inspiraram cada um.",
  },
};

/** The hub: where you start, what you've done so far, and the ways into the map and the trophies. */
export function Central() {
  const app = useApp();
  const data = app.data;

  const groups = createMemo(() =>
    data.groups
      .filter((g) => GROUP_LOOK[g])
      .map((g) => {
        const kinds = data.shownKinds.filter((k) => k.group === g);
        const total = kinds.reduce((n, k) => n + (data.counts[k.key] ?? 0), 0);
        const found = kinds.reduce((n, k) => n + (app.foundByKind()[k.key] ?? 0), 0);
        return { g, kinds, total, found, pinnable: kinds.some((k) => k.pinnable) };
      }),
  );
  const collectTotal = data.items.filter((it) => data.catBy[it.kind]?.pinnable).length;
  const collectFound = createMemo(() => Object.values(app.foundByKind()).reduce((a, b) => a + b, 0));
  const trophiesDone = createMemo(() => TROPHIES.filter((t) => app.trophies().has(t.id)).length);
  const districts = createMemo(() =>
    data.districts
      .map((d) => ({ name: d.name, ...app.districtProgress(d.name) }))
      .filter((d) => d.total > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
  );
  const districtsDone = createMemo(() => districts().filter((d) => d.got === d.total).length);
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

  return (
    <main class="page central" aria-labelledby="central-title">
      <section class="hero">
        <div class="hero-bg" aria-hidden="true" />
        <div class="hero-copy">
          <span class="eyebrow">GTA &amp; RDR GUIDE</span>
          <h1 id="central-title" class="wordmark">
            Central
            <br />
            GTA VI
          </h1>
          <p class="hero-lead">
            Seu guia de bolso para Leonida: mapa interativo com {data.items.length.toLocaleString("pt-BR")} locais,
            colecionáveis com progresso e o checklist completo rumo à Platina.
          </p>
          <div class="hero-actions">
            <button class="btn primary big" type="button" onClick={() => app.setPage("map")}>
              Abrir o mapa
            </button>
            <button class="btn big" type="button" onClick={() => app.setPage("platinum")}>
              🏆 Rumo à Platina
            </button>
          </div>
        </div>
        <picture class="hero-art">
          <source media="(max-width: 700px)" srcset="central/capa-celular.webp" />
          <img src="central/capa.webp" alt="Arte de capa de GTA VI" width="1600" height="2189" />
        </picture>
      </section>

      <section class="stats" aria-label="Seu progresso">
        <button class="stat" type="button" onClick={() => app.setPage("map")}>
          <span class="stat-label">Colecionáveis e atividades</span>
          <strong>
            {collectFound().toLocaleString("pt-BR")} <small>de {collectTotal.toLocaleString("pt-BR")}</small>
          </strong>
          <Meter value={pct(collectFound(), collectTotal)} />
        </button>
        <button class="stat" type="button" onClick={() => app.setPage("platinum")}>
          <span class="stat-label">Troféus</span>
          <strong>
            {trophiesDone()} <small>de {TROPHIES.length}</small>
          </strong>
          <Meter value={pct(trophiesDone(), TROPHIES.length)} />
        </button>
        <button
          class="stat"
          type="button"
          onClick={() => document.getElementById("distritos")?.scrollIntoView({ behavior: "smooth" })}
        >
          <span class="stat-label">Distritos 100%</span>
          <strong>
            {districtsDone()} <small>de {districts().length}</small>
          </strong>
          <Meter value={pct(districtsDone(), districts().length)} />
        </button>
      </section>

      <section class="cards" aria-labelledby="explore-title">
        <h2 id="explore-title" class="section-title">
          Explore Leonida
        </h2>
        <div class="card-grid">
          <button class="card card-map" type="button" onClick={() => app.setPage("map")}>
            <img src="central/leonida-card.webp" alt="" loading="lazy" />
            <span class="card-copy">
              <span class="eyebrow">MAPA INTERATIVO</span>
              <strong>Leonida inteira</strong>
              <span>Vice City, Key Lento, Port Gellhorn e mais, com busca, filtros e marcação de encontrados.</span>
            </span>
          </button>
          <button class="card card-platinum" type="button" onClick={() => app.setPage("platinum")}>
            <span class="card-icon" aria-hidden="true">
              ✦
            </span>
            <span class="card-copy">
              <span class="eyebrow">PLATINA</span>
              <strong>{TROPHIES.length} troféus</strong>
              <span>Checklist com filtros por tipo e categoria. Faltam {TROPHIES.length - trophiesDone()}.</span>
            </span>
          </button>
          <button class="card card-guide" type="button" onClick={() => app.setPage("guide")}>
            <span class="card-icon" aria-hidden="true">
              🧭
            </span>
            <span class="card-copy">
              <span class="eyebrow">GUIA DA PLATINA</span>
              <strong>Roteiro, segredos e rotas</strong>
              <span>O que fazer em cada capítulo, as 35 linhas dos 100%, missões escondidas e rotas no mapa.</span>
            </span>
          </button>
          <button class="card card-vehicles" type="button" onClick={() => app.setPage("vehicles")}>
            <img src={vehiclePhoto("piccia-furia")} alt="" loading="lazy" width="512" height="256" />
            <span class="card-copy">
              <span class="eyebrow">VEÍCULOS</span>
              <strong>Todos com foto</strong>
              <span>Carros, motos, barcos e aeronaves: ficha, comparação e onde achar no mapa.</span>
            </span>
          </button>
          <For each={groups()}>
            {(g) => (
              <button class={`card card-${GROUP_LOOK[g.g].tone}`} type="button" onClick={() => app.openGroup(g.g)}>
                <span class="card-icon" aria-hidden="true">
                  {GROUP_LOOK[g.g].icon}
                </span>
                <span class="card-copy">
                  <span class="eyebrow">{groupName(g.g).toUpperCase()}</span>
                  <strong>
                    {g.pinnable
                      ? `${g.found.toLocaleString("pt-BR")} de ${g.total.toLocaleString("pt-BR")}`
                      : `${g.total.toLocaleString("pt-BR")} locais`}
                  </strong>
                  <span>{GROUP_LOOK[g.g].blurb}</span>
                  <span class="card-tags">
                    <For each={g.kinds.slice(0, 4)}>{(k) => <i>{k.name}</i>}</For>
                  </span>
                </span>
              </button>
            )}
          </For>
        </div>
      </section>

      <section class="districts" id="distritos" aria-labelledby="districts-title">
        <h2 id="districts-title" class="section-title">
          Distritos
        </h2>
        <p class="section-lead">Toque num distrito para ver só os locais dele no mapa.</p>
        <div class="district-grid">
          <For each={districts()}>
            {(d) => (
              <button
                class={`district${d.got === d.total ? " done" : ""}`}
                type="button"
                onClick={() => app.showDistrict(d.name)}
              >
                <span>{d.name}</span>
                <small>
                  {d.got} de {d.total}
                </small>
                <Meter value={pct(d.got, d.total)} />
              </button>
            )}
          </For>
        </div>
      </section>

      <footer class="central-foot">
        <p>
          Guia pessoal e não oficial. Progresso salvo só neste aparelho. Mapa e dados do{" "}
          <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">
            Open GTA 6 Map
          </a>{" "}
          (
          <a href={LICENSE_URL} target="_blank" rel="noopener">
            CC BY 4.0
          </a>
          ). GTA VI é marca da Rockstar Games.
        </p>
      </footer>
    </main>
  );
}

function Meter(props: { value: number }) {
  return (
    <span class="meter" aria-hidden="true">
      <span style={{ width: `${props.value}%` }} />
    </span>
  );
}
