/* RaastaAI service worker.
 * - App shell: network-first for pages, falling back to the cached index.html (SPA).
 * - Static build assets & icons: stale-while-revalidate.
 * - OpenStreetMap tiles: cache-first (capped) so visited map areas work offline.
 * - GET /api/hazards/map: network-first with cache fallback.
 * - Other API calls (auth, admin, reports) are NEVER cached (privacy).
 * - Background Sync: when the browser fires the 'raastaai-sync' event we ask open
 *   tabs to run the upload queue. Browsers without Background Sync use the
 *   page's retry-on-reconnect fallback instead (see src/offline/queue.js).
 */
const VERSION = "v1";
const SHELL = `raastaai-shell-${VERSION}`;
const ASSETS = `raastaai-assets-${VERSION}`;
const TILES = `raastaai-tiles-${VERSION}`;
const DATA = `raastaai-data-${VERSION}`;
const KEEP = [SHELL, ASSETS, TILES, DATA];
const MAX_TILES = 300;

// Cache the app shell AND the hashed build assets referenced by index.html, so the
// app opens offline after the very first visit (not only after a second load).
async function precacheShell() {
  const shell = await caches.open(SHELL);
  const res = await fetch("/index.html", { cache: "reload" });
  const html = await res.clone().text();
  await shell.put("/index.html", res.clone());
  await shell.put("/", res);
  const urls = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  const assets = await caches.open(ASSETS);
  await Promise.all(urls.map((u) => assets.add(u).catch(() => {})));
  await shell.addAll(["/manifest.json", "/favicon.svg", "/icons/icon-192.png"]).catch(() => {});
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // OSM tiles
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    event.respondWith(
      caches.open(TILES).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok || res.type === "opaque") {
            cache.put(req, res.clone());
            trim(TILES, MAX_TILES);
          }
          return res;
        } catch {
          return new Response("", { status: 504 });
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Map data: network-first
  if (url.pathname === "/api/hazards/map") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(DATA).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || new Response("[]", { status: 503, headers: { "Content-Type": "application/json" } })))
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return; // never cache other API traffic

  // Page navigations: network-first, fallback to cached shell
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put("/index.html", copy));
          return res;
        })
        .catch(async () => (await caches.match("/index.html")) || (await caches.match("/")) || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } }))
    );
    return;
  }

  // Static assets: stale-while-revalidate
  event.respondWith(
    caches.open(ASSETS).then(async (cache) => {
      const hit = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        // Never resolve respondWith() with undefined: it must be a real Response.
        .catch(() => hit || new Response("", { status: 504 }));
      return hit || network;
    })
  );
});

self.addEventListener("sync", (event) => {
  if (event.tag === "raastaai-sync") {
    event.waitUntil(
      self.clients.matchAll({ includeUncontrolled: true }).then((clients) => {
        clients.forEach((c) => c.postMessage({ type: "SYNC_REPORTS" }));
      })
    );
  }
});
