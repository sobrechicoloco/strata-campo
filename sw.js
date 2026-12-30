/* Guarda la app en el celular para que abra sin señal. El número de versión y la lista están en js/version.js */
importScripts('js/version.js');
const CACHE = 'strata-campo-' + VERSION;

// 'reload' evita guardar copias viejas del navegador. Si falta un archivo, no se instala y sigue la versión anterior.
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
);

self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(x => x.startsWith('strata-campo-') && x !== CACHE).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  )
);

self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(h => h || fetch(e.request)));
});
