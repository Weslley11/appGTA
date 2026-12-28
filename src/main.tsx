import "maplibre-gl/dist/maplibre-gl.css";
import "./styles.css";
import { render } from "@solidjs/web";
import { App } from "./App";
import { DATA_URL, DETAILS_URL } from "./build";
import { loadData } from "./data";

// Saves the app and the map as it is used, so it opens at once and keeps working with no signal
// (public/sw.js). After the page has loaded, so saving doesn't compete with showing it. Not in dev,
// where a cached page would hide your edits.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const register = () => void navigator.serviceWorker.register("./sw.js");
  if (document.readyState === "complete") register();
  else addEventListener("load", register, { once: true });
}

const root = document.getElementById("app")!;
try {
  const data = await loadData(DATA_URL, DETAILS_URL);
  root.textContent = ""; // the opening screen from index.html
  render(() => <App data={data} />, root);
} catch (err) {
  root.innerHTML = `<p class="load-error">Os dados do mapa não carregaram (${String(err).replace(/</g, "&lt;")}). Recarregue a página para tentar de novo.</p>`;
  throw err;
}
