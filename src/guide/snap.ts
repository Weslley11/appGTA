// The small map pictures in the guide: which part of the map to show, and the tiles that draw it.
import { OFFSET, TILES, tilePath } from "../coords.ts";

export type Point = { x: number; y: number };
/** A window on the map, in map units. */
export type View = { x: number; y: number; w: number; h: number };

/** The close-up of a place, drawn ahead by scripts/build-guide-snaps.ts: about 500 metres across. */
export const CLOSE = { width: 16, aspect: 16 / 9 };
export const closeUp = (id: string) => `guide-snaps/${id}.webp`;
/** Places in the wild or at sea, where a close-up has nothing to go by: their picture opens on the region. */
export const WILD = new Set([
  ...["036", "043", "044", "072", "073", "074", "075"].map((n) => `easter-egg-${n}`),
  ...["006", "018", "040", "073"].map((n) => `unique-weapon-${n}`),
  ...["hunting-013", "hunting-018", "random-event-105", "random-event-687", "side-mission-043", "standout-vehicle-165"],
]);

const clamp = (n: number, min: number, max: number) => (max < min ? (min + max) / 2 : Math.min(max, Math.max(min, n)));

/** The window around the points, at least `minWidth` wide, kept inside the drawn map where it fits. */
export function viewOf(points: Point[], minWidth: number, aspect: number): View {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.max(minWidth, (x1 - x0) * 1.25, (y1 - y0) * 1.25 * aspect);
  const h = w / aspect;
  return {
    x: clamp((x0 + x1 - w) / 2, TILES.minX, TILES.maxX - w),
    y: clamp((y0 + y1 - h) / 2, TILES.minY, TILES.maxY - h),
    w,
    h,
  };
}

/** Pixels a picture should have across. Low on purpose: these tiles take 4 MB each once decoded. */
const SHARP = 560;

/** The tiles that cover a window, with their place in it as a share of its size. */
export function tilesOf(v: View, pixels = SHARP) {
  // Folder level f has 4 * 2^f pixels per map unit.
  const level = clamp(Math.ceil(Math.log2(pixels / v.w / 4)), -2, 3);
  const size = 256 / 2 ** level;
  const shift = OFFSET / size;
  const tiles: { path: string; left: number; top: number; width: number; height: number }[] = [];
  const first = (from: number, min: number) => Math.floor(Math.max(from, min) / size);
  const end = (to: number, max: number) => Math.min(to, max) / size;
  for (let ty = first(v.y, TILES.minY); ty < end(v.y + v.h, TILES.maxY); ty++)
    for (let tx = first(v.x, TILES.minX); tx < end(v.x + v.w, TILES.maxX); tx++)
      tiles.push({
        path: tilePath("oficial", level + 5, tx + shift, ty + shift),
        left: (tx * size - v.x) / v.w,
        top: (ty * size - v.y) / v.h,
        width: size / v.w,
        height: size / v.h,
      });
  return tiles;
}

/** Where a point falls in a window, as a share of its size. */
export const placeIn = (v: View, p: Point) => ({ left: (p.x - v.x) / v.w, top: (p.y - v.y) / v.h });
