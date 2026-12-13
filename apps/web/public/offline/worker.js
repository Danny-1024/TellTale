/* global self, caches */
// Scope stays at /offline/. No runtime writes, no navigation fallback to private routes.
self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const request = e.request;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.search ||
    !url.pathname.startsWith('/offline/') ||
    url.pathname === '/offline/pack.json' ||
    request.headers.has('X-Telltale-Pack') ||
    request.headers.has('Authorization')
  )
    return;
  e.respondWith(
    (async () => {
      const saved = await caches.match('/offline/active', { cacheName: 'telltale-kit-index' });
      if (saved) {
        const { name, files } = await saved.json();
        if (name.startsWith('telltale-kit-data-') && files.some((f) => f.url === url.pathname)) {
          const hit = await caches.match(url.pathname, { cacheName: name });
          if (hit) return hit;
        }
      }
      return fetch(request);
    })(),
  );
});
