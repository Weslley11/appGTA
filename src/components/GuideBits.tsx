import { For, Show } from "solid-js";
import { useApp } from "../state";
import { PlaceSnap } from "./MapSnap";
import { TRUST_LABEL, type Pin, type Trust } from "../guide/types";

/** Says how well the sources agree on an entry. */
export function TrustTag(props: { trust: Trust }) {
  return <span class={`trust ${props.trust}`}>{TRUST_LABEL[props.trust]}</span>;
}

/** The places an entry talks about: a picture of the map for each, which opens the place on the map. */
export function Pins(props: { pins?: Pin[] }) {
  const app = useApp();
  const placeOf = (id: string) => app.itemById.get(app.data.merged.get(id) ?? id);
  return (
    <Show when={props.pins?.length}>
      <div class="places">
        <For each={props.pins}>
          {(p) => (
            <button class="place-btn" type="button" onClick={() => app.openPin(p.id)}>
              <Show when={placeOf(p.id)}>{(it) => <PlaceSnap point={it()} />}</Show>
              <span class="place-name">
                <strong>{p.label}</strong>
                <Show when={placeOf(p.id)?.district}>
                  <small>{placeOf(p.id)!.district}</small>
                </Show>
              </span>
              <span class="place-open">Abrir no mapa</span>
            </button>
          )}
        </For>
      </div>
    </Show>
  );
}
