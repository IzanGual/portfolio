// Pages: network first, then what was saved, then the offline page. Everything else is named by its
// content or versioned with the site, so what was saved always wins.
const VERSION = 'c3afd63eb7';
const PRIMERO = ["/","/en/","/sin-conexion.html","/en/offline.html","/a/estilos.967d3b61f9.css","/a/app.37996d8b98.js","/a/atkinson.18b2a1a39a.woff2","/img/izan.0ca79e1418.webp","/iconos/marca.svg"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRIMERO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((todas) => Promise.all(todas.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await fetch(request);
        if (res.ok) e.waitUntil(cache.put(url.pathname, res.clone()));
        return res;
      } catch {
        return (await cache.match(url.pathname))
          ?? (await cache.match(url.pathname.startsWith('/en/') ? '/en/offline.html' : '/sin-conexion.html'));
      }
    })());
    return;
  }

  if (!/^\/(a|img|iconos)\//.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const guardada = await cache.match(request);
    if (guardada) return guardada;
    const res = await fetch(request);
    if (res.ok) e.waitUntil(cache.put(request, res.clone()));
    return res;
  })());
});
