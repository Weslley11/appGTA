import { createEffect, createMemo, createSignal, For, onSettled, Show, untrack } from "solid-js";
import "../vehicles.css";
import { vehiclePhoto } from "../build";
import type { Item } from "../data";
import { normalize } from "../search";
import { useApp } from "../state";
import data from "../vehicles/vehicles.json";
import type { Vehicle } from "../vehicles/vehicles";

const VEHICLES = data as Vehicle[];
const TEXTS = new Map(VEHICLES.map((v) => [v.id, normalize([v.name, v.en, v.class, v.based, v.text].join(" "))]));

const TYPES = [
  { id: "all", label: "Todos" },
  { id: "Cars", label: "Carros" },
  { id: "Bikes", label: "Motos e bikes" },
  { id: "Watercraft", label: "Barcos" },
  { id: "Aircraft", label: "Aeronaves" },
  { id: "Service", label: "Serviço" },
  { id: "standout", label: "Exclusivos" },
];
const METERS = ["Velocidade", "Aceleração", "No asfalto", "Fora da estrada", "Resistência"];
const SORTS = [
  { id: "name", label: "Ordem do jogo" },
  { id: "0", label: "Mais rápidos" },
  { id: "1", label: "Melhor aceleração" },
  { id: "2", label: "Melhores no asfalto" },
  { id: "3", label: "Melhores fora da estrada" },
  { id: "price", label: "Mais caros" },
];
const FEW = 8; // places listed before "Ver todos"
const num = (n: number) => n.toLocaleString("pt-BR");
const inType = (v: Vehicle, type: string) => type === "all" || (type === "standout" ? !!v.standout : v.type === type);

// Kept outside the page, so coming back from the map finds the list as it was.
const [type, setType] = createSignal("all");
const [cls, setCls] = createSignal("");
const [sort, setSort] = createSignal("name");
const [query, setQuery] = createSignal("");

/** Every vehicle in the game with its photo: search, filter, compare, and find it on the map. */
export default function VehiclesPage() {
  const app = useApp();
  const classes = createMemo(() => [...new Set(VEHICLES.filter((v) => inType(v, type())).map((v) => v.class))]);
  const shown = createMemo(() => {
    const words = normalize(query()).split(" ").filter(Boolean);
    const list = VEHICLES.filter(
      (v) => inType(v, type()) && (!cls() || v.class === cls()) && words.every((w) => TEXTS.get(v.id)!.includes(w)),
    );
    const by = sort();
    if (by === "name") return list;
    const value = (v: Vehicle) => (by === "price" ? v.price : v.stats[Number(by)]) ?? -1;
    return list.filter((v) => value(v) >= 0).sort((a, b) => value(b) - value(a));
  });
  const open = createMemo(() => VEHICLES.find((v) => v.id === app.vehicle()));

  // Where each one is on the map: that comes with the locations' texts.
  const [places, setPlaces] = createSignal<Map<string, Item[]>>();
  onSettled(() => {
    app.data.loadDetails().then(
      () => {
        const by = new Map<string, Item[]>();
        for (const it of app.data.items) if (it.vehicle) by.set(it.vehicle, [...(by.get(it.vehicle) ?? []), it]);
        setPlaces(by);
      },
      () => {}, // offline: the photos and numbers still work
    );
  });

  return (
    <main class="page vehicles-page" aria-labelledby="vehicles-title">
      <header>
        <span class="eyebrow">VEÍCULOS</span>
        <h1 id="vehicles-title">Garagem de Leonida</h1>
        <p class="section-lead">
          Os {VEHICLES.length} veículos do menu Progresso. Toque num deles para ver a ficha e onde achar no mapa.
        </p>
      </header>
      <div class="vehicle-types" role="group" aria-label="Tipo de veículo">
        <For each={TYPES}>
          {(t) => (
            <button
              type="button"
              class={type() === t.id ? "on" : ""}
              aria-pressed={type() === t.id ? "true" : "false"}
              onClick={() => {
                setType(t.id);
                setCls("");
              }}
            >
              {t.label} <small>{VEHICLES.filter((v) => inType(v, t.id)).length}</small>
            </button>
          )}
        </For>
      </div>
      <div class="vehicle-filters">
        <input
          type="search"
          aria-label="Pesquisar veículo"
          placeholder="Nome, marca ou lugar..."
          value={query()}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <select aria-label="Classe" value={cls()} onChange={(e) => setCls(e.currentTarget.value)}>
          <option value="">Todas as classes</option>
          <For each={classes()}>{(c) => <option value={c}>{c}</option>}</For>
        </select>
        <select aria-label="Ordenar" value={sort()} onChange={(e) => setSort(e.currentTarget.value)}>
          <For each={SORTS}>{(s) => <option value={s.id}>{s.label}</option>}</For>
        </select>
      </div>
      <p class="vehicle-count" role="status">
        {shown().length === 1 ? "1 veículo" : `${shown().length} veículos`}
      </p>
      <div class="vehicle-grid">
        <For each={shown()}>
          {(v) => (
            <button class="vehicle-card" type="button" onClick={() => app.setVehicle(v.id)}>
              <img src={vehiclePhoto(v.id)} alt="" loading="lazy" decoding="async" width="512" height="256" />
              <span class="vehicle-copy">
                <strong>{v.name}</strong>
                <small>
                  {v.class}
                  {v.standout ? " · Exclusivo" : ""}
                </small>
                <Show when={sort() !== "name"}>
                  <em>{sort() === "price" ? `US$ ${num(v.price!)}` : `${num(v.stats[Number(sort())]!)} de 10`}</em>
                </Show>
              </span>
            </button>
          )}
        </For>
      </div>
      <Show when={!shown().length}>
        <p class="trophy-empty">Nenhum veículo encontrado. Tente outro filtro.</p>
      </Show>
      <footer class="guide-foot">
        <p>
          Fotos e fichas:{" "}
          <a href="https://leonidapedia.wiki/pt-br/vehicles/" target="_blank" rel="noopener">
            LeonidaPedia
          </a>
          , tiradas dos arquivos do jogo. Imagens da Rockstar Games. As notas são as barras do menu Progresso e servem
          para comparar; não são velocidades medidas. Barcos e aeronaves não têm notas no jogo.
        </p>
      </footer>
      <Sheet vehicle={open()} places={places()?.get(open()?.id ?? "") ?? []} />
    </main>
  );
}

function Sheet(props: { vehicle?: Vehicle; places: Item[] }) {
  const app = useApp();
  const [all, setAll] = createSignal(false);
  let dialog!: HTMLDialogElement;
  createEffect(
    () => props.vehicle?.id,
    (id) => {
      setAll(false);
      if (id && !dialog.open) dialog.showModal();
      if (!id && dialog.open) dialog.close();
      dialog.scrollTop = 0;
    },
  );
  const go = (id: string) => {
    app.setVehicle(undefined);
    app.openPin(id);
  };

  return (
    <dialog
      ref={dialog}
      class="vehicle-sheet"
      aria-labelledby="vehicle-name"
      onClose={() => {
        if (untrack(app.vehicle)) app.setVehicle(undefined);
      }}
      onClick={(e) => {
        if (e.target === dialog) dialog.close(); // the dimmed area around it
      }}
    >
      <Show when={props.vehicle}>
        {(v) => (
          <div class="vehicle-sheet-in">
            <button class="vehicle-close" type="button" aria-label="Fechar" onClick={() => dialog.close()}>
              ×
            </button>
            <img src={vehiclePhoto(v().id)} alt={`Foto de ${v().name}`} width="512" height="256" />
            <div class="vehicle-body">
              <span class="eyebrow">
                {v().class}
                {v().standout ? " · Exclusivo" : ""}
              </span>
              <h3 id="vehicle-name">{v().name}</h3>
              <Show when={v().en}>
                <p class="vehicle-en">Em inglês: {v().en}</p>
              </Show>
              <p class="vehicle-text">{v().text}</p>
              <dl class="vehicle-facts">
                <Show when={v().based}>
                  <dt>Feito a partir de</dt>
                  <dd>{v().based}</dd>
                </Show>
                <Show when={v().price}>
                  {(p) => (
                    <>
                      <dt>Preço de tabela</dt>
                      <dd>US$ {num(p())}</dd>
                    </>
                  )}
                </Show>
              </dl>
              <Show when={v().stats.some((s) => s !== null)}>
                <ul class="vehicle-meters">
                  <For each={METERS}>
                    {(m, i) => (
                      <li>
                        <span>{m}</span>
                        <span class="meter" aria-hidden="true">
                          <span style={{ width: `${(v().stats[i()] ?? 0) * 10}%` }} />
                        </span>
                        <b>{num(v().stats[i()] ?? 0)}</b>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <h4>Onde achar no mapa</h4>
              <Show
                when={props.places.length}
                fallback={<p class="vehicle-en">Ainda não há um local marcado no mapa para este veículo.</p>}
              >
                <div class="vehicle-places">
                  <For each={all() ? props.places : props.places.slice(0, FEW)}>
                    {(it) => (
                      <button type="button" onClick={() => go(it.id)}>
                        <span>
                          <strong>{it.district ?? it.area ?? "Leonida"}</strong>
                          <Show when={it.l10n?.description ?? it.description}>{(d) => <small>{d()}</small>}</Show>
                        </span>
                        <span class="vehicle-go">{app.found().has(it.id) ? "✓ Encontrado" : "Abrir"}</span>
                      </button>
                    )}
                  </For>
                </div>
                <Show when={!all() && props.places.length > FEW}>
                  <button class="btn" type="button" onClick={() => setAll(true)}>
                    Ver todos os {props.places.length} locais
                  </button>
                </Show>
              </Show>
            </div>
          </div>
        )}
      </Show>
    </dialog>
  );
}
