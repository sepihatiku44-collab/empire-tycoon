/* Offline play: fetch fresh when online, fall back to the last copy. Account and cloud requests are never touched. */
const CACHE = 'empire-v3-no-weekly-challenge';
const CORE = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), own = u.origin === location.origin, lib = u.hostname === 'cdn.jsdelivr.net';
  if (e.request.method !== 'GET' || !(own || lib)) return;
  const keep = r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))) } return r };
  e.respondWith(lib
    ? caches.match(e.request).then(hit => hit || fetch(e.request).then(keep))
    : fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || Response.error())));
});
