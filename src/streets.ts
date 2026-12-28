import type { Map as MapLibre } from "maplibre-gl";
import { toMapZoom } from "./coords";

/**
 * Street names along the streets, from data/streetnames.json (built by scripts/build-streetnames.ts
 * from bus stop names). The map has no font glyphs, so each name is drawn once as a picture and
 * MapLibre lays it along its line.
 */
const FROM = 4.4; // Leaflet zoom where street names fade in: close enough to read single streets

function streetSprite(name: string, dark: boolean): ImageData {
  const dpr = devicePixelRatio || 1,
    font = `italic 600 ${10 * dpr}px Archivo, system-ui, sans-serif`;
  const c = document.createElement("canvas"),
    x = c.getContext("2d")!;
  x.font = font;
  const w = Math.ceil(x.measureText(name).width + 6 * dpr),
    h = Math.ceil(14 * dpr);
  c.width = w;
  c.height = h;
  x.font = font;
  x.textBaseline = "middle";
  x.textAlign = "center";
  x.lineJoin = "round";
  x.lineWidth = 3 * dpr;
  x.strokeStyle = dark ? "rgba(8,14,26,.9)" : "rgba(255,255,255,.92)";
  x.strokeText(name, w / 2, h / 2);
  x.fillStyle = dark ? "#e9e4da" : "#33404f";
  x.fillText(name, w / 2, h / 2);
  return x.getImageData(0, 0, w, h);
}

/** Adds the street name layer under `before`; `dark` picks light letters for the night style. */
export async function addStreetNames(map: MapLibre, before: string, dark: () => boolean) {
  const data = (await fetch("data/streetnames.json")
    .then((r) => r.json())
    .catch(() => null)) as GeoJSON.FeatureCollection<GeoJSON.LineString, { name: string }> | null;
  if (!data || map.getSource("streetnames")) return;
  const draw = () => {
    const d = dark();
    for (const n of new Set(data.features.map((f) => f.properties.name))) {
      const id = `street|${n}`;
      const img = streetSprite(n, d);
      if (map.hasImage(id)) map.updateImage(id, img);
      else map.addImage(id, img, { pixelRatio: devicePixelRatio || 1 });
    }
  };
  draw();
  map.addSource("streetnames", { type: "geojson", data });
  map.addLayer(
    {
      id: "streetnames",
      type: "symbol",
      source: "streetnames",
      minzoom: toMapZoom(FROM),
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 260,
        "icon-image": ["concat", "street|", ["get", "name"]],
        "icon-rotation-alignment": "map",
        "icon-padding": 4,
      },
      paint: { "icon-opacity": ["interpolate", ["linear"], ["zoom"], toMapZoom(FROM), 0, toMapZoom(FROM + 0.3), 1] },
    },
    map.getLayer(before) ? before : undefined,
  );
  return {
    /** Redraws the letters after a style change between dark and light. */
    restyle() {
      draw();
      map.triggerRepaint();
    },
  };
}
