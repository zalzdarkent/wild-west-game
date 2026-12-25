const CACHE_NAME = 'wild-west-assets-v4';
const ASSET_EXT = /\.(?:jpe?g|png|webp|gif|svg|mp3|wav|ogg)$/i;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/assets/') || !ASSET_EXT.test(url.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      // Only cache real 200 OK assets so missing optional sprites aren't locked as 404
      if (response.ok && response.status === 200) {
        cache.put(request, response.clone());
      }
      return response;
    })
  );
});

