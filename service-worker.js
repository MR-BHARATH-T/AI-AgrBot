/* Minimal, safe service worker for offline PWA support
   Append-only file at project root: /service-worker.js
   Caches main shell + static assets. Keep it simple.
*/

const CACHE_NAME = 'ai-agrobot-shell-v1';
const PRECACHE_URLS = [
  '/', 
  '/static/style.css',
  '/static/script.js',
  '/static/favicon.ico',
  '/static/icon-192.png',
  '/static/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  // fallback: try cache first, then network, then fallback to cache
  const req = event.request;
  // only handle GET requests to same-origin resources
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(resp => {
        // optionally cache new GET requests for same-origin static content
        if(req.url.startsWith(self.location.origin) && resp && resp.status === 200 && resp.type === 'basic'){
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return resp;
      }).catch(()=> caches.match('/')); // fallback to index/page shell if offline
    })
  );
});
