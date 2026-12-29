/*
 * Service worker: makes the app installable and shows a friendly page when a
 * screen is opened with no connection.
 *
 * It deliberately caches nothing except that offline page. Pages, API responses
 * and business data always come from the network, so staff never see old figures
 * or an old version of the app. Bump CACHE when offline.html changes.
 */
const CACHE = "kf-offline-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/pwa/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("kf-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  // The offline page's own icon
  if (request.method === "GET" && new URL(request.url).pathname === "/pwa/icon-192.png") {
    event.respondWith(fetch(request).catch(() => caches.match("/pwa/icon-192.png")));
  }
});
