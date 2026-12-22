// Offline: app shell cache-first; data, scripts and translations stale-while-revalidate (new batches show up on next open).
// Languages are fetched on demand (i18n/<lang>.json, data/i18n/<lang>/*), so only the reader's language is ever cached.
const V = "shubuhat-202612221403";
const SHELL = ["./", "index.html", "styles.css", "mobile.css", "app.js", "search.js", "features/evidence.js", "features/live.js", "features/share.js", "features/school.js", "features/prep.js", "features/harvest.js", "features/quote.js", "features/check.js", "features/compare.js", "features/ask.js", "manifest.webmanifest", "img/sheikh.jpg", "img/icon-192.png"];

// the data the app cannot open without: stored at install, so a second visit works offline even when the first
// visit downloaded it before this worker took control. The search's own files are part of it: without search.json
// (other phrasings, every verse's plain text) and semantic.json (related words, names in Latin letters) the search
// still answers offline but finds less (Astra round 2, item 11: 116 results offline against 143 online); evidence.json
// is the index of cited verses and passages (#/ref)
const DATA = ["data/shubuhat.json", "data/videos.json", "i18n/index.json", "data/search.json", "data/semantic.json", "data/evidence.json"];

self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll([...SHELL, ...DATA])).then(() => self.skipWaiting())));

// the page asks "is everything I need stored?": {type: "warm", urls}; missing files are fetched and stored, then the
// answer {ok, missing} goes back on the message port. The page shows "ready offline" only after ok.
self.addEventListener("message", e => {
  if (!e.data || e.data.type !== "warm" || !e.ports[0]) return;
  const urls = [...new Set([...SHELL, ...DATA, ...(e.data.urls || [])])];
  e.waitUntil(caches.open(V).then(async c => {
    const missing = [];
    for (const u of urls) {
      const req = new Request(new URL(u, self.registration.scope).href);
      if (await c.match(req)) continue;
      try { const r = await fetch(req); if (r.ok) await c.put(req, r); else if (r.status !== 404) missing.push(u); } catch { missing.push(u); }
    }
    e.ports[0].postMessage({ ok: !missing.length, missing });
  }));
});
self.addEventListener("activate", e => e.waitUntil(
  // only this app's own old caches: other apps on the same origin (hadri6.github.io/*) keep theirs
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("shubuhat-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  e.respondWith(caches.open(V).then(async c => {
    // ?lang=xx opens the same shell
    const hit = await c.match(e.request, { ignoreSearch: e.request.mode === "navigate" });
    const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return url.pathname.includes("/data/") || url.pathname.includes("/i18n/") || url.pathname.endsWith(".js") ? (hit ? (net, hit) : net) : (hit || net);
  }));
});
