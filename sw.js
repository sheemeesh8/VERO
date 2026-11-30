/* moravchick service worker — CACHE DISABLED.
 *
 * This worker deletes every cache and does NOT cache anything: it registers no
 * fetch handler, so every request goes straight to the network and the app is
 * always the freshest deploy. It exists only to purge the caches that earlier
 * versions of this worker created on clients, and to keep those clients from
 * ever serving stale content again.
 *
 * Bump CACHE_VERSION to push a fresh copy of this worker to all clients.
 */
var CACHE_VERSION = 'vero-v321';

self.addEventListener('install', function () {
  // Take over immediately, without waiting for old tabs to close.
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      // Delete every cache — a full purge — except the background-removal engine
      // (vero-cutout-*): it is versioned and content-hashed, so it is never stale,
      // and re-downloading ~55MB on every deploy is what made cut-outs slow.
      // The sellers' own listing photos (vero-media-*) are kept too: they are data,
      // not a stale copy of the site (media-offload.js).
      return Promise.all(keys.filter(function (k) { return k.indexOf('vero-cutout-') !== 0 && k.indexOf('vero-media-') !== 0; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () {
      // Control all open pages so the next navigation is network-fresh.
      return self.clients.claim();
    })
  );
});

/* The one request the worker answers itself: a listing photo kept on this device
   (vero-media/…, see media-offload.js), served from the cache it was stored in.
   Every other request goes straight to the network, as before — nothing of the
   site itself is cached. */
self.addEventListener('fetch', function (event) {
  var url = event.request.url;
  if (event.request.method !== 'GET' || url.indexOf('/vero-media/') === -1) return;
  event.respondWith(
    caches.open('vero-media-v1').then(function (c) {
      return c.match(url.split('?')[0]);
    }).then(function (hit) { return hit || fetch(event.request); })
  );
});
