// Tide Graph PWA service worker
// Bump VERSION when index.html / icons change, so users get the new shell.
const VERSION = "tide-graph-v18";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Weather / marine APIs: always network, never cache (fresh data matters).
  if (url.hostname.endsWith("open-meteo.com") || url.hostname === "abacus.jasoncameron.dev" || url.hostname === "cyberjapandata.gsi.go.jp" || url.hostname === "tilecache.rainviewer.com" || url.hostname === "api.rainviewer.com" || url.hostname === "server.arcgisonline.com") return;
  // App shell & static files: cache-first, update in background.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res && (res.status === 200 || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
