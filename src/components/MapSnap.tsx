import { createMemo, For, Show } from "solid-js";
import { TILES_VERSION } from "../build";
import { TILES } from "../coords";
import { CLOSE, closeUp, placeIn, tilesOf, viewOf, type Point, type View } from "../guide/snap";

const pct = (n: number) => `${n * 100}%`;
const at = (v: View, p: Point) => {
  const { left, top } = placeIn(v, p);
  return { left: pct(left), top: pct(top) };
};

/** The tiles under a window. Loaded only once the picture is near the screen. */
function Ground(props: { view: View; pixels?: number }) {
  return (
    <For each={tilesOf(props.view, props.pixels)}>
      {(t) => (
        <img
          src={`${t.path}?v=${TILES_VERSION}`}
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          style={{ left: pct(t.left), top: pct(t.top), width: pct(t.width), height: pct(t.height) }}
        />
      )}
    </For>
  );
}

const WHOLE: View = { x: TILES.minX, y: TILES.minY, w: TILES.maxX - TILES.minX, h: TILES.maxY - TILES.minY };

/** A picture of the map around one place, close up or its region, with all of Leonida in the corner. */
export function PlaceSnap(props: { id: string; point: Point; close: boolean }) {
  const view = createMemo(() => viewOf([props.point], props.close ? CLOSE.width : 72, CLOSE.aspect));
  // The small map goes to the corner away from the marker, which sits off-centre at the map's edges.
  const left = () => placeIn(view(), props.point).left > 0.6;
  return (
    <span class="snap place" aria-hidden="true">
      <Show when={props.close} fallback={<Ground view={view()} />}>
        <img class="snap-close" src={closeUp(props.id)} alt="" loading="lazy" decoding="async" draggable="false" />
      </Show>
      <i class="snap-pin" style={at(view(), props.point)} />
      <span class={`snap-whole${left() ? " left" : ""}`}>
        <Ground view={WHOLE} pixels={160} />
        <i class="snap-dot" style={at(WHOLE, props.point)} />
      </span>
    </span>
  );
}

/** A thumbnail for lists. */
export function ThumbSnap(props: { point: Point }) {
  const view = createMemo(() => viewOf([props.point], 80, 4 / 3));
  return (
    <span class="snap thumb" aria-hidden="true">
      <Ground view={view()} pixels={160} />
      <i class="snap-dot" style={at(view(), props.point)} />
    </span>
  );
}

/** A stretch of a route: its stops, numbered from `first`, joined in order. */
export function LegSnap(props: { stops: (Point & { name: string })[]; first: number; done: (i: number) => boolean }) {
  const view = createMemo(() => viewOf(props.stops, 60, 4 / 3));
  return (
    <div
      class="snap leg"
      role="img"
      aria-label={`Mapa das paradas ${props.first} a ${props.first + props.stops.length - 1}`}
    >
      <Ground view={view()} />
      <Show when={props.stops.length > 1}>
        <svg viewBox={`${view().x} ${view().y} ${view().w} ${view().h}`} aria-hidden="true">
          <polyline points={props.stops.map((s) => `${s.x},${s.y}`).join(" ")} />
        </svg>
      </Show>
      <For each={props.stops}>
        {(s, i) => (
          <b class={`snap-num${props.done(i()) ? " done" : ""}`} style={at(view(), s)}>
            {props.first + i()}
          </b>
        )}
      </For>
    </div>
  );
}
