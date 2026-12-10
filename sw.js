// Offline: app shell cache-first, data stale-while-revalidate (new batches show up on next open).
const V = "shubuhat-202612101518";
const SHELL = ["./", "index.html", "styles.css", "app.js", "manifest.webmanifest", "img/sheikh.jpg", "img/icon-192.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return url.pathname.includes("/data/") || url.pathname.endsWith("app.js") ? (hit ? (net, hit) : net) : (hit || net);
  }));
});
