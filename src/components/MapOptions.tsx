import { For, Show } from "solid-js";
import type { Style } from "../url";
import { useApp } from "../state";
import { copy } from "../copy";

const STYLES: { value: Style; label: string }[] = [
  { value: "oficial", label: "Oficial" },
  { value: "night", label: "Noite" },
  { value: "day", label: "Dia" },
];

/** Base map switch plus the district and found toggles. */
export function MapOptions() {
  const app = useApp();
  const progress = (name: string) => {
    const p = app.districtProgress(name);
    return `${p.got} de ${p.total} encontrados`;
  };
  return (
    <div class="bar">
      <div class="seg" role="radiogroup" aria-label="Estilo do mapa">
        <For each={STYLES}>
          {(s) => (
            <label>
              <input
                type="radio"
                name="style"
                value={s.value}
                checked={app.style() === s.value}
                onChange={() => app.setStyle(s.value)}
              />{" "}
              {s.label}
            </label>
          )}
        </For>
      </div>
      <Show when={app.district()}>
        {(name) => (
          <button
            class="chip chip-on"
            type="button"
            aria-label={`Mostrando só ${name()}, ${progress(name())}. Mostrar todos os distritos`}
            onClick={app.allDistricts}
          >
            Só {name()}, {progress(name())} <span aria-hidden="true">×</span>
          </button>
        )}
      </Show>
      <Chip label="🚪 Onde dá para entrar" name="enter" checked={app.enter()} onChange={app.setEnter} />
      <Chip label="Distritos" name="labels" checked={app.labels()} onChange={app.setLabels} />
      <Chip label="Ocultar encontrados" name="hidefound" checked={app.hideFound()} onChange={app.setHideFound} />
      <button
        class="chip share-progress"
        type="button"
        title="Copia um link que leva seus encontrados para outro aparelho"
        onClick={(e) => void copy(app.progressLink(), e.currentTarget)}
      >
        Compartilhar progresso
      </button>
    </div>
  );
}

function Chip(props: { label: string; name: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label class="chip">
      <input
        type="checkbox"
        name={props.name}
        checked={props.checked}
        onChange={(e) => props.onChange(e.currentTarget.checked)}
      />{" "}
      {props.label}
    </label>
  );
}
