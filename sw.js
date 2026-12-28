// Opens the app from the phone instead of the network, and keeps it usable with no signal.
//   - The page itself: the network, but only for as long as SLOW; then the saved copy.
//   - Files of this build (SHELL, filled in by vite.config.ts) and map tiles (?v=): their address changes
//     when they do, so a saved copy is final. SHELL is saved on the first visit, tiles as you see them.
//   - Anything else (screenshots, art): the saved copy at once, refreshed in the background for next time.
// A tile you never zoomed to stays blank offline.
// ponytail: tiles viewed are kept until the drawing changes; add a size limit if that ever matters.

const SHELL = ["./","assets/index-BdANZs-t.js","assets/GuideBits-D1O9tg3Z.js","assets/GuidePage-DgDlFx3D.js","assets/PlatinumPanel-CU6iWQqC.js","assets/VehiclesPage-CqZTVivX.js","assets/build-DlPlCdpL.js","assets/coords-CM_woTlF.js","assets/map-RVmx5a21.js","assets/progress-CJsOeGPB.js","assets/repo-DNvmBTxm.js","assets/search-D9NqAmxR.js","assets/state-B28egxr8.js","assets/trophies-D7y23BCq.js","assets/VehiclesPage-CArjFx6L.css","assets/archivo-latin-DXrUVZxZ.woff2","assets/index-Bpxn03ws.css","assets/maplibre-gl-worker-BZdkatZW.mjs","assets/monoton-latin-DPi0BM-w.woff2","assets/data-b7e4ed85.json","assets/details-a90b3115.json","assets/icons-d0db9e4d.json"];
const CACHE = `map2:${self.registration.scope}`; // PR previews live under the same origin; keep them apart
const SLOW = 1500;
const FRESH_FIRST = /\/data\/[^/]+\.json$/;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      const saved = new Set((await c.keys()).map((r) => r.url));
      // "./" is always fetched anew; the hashed files only when this phone doesn't have them yet.
      // Past the browser's own cache: a page from before this build would ask for files that are gone.
      await c.addAll([
        new Request("./", { cache: "reload" }),
        ...SHELL.filter((f) => f !== "./" && !saved.has(new URL(f, self.registration.scope).href)),
      ]);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      await caches.delete(`map:${self.registration.scope}`); // the first version of this worker
      const c = await caches.open(CACHE);
      const current = new Set(SHELL.map((f) => new URL(f, self.registration.scope).href));
      for (const r of await c.keys()) if (r.url.includes("/assets/") && !current.has(r.url)) await c.delete(r);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith("/sw.js")) return;
  if (e.request.mode === "navigate") {
    // Only the app itself; the static pages (l/, c/, d/...) go straight to the network.
    if (url.pathname === new URL(self.registration.scope).pathname) e.respondWith(page(e));
  } else if (url.pathname.includes("/assets/") || url.searchParams.has("v")) e.respondWith(cacheFirst(e.request));
  else if (FRESH_FIRST.test(url.pathname)) e.respondWith(networkFirst(e.request));
  else e.respondWith(staleWhileRevalidate(e));
});

/** Any ?view=, ?id= or ?district= link is the same page, so there is one saved copy, under "./". */
async function page(e) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match("./");
  const fresh = fetch(e.request.url, { cache: "no-cache" }).then(async (res) => {
    if (res.ok) await cache.put("./", res.clone());
    return res;
  });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  const late = new Promise((resolve) => setTimeout(resolve, SLOW, saved));
  return Promise.race([fresh.catch(() => saved), late]);
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await cache.put(req, res.clone());
  return res;
}

function staleWhileRevalidate(e) {
  const refresh = caches.open(CACHE).then(async (cache) => {
    const res = await fetch(e.request);
    if (res.ok) await cache.put(e.request, res.clone());
    return res;
  });
  e.waitUntil(refresh.catch(() => {})); // offline: keep the cached copy
  return caches.match(e.request, { cacheName: CACHE }).then((hit) => hit ?? refresh);
}
