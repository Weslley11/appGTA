import type { Map as MapLibre } from "maplibre-gl";
import { toMapZoom } from "./coords";

/**
 * Street names along the streets, from data/streetnames.json (built by scripts/build-streetnames.ts
 * from bus stop names). The map has no font glyphs, so each name is drawn as a picture the first time
 * it comes on screen, and MapLibre lays it along its line.
 */
const FROM = 4.4; // Leaflet zoom where street names fade in: close enough to read single streets

function streetSprite(name: string, dpr: number, dark: boolean): ImageData {
  const font = `italic 600 ${10 * dpr}px Archivo, system-ui, sans-serif`;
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

/** The street names of `map`, drawn at `dpr`; `dark` picks light letters for the night style. */
export function streetNames(map: MapLibre, dpr: number, dark: () => boolean) {
  const drawn = new Set<string>();
  const sprite = (id: string) => streetSprite(id.slice("street|".length), dpr, dark());
  return {
    /** Adds the layer under `before`. */
    add(before: string) {
      map.addSource("streetnames", { type: "geojson", data: new URL("data/streetnames.json", location.href).href });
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
          paint: {
            "icon-opacity": ["interpolate", ["linear"], ["zoom"], toMapZoom(FROM), 0, toMapZoom(FROM + 0.3), 1],
          },
        },
        map.getLayer(before) ? before : undefined,
      );
    },
    /** Makes the picture a tile asks for: "street|<name>". */
    draw(id: string) {
      drawn.add(id);
      map.addImage(id, sprite(id), { pixelRatio: dpr });
    },
    /** Redraws the letters after a style change between dark and light. */
    restyle() {
      for (const id of drawn) map.updateImage(id, sprite(id));
      map.triggerRepaint();
    },
  };
}
