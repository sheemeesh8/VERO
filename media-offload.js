/* ------------------------------------------------------------------
   moravchick — listing photos out of localStorage.

   Listings and drafts live in localStorage, which a browser caps at about
   5MB per site. A listing's photos, kept there as data: URLs, fill that after
   a handful of pieces, and then nothing more can be saved.

   So the photos go to the browser's Cache Storage instead (it holds hundreds
   of megabytes), each under a short address of its own on this site:
       vero-media/<listing id>-<field>.<ext>
   and the listing keeps only that address. The service worker (sw.js) answers
   any request for vero-media/… from that cache, so every page that shows the
   photo — an <img>, a background, fetch() — keeps working unchanged.

   It only does this while the service worker is in control of the page (it
   is, inside the phone frame). Otherwise the photo stays a data: URL, as
   before, so a picture is never left without a way to be shown.

   Usage:
     veroMediaOffload.offloadItem(item, id)   → Promise<item with addresses>
     veroMediaOffload.migrate()               → Promise<number of photos moved>
       (moves the photos of the listings and drafts already saved)
------------------------------------------------------------------ */
(function () {
    var CACHE = 'vero-media-v1';
    var DIR = 'vero-media/';
    var MIN = 4096;                      // smaller data: URLs (icons) stay where they are

    function ready() {
        return !!(self.caches && navigator.serviceWorker && navigator.serviceWorker.controller);
    }
    function isPhoto(v) { return typeof v === 'string' && v.indexOf('data:image/') === 0 && v.length > MIN; }
    function safe(s) { return String(s == null ? '' : s).replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || 'x'; }

    // Store one photo; resolve to its short address (relative, so it works under
    // any base path), or reject — and the caller keeps the data: URL.
    function put(dataUrl, name) {
        return fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
            var t = blob.type || 'image/jpeg';
            var ext = t.indexOf('png') > -1 ? 'png' : t.indexOf('webp') > -1 ? 'webp' : 'jpg';
            var rel = DIR + name + '.' + ext;
            var abs = new URL(rel, document.baseURI).href;
            return caches.open(CACHE).then(function (c) {
                return c.put(abs, new Response(blob, { headers: { 'Content-Type': t } }))
                    .then(function () { return c.match(abs); })
                    .then(function (back) { if (!back) throw new Error('not kept'); return rel; });
            });
        });
    }

    // Walk an object and replace every photo data: URL in it by an address.
    function walk(obj, prefix, jobs) {
        if (!obj || typeof obj !== 'object') return;
        Object.keys(obj).forEach(function (k) {
            var v = obj[k], name = prefix + '-' + safe(k);
            if (isPhoto(v)) jobs.push(put(v, name).then(function (rel) { obj[k] = rel; }, function () {}));
            else if (v && typeof v === 'object') walk(v, name, jobs);
        });
    }

    function offloadItem(item, id) {
        if (!ready() || !item) return Promise.resolve(item);
        var copy = JSON.parse(JSON.stringify(item));
        var jobs = [];
        walk(copy, safe(id || copy.id || Date.now()), jobs);
        return Promise.all(jobs).then(function () { return copy; }, function () { return item; });
    }

    // The listings and drafts already saved: move their photos too, so the space
    // comes back. Each list is rewritten only once all its photos are safely kept.
    function migrate() {
        if (!ready()) return Promise.resolve(0);
        var moved = 0;
        return ['vero_listings', 'vero_drafts'].reduce(function (p, key) {
            return p.then(function () {
                var list;
                try { list = JSON.parse(localStorage.getItem(key)); } catch (e) { list = null; }
                if (!Array.isArray(list) || !list.length) return;
                var before = JSON.stringify(list).length;
                return Promise.all(list.map(function (it, i) {
                    return offloadItem(it, (it && it.id) || (key + '-' + i));
                })).then(function (out) {
                    var json = JSON.stringify(out);
                    if (json.length < before) {
                        try { localStorage.setItem(key, json); moved += (before - json.length); } catch (e) {}
                    }
                });
            });
        }, Promise.resolve()).then(function () { return moved; });
    }

    window.veroMediaOffload = { ready: ready, offloadItem: offloadItem, migrate: migrate };

    // On the pages that save listings, the older photos move out quietly once the
    // page has settled, so the space is there before it is needed.
    if (document.currentScript && document.currentScript.hasAttribute('data-migrate')) {
        var go = function () { migrate().catch(function () {}); };
        if (navigator.serviceWorker && !navigator.serviceWorker.controller) {
            navigator.serviceWorker.addEventListener('controllerchange', go, { once: true });
        }
        window.addEventListener('load', function () { setTimeout(go, 1500); });
    }
})();
