const CACHE = "vc-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const put = (r, res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); return res; };
self.addEventListener("fetch", (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return; // Supabase calls are never cached
  if (r.mode === "navigate") { e.respondWith(fetch(r).then((res) => put(r, res)).catch(() => caches.match(r).then((m) => m || caches.match("/")))); return; }
  if (/^\/(_next\/static|icons|images)/.test(u.pathname)) e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => put(r, res))));
});
