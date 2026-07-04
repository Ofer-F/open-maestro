/*
 * Maestro service worker (BUILD_PLAN 8.3) — offline app shell.
 *
 * Goal: after the first online load, the app boots with no network. The heavy
 * model weights are already cached by Sipp in OPFS, so this worker only needs to
 * cache the app shell (HTML/JS/CSS/fonts). Strategy:
 *   - same-origin GETs → cache-first (serve instantly, fall back to network and
 *     backfill the cache on a miss).
 *   - cross-origin (Google Fonts) → stale-while-revalidate.
 *   - the ~2GB model download (huggingface.co) and range requests are NEVER
 *     intercepted — Sipp owns that lifecycle via OPFS.
 */

const CACHE = 'maestro-shell-v1';
const APP_SHELL = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never touch the model download or any partial/range fetch — Sipp + OPFS.
  if (url.hostname.endsWith('huggingface.co')) return;
  if (request.headers.has('range')) return;

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Cross-origin assets (fonts). Leave everything else to the network.
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
