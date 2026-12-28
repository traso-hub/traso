// Najpierw internet (świeży rozkład), a gdy go brak lub jest bardzo słaby - kopia z telefonu.
const CACHE = "traso-v1";
const FILES = ["./", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin) return;
  const key = r.mode === "navigate" ? "./" : r;
  const net = fetch(r.url, {cache: "no-cache"}).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const copy = await caches.match(key, {ignoreSearch: true});
    if (!copy) return net;
    const slow = new Promise(ok => setTimeout(() => ok(copy), 3000));
    return Promise.race([net.then(res => res.ok ? res : copy, () => copy), slow]);
  })());
});
