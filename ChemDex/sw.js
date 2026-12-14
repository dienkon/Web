// ChemDex Lightweight Offline Service Worker (Survey 2026-11-21)
// Strategy: Network-first for HTML & API; Stale-While-Revalidate for static core assets.
const CACHE_NAME = 'chemdex-core-v2';
const CORE_PRECACHE = [
  '/',
  '/manifest.webmanifest',
  '/platform/sidebar.css',
  '/platform/sidebar.js',
  '/platform/styles.css',
  '/shared/elements.json',
  '/shared/element-mnemonics.json',
  '/assets/icon/logo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('chemdex-core-') && k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // HTML navigations: network-first, fallback to cache for offline support
  if (req.mode === 'navigate' || req.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/'))),
    );
    return;
  }

  // Static JSON / JS / CSS / Fonts / SVG / PNG: stale-while-revalidate
  if (/\.(?:json|js|mjs|css|woff2|svg|png|webp|ico)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => null);
        return cached || (await networkPromise) || Response.error();
      }),
    );
  }
});
