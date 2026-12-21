// ISOLATED CACHE-ISOLATION TEST ONLY.
// This worker is scoped to /RRC-APP-Cache-Test/ and uses a test-only prefix.
// It must never delete live RRC-APP or Management PWA caches.

const CACHE = 'rrc-shell-cache-test-v1';
const CACHE_PREFIX = 'rrc-shell-cache-test-';
const BASE_PATH = '/RRC-APP-Cache-Test/';
const SHELL = [BASE_PATH, BASE_PATH + 'index.html'];

async function removeOlderTestCaches() {
  const keys = await caches.keys();
  const obsolete = keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE);
  const results = await Promise.all(obsolete.map((key) => caches.delete(key)));
  return obsolete.filter((key, index) => results[index]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOlderTestCaches());
  self.clients.claim();
});

// Allows the isolated test page to repeat the cleanup check without requiring
// a service-worker update. The same prefix-limited function runs on activation.
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'RUN_TEST_CLEANUP') return;
  event.waitUntil(
    removeOlderTestCaches()
      .then((removed) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ ok: true, removed });
        }
      })
      .catch((error) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ ok: false, error: error.message });
        }
      })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(event.request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(event.request);
        return cached || new Response('Test page is offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
