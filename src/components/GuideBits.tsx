import { For, Show } from "solid-js";
import { useApp } from "../state";
import { TRUST_LABEL, type Pin, type Trust } from "../guide/types";

/** Says how well the sources agree on an entry. */
export function TrustTag(props: { trust: Trust }) {
  return <span class={`trust ${props.trust}`}>{TRUST_LABEL[props.trust]}</span>;
}

/** Buttons that open the places an entry talks about on the map. */
export function Pins(props: { pins?: Pin[] }) {
  const app = useApp();
  return (
    <Show when={props.pins?.length}>
      <div class="pins">
        <For each={props.pins}>
          {(p) => (
            <button class="pin-btn" type="button" onClick={() => app.openPin(p.id)}>
              📍 {p.label}
            </button>
          )}
        </For>
      </div>
    </Show>
  );
}
