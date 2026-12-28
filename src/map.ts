// The map itself: MapLibre GL, drawn on the GPU and driven imperatively. The Solid UI talks to it
// through the controller createMap() returns; nothing in here knows about Solid.
import {
  GeoJSONSource,
  LngLat,
  LngLatBounds,
  Map as GLMap,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from "maplibre-gl";
import type {
  ControlPosition,
  ExpressionSpecification,
  MapGeoJSONFeature,
  PointLike,
  StyleSpecification,
} from "maplibre-gl";
import type * as GeoJSON from "geojson";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { Data, Item } from "./data";
import type { Filters, View } from "./url";
import { copy } from "./copy";
import { LICENSE_URL, REPO_URL } from "./repo";
import { BASEMAP_VERSION, ICONS_URL, TILES_VERSION, vehiclePhoto } from "./build";
import { lngLatToUnits, tilePath, TILES, toLeafletZoom, toMapZoom, unitsToLngLat } from "./coords";
import { AERIAL_FROM, AERIAL_URL, applyBasemap, basemapLayers, ENTER_GREEN, enterLayers, POSTER_FADE } from "./basemap";
import { enterInfo, isEnterable, markEnterable } from "./interiors";
import { splitFacts } from "./facts";
import { streetNames } from "./streets";
import {
  districtAt,
  missingLocationUrl,
  realWorldMapUrl,
  streetViewUrl,
  realWorldUrl,
  screenshotUrl,
  toGame,
  wrongLocationUrl,
} from "./report";

// Vite doesn't follow MapLibre's own worker lookup, so hand it the bundled file.
setWorkerUrl(workerUrl);

export type MapOptions = {
  el: HTMLElement;
  data: Data;
  filters: Filters;
  view?: View;
  embed: boolean;
  isFound(id: string): boolean;
  toggleFound(id: string): boolean;
  onMove(): void;
  openPanel(): void;
  /** A district outline or name was clicked. */
  onDistrict(name: string): void;
  /** Opens a vehicle's sheet, with its photo and numbers. */
  openVehicle: (id: string) => void;
  /** Room the panel takes on the left, so fitted views centre in the space beside it. */
  panelWidth(): number;
};
export type MapController = Awaited<ReturnType<typeof createMap>>;

const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const BASE = location.origin + location.pathname;
const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
const IOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Pixels drawn per CSS pixel. Phones have 3, but the eye can't tell 3 from 2 on a moving map, and 2
 * means less than half the pixels to paint on every frame.
 */
const RATIO = Math.min(devicePixelRatio || 1, 2);
const PHONE = matchMedia("(pointer: coarse)").matches;
/** Tiles kept per source after leaving the screen. Each poster tile takes 4 MB decoded; Safari closes pages that hoard. */
const TILE_CACHE = PHONE ? 20 : 100;

// Zooms below are Leaflet's (coords.ts converts).
const PAN_PAD = 0.3; // how far past the tiles the view may go, as a share of their size
const CLUSTER_BELOW = 3; // clusters below this zoom (whole levels only: MapLibre clusters per level)
const CLUSTER_RADIUS = 40; // px
const PIN_GROWS_AT = 3.5; // blips step from radius 8 to 10 here, and to 12 one and a half levels in
const DISTRICT_FILL_UNTIL = 3; // districts are clickable areas below this zoom
const FOUND_FILL = "#56627A";
const EMPTY: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: "FeatureCollection", features: [] };

/** A colour pale enough that a white glyph on it can't be seen. */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 200;
};
type Sprite = HTMLCanvasElement & { w: number; h: number; ax: number; ay: number };
type XY = [number, number];

const lngLat = (x: number, y: number): XY => {
  const p = unitsToLngLat(x, y);
  return [p.lng, p.lat];
};
/** The box around some map-unit points, grown by `pad` of its size on each side. */
const boundsOf = (pts: XY[], pad = 0) => {
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const px = (x1 - x0) * pad,
    py = (y1 - y0) * pad;
  return new LngLatBounds(lngLat(x0 - px, y1 + py), lngLat(x1 + px, y0 - py));
};

export async function createMap(o: MapOptions) {
  const { catBy, items, districts, shownKinds } = o.data;
  let filters = o.filters;
  const byId = new Map(items.map((it) => [it.id, it]));
  const at = new Map(items.map((it) => [it.id, lngLat(it.x, it.y)]));
  const kinds = [...new Set(items.map((it) => it.kind))];

  // --- Icons -------------------------------------------------------------------------------
  // Lucide icons (ISC), all in one file (scripts/app-bundle.ts). They load while the map starts, not before it.
  const ICONS: Record<string, HTMLImageElement> = {};
  const loadIcons = async () => {
    const r = await fetch(ICONS_URL);
    if (!r.ok) return; // badges fall back to an emoji
    const svgs = (await r.json()) as Record<string, string>;
    const add = async (to: Record<string, HTMLImageElement>, key: string, src: string | undefined) => {
      if (!src) return;
      const img = new Image();
      img.src = src;
      try {
        await img.decode();
        to[key] = img;
      } catch {
        /* keep the fallback */
      }
    };
    await Promise.all([
      ...shownKinds.map((k) => {
        const svg = svgs[k.key]
          ?.replace(/currentColor/g, "#fff")
          .replace(/stroke-width="2"/, 'stroke-width="2.25"')
          .replace(/width="24"/, 'width="96"')
          .replace(/height="24"/, 'height="96"'); // rasterise large, draw small: crisp
        return add(ICONS, k.key, svg && `data:image/svg+xml,${encodeURIComponent(svg)}`);
      }),
    ]);
  };
  const iconsReady = loadIcons().catch(() => {});
  // The texts say which places you can enter, so pins and names wait for them too.
  const detailsReady = o.data.loadDetails();

  // --- Sprites -----------------------------------------------------------------------------
  // Every kind, size and found state is drawn once to an offscreen canvas and stamped with
  // drawImage. Sizes are CSS pixels; (ax, ay) is the point that sits on the location.
  const sprites = new Map<string, Sprite>();
  const makeSprite = (
    key: string,
    w: number,
    h: number,
    ax: number,
    ay: number,
    draw: (x: CanvasRenderingContext2D) => void,
  ) => {
    const dpr = RATIO;
    const c = Object.assign(document.createElement("canvas"), { w, h, ax, ay });
    c.width = Math.ceil(w * dpr);
    c.height = Math.ceil(h * dpr);
    const x = c.getContext("2d")!;
    x.scale(dpr, dpr);
    draw(x);
    sprites.set(key, c);
    return c;
  };
  /** The category badge: a white icon on a rounded square in the category colour. */
  /** The "you can go in" mark: a green disc with a white door, centred on (cx, cy). */
  const doorMark = (x: CanvasRenderingContext2D, cx: number, cy: number, rr: number) => {
    x.beginPath();
    x.arc(cx, cy, rr, 0, Math.PI * 2);
    x.fillStyle = ENTER_GREEN;
    x.fill();
    x.lineWidth = Math.max(1, rr * 0.28);
    x.strokeStyle = "#0b1626";
    x.stroke();
    x.fillStyle = "#0b1626";
    const dw = rr * 0.7,
      dh = rr * 1.05;
    x.fillRect(cx - dw / 2, cy - dh / 2, dw, dh);
    x.fillStyle = ENTER_GREEN;
    x.fillRect(cx + dw * 0.12, cy, dw * 0.18, dw * 0.18);
  };
  function badge(kind: string, r: number, done = false, pin = true, enter = false): Sprite {
    const key = `${kind}:${r}:${done}:${pin}:${enter}`;
    const hit = sprites.get(key);
    if (hit) return hit;
    const { colour, icon } = catBy[kind];
    const fill = done ? FOUND_FILL : colour;
    if (r < 6) {
      const m = r + 2;
      return makeSprite(key, m * 2, m * 2, m, m, (x) => {
        x.beginPath();
        x.arc(m, m, r, 0, Math.PI * 2);
        x.fillStyle = fill;
        x.fill();
        x.lineWidth = 1.25;
        x.strokeStyle = "rgba(9,19,33,.85)";
        x.stroke();
      });
    }
    // A round blip, like the game's own map markers: the category colour in a dark rim, centred on
    // the spot (`pin` is kept for callers; the tailed pin shape is gone).
    void pin;
    const side = r * 2,
      pad = Math.ceil(r * 0.45) + 2;
    const w = side + pad * 2,
      h = w,
      c = w / 2;
    return makeSprite(key, w, h, c, c, (x) => {
      x.save();
      x.shadowColor = "rgba(0,0,0,.55)";
      x.shadowBlur = r * 0.5;
      x.shadowOffsetY = r * 0.12;
      x.beginPath();
      x.arc(c, c, r, 0, Math.PI * 2);
      x.fillStyle = "#0b1626";
      x.fill();
      x.restore();
      x.beginPath();
      x.arc(c, c, r - Math.max(1.5, r * 0.16), 0, Math.PI * 2);
      x.fillStyle = fill;
      x.fill();
      x.lineWidth = Math.max(0.75, r * 0.07);
      x.strokeStyle = "rgba(255,255,255,.45)";
      x.stroke();
      const g = side * 0.54,
        gx = pad + (side - g) / 2;
      x.globalAlpha = done ? 0.55 : 1;
      if (ICONS[kind] && isLight(fill)) {
        // white glyph on a white badge ("Outros") vanished: draw it dark there
        const dpr = RATIO;
        const t = document.createElement("canvas");
        t.width = t.height = Math.ceil(g * dpr);
        const tx = t.getContext("2d")!;
        tx.drawImage(ICONS[kind], 0, 0, t.width, t.height);
        tx.globalCompositeOperation = "source-in";
        tx.fillStyle = "#18233a";
        tx.fillRect(0, 0, t.width, t.height);
        x.drawImage(t, gx, gx, g, g);
      } else if (ICONS[kind]) x.drawImage(ICONS[kind], gx, gx, g, g);
      else {
        // emoji fallback, flattened to white
        const dpr = RATIO;
        const t = document.createElement("canvas");
        t.width = t.height = Math.ceil(side * dpr);
        const tx = t.getContext("2d")!;
        tx.scale(dpr, dpr);
        tx.font = `${Math.round(g)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        tx.textAlign = "center";
        tx.textBaseline = "middle";
        tx.fillText(icon, side / 2, side / 2 + 1);
        tx.globalCompositeOperation = "source-in";
        tx.fillStyle = "#fff";
        tx.fillRect(0, 0, side, side);
        x.drawImage(t, pad, pad, side, side);
      }
      x.globalAlpha = 1;
      if (enter) doorMark(x, c + r * 0.78, c - r * 0.78, Math.max(3.5, r * 0.36));
    });
  }
  // Lists and popups show the blip cropped to its circle, so it fills the icon box.
  const badgeUrls = new Map<string, string>();
  const badgeUrl = (kind: string) => {
    const made = badgeUrls.get(kind);
    if (made) return made;
    const s = badge(kind, 12, false, false),
      k = s.width / s.w,
      side = Math.ceil(26 * k),
      c = document.createElement("canvas");
    c.width = c.height = side;
    c.getContext("2d")!.drawImage(s, (side - s.width) / 2, (side - s.height) / 2);
    const url = c.toDataURL();
    badgeUrls.set(kind, url);
    return url;
  };
  // Every marker is a blip of one design now; the hand-drawn pins mixed too many styles.
  const itemIcon = (it: Item) => badgeUrl(it.kind);
  const kindIcon = (kind: string) => badgeUrl(kind);

  const inDistrict = (it: Item, f: Filters) => !f.district || it.district === f.district;
  const visible = (it: Item) =>
    filters.kinds.has(it.kind) &&
    inDistrict(it, filters) &&
    !(filters.hideFound && o.isFound(it.id)) &&
    (!filters.enter || isEnterable(it));

  /** A cluster bubble: dark disc, ring of its top categories, count in the middle. */
  function clusterSprite(count: number, slices: [string, number][]): Sprite {
    const r = Math.round(15 + Math.min(11, Math.log2(count) * 2.2)),
      m = r + 12; // room for the shadow
    return makeSprite(`cl:${count}:${slices.join(";")}`, m * 2, m * 2, m, m, (ctx) => {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.5)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.arc(m, m, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15,29,48,.92)";
      ctx.fill();
      ctx.restore();
      let a = -Math.PI / 2;
      ctx.lineWidth = 4;
      for (const [colour, n] of slices) {
        const b = a + (n / count) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(m, m, r - 3, a, b);
        ctx.strokeStyle = colour;
        ctx.stroke();
        a = b;
      }
      ctx.fillStyle = "#F5EFE6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${r < 20 ? 12 : 14}px Archivo, system-ui, sans-serif`;
      ctx.fillText(count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count), m, m + 1);
    });
  }
  /** A place name for the close-up map: light text with a dark halo, a green door first if you can go in. */
  function nameSprite(it: Item): Sprite {
    const enter = isEnterable(it),
      font = `600 11px Archivo, system-ui, sans-serif`;
    const m = document.createElement("canvas").getContext("2d")!;
    m.font = font;
    const name = it.label.length > 28 ? `${it.label.slice(0, 27)}…` : it.label;
    const tw = Math.ceil(m.measureText(name).width),
      lead = enter ? 14 : 0,
      w = tw + lead + 8,
      h = 18;
    return makeSprite(`name:${it.id}`, w, h, w / 2, 0, (x) => {
      if (enter) doorMark(x, 9, h / 2, 5.5);
      x.font = font;
      x.textBaseline = "middle";
      x.lineJoin = "round";
      x.lineWidth = 3.5;
      x.strokeStyle = "rgba(8,14,26,.92)";
      x.strokeText(name, 4 + lead, h / 2 + 0.5);
      x.fillStyle = enter ? "#d9ffe9" : "#F5EFE6";
      x.fillText(name, 4 + lead, h / 2 + 0.5);
    });
  }
  /** Categories in a cluster, most first, from the per-kind counts MapLibre sums for it. */
  const clusterKinds = (p: Record<string, unknown>) =>
    kinds
      .map((k): [string, number] => [k, Number(p[`k:${k}`] ?? 0)])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);

  // --- Map -----------------------------------------------------------------------------------
  // Image names the layers ask for; styleimagemissing below draws each one the first time it's needed.
  //   pin|<slug>|<r>|<done>, badge|<kind>|<r>|<done>, cl|<count>|<count per kind, in `kinds` order>
  const sized = (r: string): ExpressionSpecification => [
    "concat",
    ["get", "img"],
    `|${r}|`,
    ["case", ["==", ["get", "done"], 1], "true", "false"],
    "|",
    ["to-string", ["get", "ent"]],
  ];
  const clusterImage: ExpressionSpecification = [
    "concat",
    "cl|",
    ["to-string", ["get", "point_count"]],
    "|",
    ...kinds.map((k, i): ExpressionSpecification => ["concat", i ? "," : "", ["to-string", ["get", `k:${k}`]]]),
  ];

  const pinData = (): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
    type: "FeatureCollection",
    features: items.filter(visible).map((it) => {
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: at.get(it.id)! },
        properties: {
          id: it.id,
          kind: it.kind,
          img: `badge|${it.kind}`,
          done: o.isFound(it.id) ? 1 : 0,
          ent: isEnterable(it) ? 1 : 0,
        },
      };
    }),
  });
  const districtData: GeoJSON.FeatureCollection<GeoJSON.MultiPolygon> = {
    type: "FeatureCollection",
    features: districts.map((d) => ({
      type: "Feature",
      geometry: { type: "MultiPolygon", coordinates: d.rings.map((ring) => [ring.map(([x, y]) => lngLat(x, y))]) },
      properties: { name: d.name },
    })),
  };

  // Names on the close-up map: places, landmarks and anything you can go into; the rest are just pins.
  const isPlace = (it: Item) =>
    catBy[it.kind]?.group === "Places" || ["bank", "store", "arcade", "range"].includes(it.kind);
  // Not worth a name on the map: street furniture, and names that only repeat the type.
  const UNNAMED = new Set(["atm", "ev charger", "bus stop", "parking garage", "helipad", "city / town", "car wash"]);
  const worthNaming = (it: Item) =>
    !!it.name &&
    !["transport", "nature"].includes(it.kind) &&
    !UNNAMED.has((it.type ?? "").toLowerCase()) &&
    it.name.toLowerCase() !== (it.type ?? "").toLowerCase() &&
    (isPlace(it) || isEnterable(it));
  const nameData = (): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
    type: "FeatureCollection",
    features: items.filter(worthNaming).map((it) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: at.get(it.id)! },
      properties: { img: `name|${it.id}`, rank: isEnterable(it) ? 0 : it.kind === "building" ? 1 : 2 },
    })),
  });
  const tileUrl = (style: string) => `${new URL("gtatile", BASE).href}/${style}/{z}/{x}/{y}`;
  const attribution = `<a href="${REPO_URL}" target="_blank" rel="noopener">Open GTA 6 Map</a> (<a href="${LICENSE_URL}" target="_blank" rel="noopener">CC BY 4.0</a>)`;
  const hovered = (on: number, off: number): ExpressionSpecification => [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    on,
    off,
  ];
  const inset = 0.01; // keeps the edge off the next tile, which has no file
  const bounds: [number, number, number, number] = [
    ...lngLat(TILES.minX + inset, TILES.maxY - inset),
    ...lngLat(TILES.maxX - inset, TILES.minY + inset),
  ];
  const style: StyleSpecification = {
    version: 8,
    sources: {
      base: {
        type: "raster",
        tiles: [tileUrl("oficial")],
        tileSize: 512,
        minzoom: 3, // folder level -2 (coords.ts)
        maxzoom: 8, // folder level 3, the poster's sharpest; MapLibre stretches it past that
        bounds,
        attribution,
      },
      // The aerial picture (LeonidaPedia's top-down render of the game), close in under "Oficial". Its
      // ~100 MB of tiles live on the repo's "aereo" branch, served by raw.githubusercontent.com, so
      // they don't count against GitHub Pages' 1 GB.
      aerial: {
        type: "raster",
        tiles: [tileUrl("aereo")],
        tileSize: 512,
        minzoom: 5, // folder level 0
        maxzoom: 10, // folder level 5: 64 px a unit, half a metre a pixel
        bounds,
        // the locations stay CC BY data: keep their credit when the poster (which carries it) is gone
        attribution: `<a href="https://leonidapedia.wiki/downloads/maps" target="_blank" rel="noopener">LeonidaPedia</a> | ${attribution}`,
      },
      // Fetched only at the zooms where a visible layer draws it (basemapLayers).
      basemap: {
        type: "vector",
        tiles: [`${new URL("basemap", BASE).href}/{z}/{x}/{y}.pbf?v=${BASEMAP_VERSION}`],
        minzoom: 3,
        maxzoom: 8, // scripts/build-basemap.ts; stretched past it, which vectors take well
        bounds,
        attribution, // the poster's source, which also credits it, is off up close
      },
      names: { type: "geojson", data: EMPTY },
      districts: { type: "geojson", data: districtData, promoteId: "name" },
      pins: {
        type: "geojson",
        data: EMPTY, // filled once the icons are in
        cluster: true,
        clusterMaxZoom: toMapZoom(CLUSTER_BELOW) - 1,
        clusterRadius: CLUSTER_RADIUS,
        clusterProperties: Object.fromEntries(
          kinds.map((k) => [`k:${k}`, ["+", ["case", ["==", ["get", "kind"], k], 1, 0]]]),
        ),
      },
    },
    layers: [
      ...basemapLayers(filters.style),
      {
        id: "aerial",
        type: "raster",
        source: "aerial",
        minzoom: AERIAL_FROM,
        layout: { visibility: filters.style === "oficial" ? "visible" : "none" },
        paint: { "raster-fade-duration": 0, "raster-resampling": "linear" },
      },
      {
        id: "base",
        type: "raster",
        source: "base",
        maxzoom: POSTER_FADE[1], // faded out by then
        paint: {
          "raster-fade-duration": 0,
          "raster-resampling": "linear",
          // close in, the poster blurs: it fades out over the sharp vector map underneath
          "raster-opacity": ["interpolate", ["linear"], ["zoom"], POSTER_FADE[0], 1, POSTER_FADE[1], 0],
        },
      },
      ...enterLayers(),
      {
        id: "district-fill",
        type: "fill",
        source: "districts",
        maxzoom: toMapZoom(DISTRICT_FILL_UNTIL),
        paint: { "fill-color": "#F5EFE6", "fill-opacity": hovered(0.09, 0.03) },
      },
      {
        id: "district-line",
        type: "line",
        source: "districts",
        paint: {
          "line-color": "#F5EFE6",
          "line-width": 1.5,
          "line-dasharray": [5 / 1.5, 6 / 1.5],
          "line-opacity": hovered(0.95, 0.5),
        },
      },
      {
        id: "names",
        type: "symbol",
        source: "names",
        minzoom: toMapZoom(3.6),
        layout: {
          "icon-image": ["get", "img"],
          "icon-anchor": "top",
          "icon-offset": [0, 3],
          "icon-padding": 2,
          "symbol-sort-key": ["get", "rank"],
        },
        paint: { "icon-opacity": ["interpolate", ["linear"], ["zoom"], toMapZoom(3.6), 0, toMapZoom(3.9), 1] },
      },
      {
        id: "clusters",
        type: "symbol",
        source: "pins",
        filter: ["has", "point_count"],
        layout: { "icon-image": clusterImage, "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "pins",
        type: "symbol",
        source: "pins",
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": [
            "step",
            ["zoom"],
            sized("8"),
            toMapZoom(PIN_GROWS_AT),
            sized("10"),
            toMapZoom(PIN_GROWS_AT + 1.5),
            sized("12"),
          ],
          "icon-anchor": "center",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      },
    ],
  };

  // The view never strays more than PAN_PAD past the tiles; a view wider than that stays centred,
  // as Leaflet's maxBounds did. MapLibre's own maxBounds would raise the minimum zoom instead.
  const clampCenter = (c: LngLat, zoom: number) => {
    const scale = 2 ** toLeafletZoom(zoom), // px per map unit
      { x, y } = lngLatToUnits(c);
    const axis = (v: number, lo: number, hi: number, viewPx: number) => {
      const pad = (hi - lo) * PAN_PAD,
        half = viewPx / scale / 2;
      return hi - lo + 2 * pad <= 2 * half ? (lo + hi) / 2 : Math.min(Math.max(v, lo - pad + half), hi + pad - half);
    };
    const [lng, lat] = lngLat(
      axis(x, TILES.minX, TILES.maxX, o.el.clientWidth),
      axis(y, TILES.minY, TILES.maxY, o.el.clientHeight),
    );
    return new LngLat(lng, lat);
  };

  // First view: a ?view= link, a ?district= link's district, or the area the locations cover, not the
  // whole tile square (mostly sea), so the island fills a phone screen instead of a third of it.
  const districtBounds = new Map(districts.map((d) => [d.name, boundsOf(d.rings.flat())]));
  const firstBounds =
    (filters.district && districtBounds.get(filters.district)) ||
    boundsOf(
      items.map((it) => [it.x, it.y]),
      0.04,
    );
  const map = new GLMap({
    container: o.el,
    style,
    ...(o.view
      ? { center: lngLat(o.view.x, o.view.y), zoom: toMapZoom(o.view.zoom) }
      : { bounds: firstBounds, fitBoundsOptions: { padding: { left: o.panelWidth(), top: 0, right: 0, bottom: 0 } } }),
    minZoom: toMapZoom(-1),
    maxZoom: toMapZoom(6),
    fadeDuration: 0,
    refreshExpiredTiles: false,
    maxTileCacheSize: TILE_CACHE,
    pixelRatio: RATIO,
    crossSourceCollisions: false,
    renderWorldCopies: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    maxPitch: 0,
    attributionControl: { compact: false },
    transformRequest: (url) => {
      const m = /\/gtatile\/(\w+)\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
      if (!m) return undefined;
      const path = tilePath(m[1], +m[2], +m[3], +m[4]);
      return m[1] === "aereo"
        ? { url: `${AERIAL_URL}${path.replace(/^tiles\//, "")}` }
        : { url: `${new URL(path, BASE).href}?v=${TILES_VERSION}` };
    },
    transformCameraUpdate: ({ center, zoom }) => ({ center: clampCenter(center, zoom) }),
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  const streets = streetNames(map, RATIO, () => filters.style === "night");
  // Draws each image the first time a tile asks for it; MapLibre holds that tile until it's there.
  map.setMissingStyleImageResolver((id) => {
    if (map.hasImage(id)) return; // two tiles asked at once
    if (id.startsWith("street|")) return streets.draw(id);
    const [type, a, b, c, d] = id.split("|");
    let s: Sprite;
    if (type === "cl") {
      const count = Number(a),
        top = clusterKinds(Object.fromEntries(b.split(",").map((n, i) => [`k:${kinds[i]}`, n])));
      // Top four categories by share, the rest as one muted slice: more reads as confetti.
      s = clusterSprite(count, [
        ...top.slice(0, 4).map(([k, n]): [string, number] => [catBy[k].colour, n]),
        ...(top.length > 4 ? [["#56627A", top.slice(4).reduce((t, [, n]) => t + n, 0)] as [string, number]] : []),
      ]);
    } else if (type === "badge") s = badge(a, Number(b), c === "true", true, d === "1");
    else if (type === "name") s = nameSprite(byId.get(id.slice(5))!);
    else return;
    map.addImage(id, s.getContext("2d")!.getImageData(0, 0, s.width, s.height), {
      pixelRatio: RATIO,
    });
  });
  // Not "load": that waits for every tile on screen, and the pins needn't.
  await Promise.all([new Promise((resolve) => map.once("style.load", resolve)), iconsReady, detailsReady]);
  applyBasemap(map, filters.style, filters.enter);
  streets.add("names");

  const control = (el: HTMLElement, position: ControlPosition) => {
    const box = document.createElement("div");
    box.className = "maplibregl-ctrl";
    box.append(el);
    map.addControl({ onAdd: () => box, onRemove: () => box.remove() }, position);
  };
  const filtersBtn = document.createElement("button");
  filtersBtn.className = "ctl ctl-filters";
  filtersBtn.type = "button";
  filtersBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg> Filtros';
  filtersBtn.onclick = () => o.openPanel();
  control(filtersBtn, "top-left");
  map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");

  // --- Popups --------------------------------------------------------------------------------
  // One popup at a time, and a ring on the selected pin so it is easy to find again after panning.
  const pulseEl = document.createElement("div");
  pulseEl.className = "pulse";
  const pulse = new Marker({ element: pulseEl, anchor: "top-left" });
  let current: Popup | undefined;
  const tip = new Popup({ closeButton: false, closeOnClick: false, className: "tip", anchor: "bottom", offset: 28 });

  /** MapLibre popups don't pan into view; this keeps one clear of the panel and the screen edges. */
  const panIntoView = (p: Popup) =>
    requestAnimationFrame(() => {
      const r = p.getElement()?.getBoundingClientRect(),
        m = o.el.getBoundingClientRect();
      if (!r) return;
      const phone = innerWidth < 800,
        left = m.left + (phone ? 16 : Math.max(16, o.panelWidth() + 12)),
        top = m.top + (phone ? 16 : 20),
        right = m.right - 16,
        bottom = m.bottom - 16;
      const dx = r.left < left ? r.left - left : r.right > right ? r.right - right : 0;
      const dy = r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
      if (dx || dy) map.panBy([dx, dy] as PointLike, { duration: REDUCED_MOTION ? 0 : 250 });
    });

  function openPopup(where: XY, content: HTMLElement, opts: { minWidth: number; offset: number; ring: boolean }) {
    current?.remove();
    tip.remove();
    content.style.minWidth = `${opts.minWidth}px`;
    const p = new Popup({ maxWidth: "320px", anchor: "bottom", offset: opts.offset, focusAfterOpen: false })
      .setLngLat(where)
      .setDOMContent(content)
      .addTo(map);
    current = p;
    if (opts.ring) pulse.setLngLat(where).addTo(map);
    p.on("close", () => {
      if (current === p) {
        current = undefined;
        pulse.remove();
      }
    });
    panIntoView(p);
    return p;
  }
  const openItem = (it: Item) => openPopup(at.get(it.id)!, popup(it), { minWidth: 280, offset: 16, ring: true });

  /** The description: its prose (in Portuguese where translated), then its "Label: value" facts as a list. */
  const describe = (it: Item) => {
    if (!it.description) return "";
    const { text, facts } = splitFacts(it.description);
    const prose = it.l10n?.description || text;
    return `${prose ? `<p>${esc(prose)}</p>` : ""}${
      facts.length
        ? `<dl class="pop-facts">${facts.map(([k, v]) => `<dt>${esc(o.data.factLabel(k))}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`
        : ""
    }`;
  };
  function popup(it: Item) {
    const c = catBy[it.kind];
    const el = document.createElement("div");
    el.className = "pop";
    el.innerHTML = `
      ${it.screenshot ? `<a class="pop-shot" href="${esc(it.screenshot)}" target="_blank" rel="noopener"><img src="${esc(it.screenshot)}" alt="Imagem de ${esc(it.label)}" loading="lazy"></a>` : it.vehicle ? `<div class="pop-shot"><img src="${vehiclePhoto(it.vehicle)}" alt="Foto de ${esc(it.label)}" width="512" height="256"></div>` : ""}
      <div class="pop-body">
        <div class="pop-kind"><img src="${itemIcon(it)}" alt="">${esc(it.l10n?.type || it.type || c.name)}</div>
        <h3>${esc(it.label)}</h3>
        ${it.label !== it.name ? `<p class="muted">${esc(it.name)}</p>` : ""}
        ${describe(it)}
        ${it.vehicle ? `<button type="button" class="pop-vehicle" data-vehicle>${it.screenshot ? `<img src="${vehiclePhoto(it.vehicle)}" alt="" width="96" height="48">` : ""}<span>Ver ficha do veículo</span></button>` : ""}
        ${it.area || it.district ? `<p class="muted">${esc(it.area || it.district)}</p>` : ""}
        ${it.real_life ? `<p><span class="muted">Na vida real:</span> <a href="${esc(realWorldMapUrl(it.real_life, it.real_life_lat, it.real_life_lng))}" target="_blank" rel="noopener">${esc(it.real_life)}</a>${it.real_life_street_view_pano ? ` (<a href="${esc(streetViewUrl(it.real_life_street_view_pano))}" target="_blank" rel="noopener">Street View</a>)` : ""}</p>` : ""}
        ${it.service ? `<p><span class="muted">Serviço:</span> ${esc(it.service)}</p>` : ""}
        <div class="pop-enter"></div>
        <div class="pop-actions">
          ${c.pinnable ? '<button type="button" class="btn found-btn"></button>' : ""}
          <button type="button" class="btn" data-copy>Copiar link</button>
          ${c.pinnable ? '<button type="button" class="btn" data-next>Próximo por perto</button>' : ""}
        </div>
        <div class="pop-links">
          <a class="pop-report" href="${esc(screenshotUrl(it))}" target="_blank" rel="noopener">${it.screenshot ? "Trocar imagem" : "Enviar imagem"}</a>
          ${c.group === "Places" ? `<a class="pop-report" href="${esc(realWorldUrl(it))}" target="_blank" rel="noopener">${it.real_life ? "Lugar real errado?" : "Sugerir lugar real"}</a>` : ""}
          <a class="pop-report" href="${esc(wrongLocationUrl(it))}" target="_blank" rel="noopener">Relatar um problema</a>
        </div>
      </div>`;
    // Can you go in? The rule of thumb or the player's own answer, which one tap changes.
    const enterEl = el.querySelector<HTMLDivElement>(".pop-enter")!;
    const paintEnter = () => {
      if (!isPlace(it) && !isEnterable(it)) return enterEl.remove();
      const { enterable, source } = enterInfo(it);
      enterEl.className = `pop-enter ${enterable ? "yes" : "no"}`;
      enterEl.innerHTML = `
        <span class="pop-enter-what">${enterable ? "🚪 Dá para entrar" : "Sem interior conhecido"}</span>
        <span class="muted">${source === "mine" ? "marcado por você" : enterable ? "pelo tipo de lugar" : ""}</span>
        <button type="button" class="link-btn">${enterable ? "Não dá? Corrigir" : "Dá para entrar? Marcar"}</button>`;
      enterEl.querySelector("button")!.onclick = () => {
        markEnterable(it, !enterable);
        sprites.delete(`name:${it.id}`);
        if (map.hasImage(`name|${it.id}`)) map.removeImage(`name|${it.id}`);
        void map.getSource<GeoJSONSource>("names")!.setData(nameData());
        renderPins();
        paintEnter();
      };
    };
    paintEnter();
    const fb = el.querySelector<HTMLButtonElement>(".found-btn");
    if (fb) {
      const paint = (on: boolean) => {
        fb.setAttribute("aria-pressed", String(on));
        fb.textContent = on ? "Encontrado" : "Marcar como encontrado";
      };
      paint(o.isFound(it.id));
      fb.onclick = () => paint(o.toggleFound(it.id));
    }
    // For collecting on the go: the closest one of the same category not yet found, within the filters.
    const next = el.querySelector<HTMLButtonElement>("[data-next]");
    if (next)
      next.onclick = () => {
        const d = (x: Item) => (x.x - it.x) ** 2 + (x.y - it.y) ** 2;
        const target = items
          .filter((x) => x.kind === it.kind && x.id !== it.id && !o.isFound(x.id) && inDistrict(x, filters))
          .sort((a, b) => d(a) - d(b))[0];
        if (target) controller.focus(target.id);
        else next.textContent = "Todos encontrados aqui";
      };
    const sheet = el.querySelector<HTMLButtonElement>("[data-vehicle]");
    if (sheet) sheet.onclick = () => o.openVehicle(it.vehicle!);
    el.querySelector<HTMLButtonElement>("[data-copy]")!.onclick = (e) =>
      copy(`${BASE}?id=${encodeURIComponent(it.id)}`, e.currentTarget as HTMLElement);
    return el;
  }

  // --- Pointer -------------------------------------------------------------------------------
  // What's under the pointer, topmost first. A few px of slack so the dashed district lines can be hit.
  const hit = (p: { x: number; y: number }): MapGeoJSONFeature | undefined =>
    map.queryRenderedFeatures(
      [
        [p.x - 3, p.y - 3],
        [p.x + 3, p.y + 3],
      ],
      { layers: ["pins", "clusters", ...(filters.labels ? ["district-line", "district-fill"] : [])] },
    )[0];
  let hoverDistrict: string | undefined;
  const setHoverDistrict = (name?: string) => {
    if (name === hoverDistrict) return;
    if (hoverDistrict) map.setFeatureState({ source: "districts", id: hoverDistrict }, { hover: false });
    hoverDistrict = name;
    if (name) map.setFeatureState({ source: "districts", id: name }, { hover: true });
  };
  const clusterTip = (p: Record<string, unknown>) =>
    `${Number(p.point_count)} locations<br>${clusterKinds(p)
      .slice(0, 3)
      .map(([k, n]) => `${n} ${esc(catBy[k].name.toLowerCase())}`)
      .join("<br>")}`;

  // Game coordinates under the cursor, with a hint that right-click reports a missing location.
  const coords = document.createElement("div");
  coords.className = "coords";
  coords.setAttribute("aria-hidden", "true");
  control(coords, "bottom-left");
  const fmt = (n: number) => n.toLocaleString("en");

  map.on("mousemove", (e) => {
    const { x, y } = lngLatToUnits(e.lngLat);
    const { gx, gy } = toGame(x, y);
    coords.textContent = `X ${fmt(gx)}   Y ${fmt(gy)}   Clique com o botão direito para relatar um local faltando`;
    const f = hit(e.point),
      layer = f?.layer.id;
    map.getCanvas().style.cursor = f ? "pointer" : "";
    setHoverDistrict(layer?.startsWith("district") ? String(f!.properties.name) : undefined);
    if (layer === "pins") {
      const it = byId.get(String(f!.properties.id))!;
      tip.setOffset(16).setLngLat(at.get(it.id)!).setHTML(esc(it.label)).addTo(map);
    } else if (layer === "clusters") {
      tip
        .setOffset(18)
        .setLngLat((f!.geometry as GeoJSON.Point).coordinates as XY)
        .setHTML(clusterTip(f!.properties))
        .addTo(map);
    } else tip.remove();
  });
  map.on("mouseout", () => {
    coords.textContent = "";
    tip.remove();
    setHoverDistrict();
  });

  const zoomToCluster = async (f: MapGeoJSONFeature) => {
    const src = map.getSource<GeoJSONSource>("pins")!;
    const leaves = await src.getClusterLeaves(Number(f.properties.cluster_id), Number(f.properties.point_count), 0);
    const b = new LngLatBounds();
    for (const l of leaves) b.extend((l.geometry as GeoJSON.Point).coordinates as XY);
    const fit = map.cameraForBounds(b, { padding: 80 });
    const zoom = Math.min(
      Math.max(fit?.zoom ?? 0, toMapZoom(Math.ceil(toLeafletZoom(map.getZoom())) + 1)),
      toMapZoom(4),
    );
    if (REDUCED_MOTION) map.jumpTo({ center: b.getCenter(), zoom });
    else map.flyTo({ center: b.getCenter(), zoom, duration: 600 });
  };

  map.on("click", (e) => {
    if ((e.originalEvent.target as Element).closest(".maplibregl-marker")) return; // district names handle themselves
    const f = hit(e.point);
    if (!f) return;
    if (f.layer.id === "pins") openItem(byId.get(String(f.properties.id))!);
    else if (f.layer.id === "clusters") void zoomToCluster(f);
    else o.onDistrict(String(f.properties.name));
  });

  // Right-click anywhere: offer to report what's missing there. Android turns a long press into a
  // contextmenu itself; iOS Safari doesn't, so a long press is timed by hand there.
  const reportMissing = (where: LngLat) => {
    const { x, y } = lngLatToUnits(where);
    const district = districtAt(x, y, districts);
    const { gx, gy } = toGame(x, y);
    const el = document.createElement("div");
    el.className = "pop";
    el.innerHTML = `
      <div class="pop-body">
        <div class="pop-kind">${district ? esc(district) : "Leonida"}</div>
        <h3>Falta algo aqui?</h3>
        <p class="muted">X ${fmt(gx)}, Y ${fmt(gy)}</p>
        <div class="pop-actions">
          <a class="btn primary" href="${esc(missingLocationUrl(x, y, district))}" target="_blank" rel="noopener">Relatar local faltando</a>
        </div>
      </div>`;
    openPopup([where.lng, where.lat], el, { minWidth: 240, offset: 0, ring: false });
  };
  map.on("contextmenu", (e) => {
    e.preventDefault();
    reportMissing(e.lngLat);
  });
  if (IOS) {
    let timer: ReturnType<typeof setTimeout> | undefined, start: { x: number; y: number } | undefined;
    const cancel = () => clearTimeout(timer);
    map.on("touchstart", (e) => {
      cancel();
      if (e.originalEvent.touches.length !== 1) return;
      start = e.point;
      const where = e.lngLat;
      timer = setTimeout(() => reportMissing(where), 500);
    });
    map.on("touchmove", (e) => {
      if (!start || Math.hypot(e.point.x - start.x, e.point.y - start.y) > 10) cancel();
    });
    map.on("touchend", cancel);
    map.on("touchcancel", cancel);
  }

  // --- Districts -----------------------------------------------------------------------------
  // Approximate outlines (scripts/build-districts.ts) are GPU layers; names stay HTML so they keep
  // a title, keyboard focus and their CSS. Click either to show only that district.
  const labels = districts.map((d) => {
    const el = document.createElement("div");
    el.className = "place-label";
    el.title = `Mostrar só ${d.name}`;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.innerHTML = `<span>${esc(d.name)}</span>`;
    el.onclick = () => o.onDistrict(d.name);
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        o.onDistrict(d.name);
      }
    };
    return new Marker({ element: el, anchor: "top-left" }).setLngLat(lngLat(d.x, d.y));
  });

  const renderPins = () => void map.getSource<GeoJSONSource>("pins")!.setData(pinData());
  function renderLabels() {
    const show = filters.labels ? "visible" : "none";
    map.setLayoutProperty("district-fill", "visibility", show);
    map.setLayoutProperty("district-line", "visibility", show);
    for (const l of labels) {
      if (filters.labels) l.addTo(map);
      else l.remove();
    }
  }

  // --- Other controls ------------------------------------------------------------------------
  if (o.embed) {
    const full = new URLSearchParams(location.search);
    full.delete("embed");
    const a = document.createElement("a");
    a.className = "ctl";
    a.href = `${BASE}?${full}`;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Abrir mapa completo";
    control(a, "top-right");
  }
  if (document.fullscreenEnabled) {
    // mostly for embeds
    const fs = document.createElement("button");
    fs.className = "ctl ctl-icon";
    fs.type = "button";
    fs.title = "Tela cheia";
    fs.setAttribute("aria-label", "Tela cheia");
    fs.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
    fs.onclick = () =>
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    control(fs, "bottom-right");
  }

  // District names crowd each other when fully zoomed out: hidden there, smaller mid-way.
  const onZoom = () => {
    const z = toLeafletZoom(map.getZoom());
    o.el.classList.toggle("zoom-far", z < 1);
    o.el.classList.toggle("zoom-mid", z >= 1 && z < CLUSTER_BELOW);
  };
  map.on("zoom", onZoom);
  map.on("moveend", () => o.onMove());
  map.once("idle", () => (o.el.dataset.tiles = "")); // lets tests wait for the first tiles
  onZoom();
  renderPins();
  renderLabels();
  void map.getSource<GeoJSONSource>("names")!.setData(nameData());

  const fitPadding = (extra = 0) => ({
    left: o.panelWidth() + extra,
    top: extra,
    right: extra,
    bottom: extra,
  });
  const controller = {
    kindIcon,
    itemIcon,
    setFilters(f: Filters) {
      const was = filters;
      filters = f;
      if (f.style !== was.style || f.enter !== was.enter) applyBasemap(map, f.style, f.enter);
      if ((f.style === "night") !== (was.style === "night")) streets.restyle();
      if (f.labels !== was.labels) renderLabels();
      // Drawing thousands of pins again is the slow part: only when what they show has changed.
      if (
        f.kinds !== was.kinds ||
        f.hideFound !== was.hideFound ||
        f.enter !== was.enter ||
        f.district !== was.district
      )
        renderPins();
    },
    /** Call after the found set changes: repaints pins and re-applies "hide found". */
    foundChanged() {
      renderPins();
    },
    /** Zooms to a location and opens its popup, showing its category if it was hidden. */
    focus(id: string) {
      const it = byId.get(id);
      if (!it) return;
      const was = filters;
      if (!filters.kinds.has(it.kind)) filters = { ...filters, kinds: new Set([...filters.kinds, it.kind]) };
      if (!inDistrict(it, filters)) filters = { ...filters, district: undefined };
      if (filters !== was) renderPins();
      map.jumpTo({ center: at.get(id)!, zoom: Math.max(map.getZoom(), toMapZoom(4)) });
      // Keyboard and screen-reader users land inside the popup, on its first action.
      openItem(it).getElement()?.querySelector<HTMLElement>(".pop-actions button, .pop-actions a")?.focus();
    },
    /**
     * The locations on screen under the given filters, nearest the centre first: the list view's
     * text alternative to the canvas pins.
     */
    inView(f: Filters, limit: number) {
      const b = map.getBounds(),
        nw = lngLatToUnits(b.getNorthWest()),
        se = lngLatToUnits(b.getSouthEast()),
        c = lngLatToUnits(map.getCenter());
      const shown = items.filter(
        (it) =>
          f.kinds.has(it.kind) &&
          inDistrict(it, f) &&
          !(f.hideFound && o.isFound(it.id)) &&
          it.x >= nw.x &&
          it.x <= se.x &&
          it.y >= nw.y &&
          it.y <= se.y,
      );
      const dist = (it: Item) => (it.x - c.x) ** 2 + (it.y - c.y) ** 2;
      shown.sort((p, q) => dist(p) - dist(q));
      return { total: shown.length, items: shown.slice(0, limit) };
    },
    /** Flies to a district. */
    showDistrict(name: string) {
      const b = districtBounds.get(name);
      if (b) map.fitBounds(b, { padding: fitPadding(40), duration: REDUCED_MOTION ? 0 : 800 });
    },
    /** Fits the view to every location of one category, after search narrows the map to it. */
    showKind(kind: string) {
      const its = items.filter((it) => it.kind === kind);
      if (its.length)
        map.fitBounds(
          boundsOf(
            its.map((it) => [it.x, it.y]),
            0.1,
          ),
          { padding: fitPadding(), duration: REDUCED_MOTION ? 0 : 500 },
        );
    },
    view(): View {
      const c = lngLatToUnits(map.getCenter());
      return { zoom: Math.round(toLeafletZoom(map.getZoom()) * 100) / 100, x: c.x, y: c.y };
    },
    invalidate: () => map.resize(),
  };
  return controller;
}
