import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import solid from "@solidjs/vite-plugin";
import { buildAppData, buildIcons, folderVersion } from "./scripts/app-bundle";

// CI sets GITHUB_REPOSITORY; locally we fall back to the expected name. Credits link to the repo;
// link previews need the absolute Pages address, so index.html gets it as %SITE_URL%.
const [OWNER, REPO] = (process.env.GITHUB_REPOSITORY ?? "fbritoferreira/gta6").split("/");
const REPO_URL = `https://github.com/${OWNER}/${REPO}`;
const SITE_URL = `https://${OWNER.toLowerCase()}.github.io/${REPO}`;

const siteUrl = (): Plugin => ({
  name: "site-url",
  transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", SITE_URL),
});

/** Names in public/<dir>, with `ext` stripped; without `ext`, every entry as is. */
const list = (dir: string, ext = "") =>
  readdirSync(`public/${dir}`)
    .filter((f) => !f.startsWith(".") && f.endsWith(ext))
    .map((f) => (ext ? f.slice(0, -ext.length) : f))
    .sort();

// Everything in public/ is served as-is. assets.json is the index to it: one URL that lists
// every hosted file, so other sites and tools can find the data without reading this repo.
const assetIndex = (): Plugin => ({
  name: "asset-index",
  apply: "build",
  generateBundle() {
    const index = {
      name: "Open GTA 6 Map",
      source: REPO_URL,
      license: `CC BY 4.0, credit "Open GTA 6 Map" with a link to ${REPO_URL}. Lucide icons in icons/*.svg are ISC.`,
      note: "Paths are relative to this file. Map units: x = (gx + 16384) / 32, y = (16384 - gy) / 32.",
      data: Object.fromEntries(list("data", ".json").map((n) => [n, `data/${n}.json`])),
      tiles: {
        styles: list("tiles"),
        url: "tiles/{style}/{z}/{z},{y},{x}.webp",
        tileSize: 256,
        minZoom: 0,
        maxZoom: 5,
        crs: "Leaflet CRS.Simple, 1024 units square at zoom 0, latitude = -y",
      },
      pins: {
        url: "icons/pins/{type}.webp",
        types: JSON.parse(readFileSync("public/icons/pins/index.json", "utf8")) as string[],
      },
      icons: { url: "icons/{kind}.svg", kinds: list("icons", ".svg") },
      screenshots: list("screenshots").map((f) => `screenshots/${f}`),
    };
    this.emitFile({ type: "asset", fileName: "assets.json", source: JSON.stringify(index, null, 2) + "\n" });
  },
});

/** One of the start-up files (scripts/app-bundle.ts): served under its hashed name in dev, emitted by the build. */
const startFile = (name: string, source: string) => {
  return { source, url: `assets/${name}-${createHash("sha256").update(source).digest("hex").slice(0, 8)}.json` };
};

/**
 * The start-up files, and the service worker told about them: dist/sw.js gets the list of files that
 * make up this build, which it saves on the first visit so later ones open without the network.
 */
const startUp = (files: { source: string; url: string }[]): Plugin => ({
  name: "start-up",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const file = files.find((f) => req.url === `/${f.url}`);
      if (!file) return next();
      res.setHeader("content-type", "application/json");
      res.end(file.source);
    });
  },
  // The data is fetched alongside the script, not after it.
  transformIndexHtml: () => [
    {
      tag: "link",
      attrs: { rel: "preload", as: "fetch", crossorigin: "", href: `./${files[0].url}` },
      injectTo: "head",
    },
  ],
  generateBundle() {
    for (const f of files) this.emitFile({ type: "asset", fileName: f.url, source: f.source });
  },
  writeBundle({ dir }, bundle) {
    const shell = ["./", ...Object.keys(bundle).filter((f) => f.startsWith("assets/"))];
    const sw = readFileSync("public/sw.js", "utf8").replace("/* build files */", () =>
      JSON.stringify(shell).slice(1, -1),
    );
    writeFileSync(`${dir}/sw.js`, sw);
  },
});

const { core, details: texts } = buildAppData();
const data = startFile("data", core);
const details = startFile("details", texts);
const icons = startFile("icons", buildIcons());

// base './' keeps every URL relative, so one build works at the Pages root and under pr-preview/pr-<n>/.
export default defineConfig({
  base: "./",
  define: {
    __REPO_URL__: JSON.stringify(REPO_URL),
    __DATA_URL__: JSON.stringify(data.url),
    __DETAILS_URL__: JSON.stringify(details.url),
    __ICONS_URL__: JSON.stringify(icons.url),
    __TILES_VERSION__: JSON.stringify(folderVersion("public/tiles", "public/tiles-low")),
    __VEHICLES_VERSION__: JSON.stringify(folderVersion("public/vehicles")),
    __BASEMAP_VERSION__: JSON.stringify(folderVersion("public/basemap")),
  },
  plugins: [solid(), assetIndex(), siteUrl(), startUp([data, details, icons])],
  build: { target: "es2022" },
  test: { include: ["src/**/*.test.ts", "scripts/**/*.test.ts"] },
});
