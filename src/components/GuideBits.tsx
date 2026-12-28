import { createSignal, For, Show } from "solid-js";
import { useApp } from "../state";
import { PlaceSnap } from "./MapSnap";
import { WILD } from "../guide/snap";
import { TRUST_LABEL, type Pin, type Trust } from "../guide/types";

/** Says how well the sources agree on an entry. */
export function TrustTag(props: { trust: Trust }) {
  return <span class={`trust ${props.trust}`}>{TRUST_LABEL[props.trust]}</span>;
}

/** The places an entry talks about: a picture of the map for each, which opens the place on the map. */
export function Pins(props: { pins?: Pin[] }) {
  return (
    <Show when={props.pins?.length}>
      <div class="places">
        <For each={props.pins}>{(p) => <PlaceCard pin={p} />}</For>
      </div>
    </Show>
  );
}

function PlaceCard(props: { pin: Pin }) {
  const app = useApp();
  const place = () => app.itemById.get(app.data.merged.get(props.pin.id) ?? props.pin.id);
  const [near, setNear] = createSignal<boolean | undefined>(undefined);
  const close = () => near() ?? !WILD.has(props.pin.id);
  return (
    <div class="place-card">
      <button class="place-btn" type="button" onClick={() => app.openPin(props.pin.id)}>
        <Show when={place()}>{(it) => <PlaceSnap id={props.pin.id} point={it()} close={close()} />}</Show>
        <span class="place-name">
          <strong>{props.pin.label}</strong>
          <Show when={place()?.district}>
            <small>{place()!.district}</small>
          </Show>
        </span>
        <span class="place-open">Abrir no mapa</span>
      </button>
      <div class="place-zoom" role="group" aria-label={`Imagem de ${props.pin.label}`}>
        <button type="button" aria-pressed={close() ? "true" : "false"} onClick={() => setNear(true)}>
          Perto
        </button>
        <button type="button" aria-pressed={close() ? "false" : "true"} onClick={() => setNear(false)}>
          Região
        </button>
      </div>
    </div>
  );
}
