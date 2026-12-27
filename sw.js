const CACHE = 'speedread-v22';

const FILES = [
  './',
  './index.html',
  './manifest.json',
 './icon.png',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key =>
          key.startsWith('speedread-') &&
          key !== CACHE
        ).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  if (
    url.origin !== self.location.origin &&
    url.hostname !== 'cdn.jsdelivr.net'
  ) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          await cache.put(
            './index.html',
            response.clone()
          );
          return response;
        }
      } catch (e) {}

      return await cache.match('./index.html')
        || Response.error();
    }

    const cached = await cache.match(event.request);
    if (cached) return cached;

    try {
      const response = await fetch(event.request);

      if (response.ok || response.type === 'opaque') {
        await cache.put(
          event.request,
          response.clone()
        );
      }

      return response;
    } catch (e) {
      return Response.error();
    }
  })());
});
