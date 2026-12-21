// lektor EDU service worker: shell cache for offline navigation, nothing else.
// API responses are never cached, so results and conversations can never be stale.
const CACHE = 'lektor-shell-v1';
const SHELL = ['/', '/app', '/manifest.webmanifest', '/img/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

// Vite serves assets with `Vary: Origin`, and module scripts send an Origin header,
// so a plain cache match misses. Same-origin static assets are safe to match without Vary.
const MATCH = { ignoreVary: true };

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE && key !== 'lektor-debug').map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(request, MATCH)
          .then(hit => hit || caches.match('/app', MATCH))
          .then(hit => hit || caches.match('/', MATCH)),
      ),
    );
    return;
  }

  event.respondWith(
    caches.match(request, MATCH).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});

