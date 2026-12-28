// The vector base map (basemap/<z>/<x>/<y>.pbf, from scripts/build-basemap.ts): water, land, parks, built-up
// ground, buildings, railways and roads drawn by the GPU, so streets and buildings stay sharp at every
// zoom. "Oficial" shows Rockstar's poster as raster tiles instead and keeps only the building outlines
// for "where can I go in". Zooms here are MapLibre's: map zoom = Leaflet zoom + 4 (coords.ts).
import type { ExpressionSpecification, LayerSpecification, Map as GLMap } from "maplibre-gl";
import type { Style } from "./url";

type Palette = {
  water: string;
  shallow: string;
  land: string;
  sand: string;
  urban: string;
  paved: string;
  park: string;
  building: string;
  buildingIn: string;
  buildingLine: string;
  shadow: string;
  rail: string;
  casing: string;
  minor: string;
  street: string;
  main: string;
  highway: string;
};
const NIGHT: Palette = {
  water: "#06101f",
  shallow: "#0b1d34",
  land: "#26344f",
  sand: "#4a4538",
  urban: "#2c3a57",
  paved: "#28354f",
  park: "#173b37",
  building: "#33466a",
  buildingIn: "#3f6aa8",
  buildingLine: "#5a7cb8",
  shadow: "#0c1424",
  rail: "#8b5566",
  casing: "#0e1626",
  minor: "#34445f",
  street: "#4b5d7e",
  main: "#8496b8",
  highway: "#e9b949",
};
const DAY: Palette = {
  water: "#7cc8e0",
  shallow: "#a6dcea",
  land: "#ece9dc",
  sand: "#f2e2b8",
  urban: "#dfdce4",
  paved: "#d4d1da",
  park: "#b9dba8",
  building: "#c3cfe0",
  buildingIn: "#6f93c6",
  buildingLine: "#8fa5c6",
  shadow: "#b7b2c0",
  rail: "#a66a7a",
  casing: "#b8b2c4",
  minor: "#ffffff",
  street: "#ffffff",
  main: "#fff4d6",
  highway: "#f6c453",
};
/** The poster's own colours: the vector map takes over from its tiles at close zoom, where they blur. */
const POSTER: Palette = {
  water: "#09b0cb",
  shallow: "#48bfd4",
  land: "#559985",
  sand: "#c7ba96",
  urban: "#9da9af",
  paved: "#a8b2b8",
  park: "#71956e",
  building: "#b3c9e4",
  buildingIn: "#7d9fd3",
  buildingLine: "#56719a",
  shadow: "#7e8a92",
  rail: "#6e4c4e",
  casing: "#9aa3ad",
  minor: "#d1d2da",
  street: "#d9dae1",
  main: "#eceef2",
  highway: "#fafaf8",
};
const PALETTES: Record<Style, Palette> = { oficial: POSTER, night: NIGHT, day: DAY };
/** Map zooms over which the poster fades out and the sharp vector map shows through. */
export const POSTER_FADE: [number, number] = [8.0, 8.5];
/** Under "Oficial", the aerial picture starts here, just before the poster fades into it. */
export const AERIAL_FROM = POSTER_FADE[0] - 0.5;
/** The aerial tiles: the "aereo" branch of the app's repo, tiles at aereo/<level>/<level>,<y>,<x>.webp. */
// Pinned to a commit of that branch: those files never change, so phones keep them.
export const AERIAL_URL =
  "https://raw.githubusercontent.com/Weslley11/appGTA/059387b5bc2907f6c31f61a65b08be40724df11a/";
export const ENTER_GREEN = "#2ee88a";

/**
 * A width that is `units` map units wide (so roads grow with the map, like real streets), but never
 * thinner than `min` px. At map zoom z one unit is 2^(z-4) px.
 */
const width = (units: number, min: number): ExpressionSpecification => {
  const z0 = Math.min(10.5, Math.max(3, Math.log2(min / units) + 4));
  return ["interpolate", ["exponential", 2], ["zoom"], z0, min, 11, units * 128];
};
const ROADS: { kind: string; units: number; min: number; from: number }[] = [
  { kind: "minor", units: 0.12, min: 0.5, from: 5 },
  { kind: "street", units: 0.19, min: 0.7, from: 4.5 },
  { kind: "main", units: 0.28, min: 1, from: 3 },
  { kind: "highway", units: 0.42, min: 1.6, from: 3 },
];

/**
 * Every vector layer, painted for `style`. Under the poster they start just before it fades out, so
 * a phone neither downloads nor draws a map nobody can see.
 */
export function basemapLayers(style: Style): LayerSpecification[] {
  // Under "Oficial" the aerial picture covers the land, so only the sea colour is drawn: no tiles fetched.
  const from = style === "oficial" ? 24 : 0;
  return paintedLayers(style).map((l) =>
    l.type === "background" ? l : { ...l, minzoom: Math.max(l.minzoom ?? 0, from) },
  );
}
function paintedLayers(style: Style): LayerSpecification[] {
  const p = PALETTES[style];
  const src = "basemap";
  const fill = (id: string, name: string, color: string, extra: Partial<LayerSpecification> = {}) =>
    ({
      id,
      type: "fill",
      source: src,
      "source-layer": name,
      paint: { "fill-color": color },
      ...extra,
    }) as LayerSpecification;
  return [
    { id: "v-water", type: "background", paint: { "background-color": p.water } },
    fill("v-shallow", "shallow", p.shallow),
    fill("v-land", "land", p.land, { paint: { "fill-color": p.land, "fill-antialias": true } }),
    fill("v-sand", "sand", p.sand),
    fill("v-urban", "urban", p.urban),
    fill("v-paved", "paved", p.paved),
    fill("v-park", "park", p.park),
    {
      id: "v-street-area",
      type: "fill",
      source: src,
      minzoom: 5.5,
      "source-layer": "street-area",
      // Traced areas stay under the road lines, faint: they add the poster's alleys and car parks.
      paint: { "fill-color": p.street, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5.5, 0, 6.5, 0.55] },
    },
    {
      id: "v-highway-area",
      type: "fill",
      source: src,
      minzoom: 5.5,
      "source-layer": "highway-area",
      paint: { "fill-color": p.highway, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5.5, 0, 6.5, 1] },
    },
    {
      id: "v-building-shadow",
      type: "fill",
      source: "basemap",
      minzoom: 6.5,
      "source-layer": "building",
      paint: {
        "fill-color": p.shadow,
        "fill-translate": ["interpolate", ["linear"], ["zoom"], 6.5, ["literal", [0, 0]], 11, ["literal", [3, 4]]],
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 6.5, 0, 7.5, 0.7],
      },
    },
    {
      id: "v-building",
      type: "fill",
      source: "basemap",
      minzoom: 4,
      "source-layer": "building",
      paint: {
        "fill-color": ["case", ["==", ["get", "enterable"], "1"], p.buildingIn, p.building],
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0, 5, 1],
      },
    },
    {
      id: "v-building-line",
      type: "line",
      source: "basemap",
      minzoom: 6.5,
      "source-layer": "building",
      paint: {
        "line-color": p.buildingLine,
        "line-width": ["interpolate", ["linear"], ["zoom"], 7.5, 0.6, 10, 1.4],
        "line-opacity": 0.9,
      },
    },
    {
      id: "v-rail",
      type: "line",
      source: src,
      minzoom: 4,
      "source-layer": "rail",
      paint: { "line-color": p.rail, "line-width": width(0.1, 1), "line-dasharray": [3, 2] },
    },
    ...ROADS.map((r): LayerSpecification => ({
      id: `v-case-${r.kind}`,
      type: "line",
      source: src,
      minzoom: r.from,
      "source-layer": "road",
      filter: ["==", ["get", "kind"], r.kind],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": p.casing,
        "line-width": width(r.units * 1.45, r.min + 1),
        "line-opacity": 0.9,
      },
    })),
    ...ROADS.map((r): LayerSpecification => ({
      id: `v-road-${r.kind}`,
      type: "line",
      source: src,
      minzoom: r.from,
      "source-layer": "road",
      filter: ["==", ["get", "kind"], r.kind],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": p[r.kind as "minor"],
        "line-width": width(r.units, r.min),
        "line-opacity": 1,
      },
    })),
  ];
}

/** Buildings you can go into, outlined in green (all styles; shown with the "Onde dá para entrar" chip). */
export const enterLayers = (): LayerSpecification[] => [
  {
    id: "enter-fill",
    type: "fill",
    source: "basemap",
    minzoom: 5,
    "source-layer": "building",
    filter: ["==", ["get", "enterable"], "1"],
    layout: { visibility: "none" },
    paint: { "fill-color": ENTER_GREEN, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.55, 9, 0.35] },
  },
  {
    id: "enter-line",
    type: "line",
    source: "basemap",
    minzoom: 5,
    "source-layer": "building",
    filter: ["==", ["get", "enterable"], "1"],
    layout: { visibility: "none" },
    paint: { "line-color": ENTER_GREEN, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.8, 10, 2] },
  },
];

/** The poster's sea, round the edge of its tiles. */
const POSTER_SEA = "#03abc9";

/**
 * Switches the base map. Night and Day are the vector map alone. "Oficial" is the poster's tiles from
 * afar, and close in, where the poster blurs, the aerial picture of the game.
 */
export function applyBasemap(map: GLMap, style: Style, enter: boolean) {
  const vector = style !== "oficial";
  map.setLayoutProperty("base", "visibility", vector ? "none" : "visible");
  map.setLayoutProperty("aerial", "visibility", vector ? "none" : "visible");
  // Place names start a little later over the poster, which has its own lettering.
  map.setLayerZoomRange("names", vector ? 7.6 : 8.2, 24);
  for (const l of basemapLayers(style)) {
    map.setLayerZoomRange(l.id, l.minzoom ?? 0, l.maxzoom ?? 24);
    for (const [k, v] of Object.entries(l.paint ?? {})) map.setPaintProperty(l.id, k as "fill-color", v as string);
  }
  if (!vector) map.setPaintProperty("v-water", "background-color", POSTER_SEA);
  for (const id of ["enter-fill", "enter-line"]) map.setLayoutProperty(id, "visibility", enter ? "visible" : "none");
}
