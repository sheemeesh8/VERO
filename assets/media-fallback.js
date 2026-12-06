/* ------------------------------------------------------------------
   moravchick — never show a broken listing photo.

   A seller's photos are kept in Cache Storage under short addresses
   (vero-media/…, see media-offload.js) that the service worker serves.
   When a page is not under the service worker's control (right after an
   update, a first visit, or a page opened outside the phone frame) such an
   address leads nowhere, and the browser drew its broken-image icon with the
   alt text blown up to the card's size.

   This script catches any listing photo that fails to load:
     1. a vero-media/… photo is read straight from Cache Storage and shown
        from memory (no service worker needed);
     2. if the photo really is gone, the <img> is replaced by the piece's
        icon, as cards without a photo already show.
   Include it in <head> so it is listening before the cards are drawn.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var CACHE = 'vero-media-v1';

    function placeholder(img) {
        var host = img.parentNode;
        if (!host) return;
        var card = img.closest && img.closest('[data-icon]');
        var icon = (card && card.getAttribute('data-icon')) || '🛍️';
        var span = document.createElement('span');
        span.className = 'vmf-icon';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = icon;
        span.style.cssText = 'display:grid;place-items:center;width:100%;height:100%;font-size:inherit;';
        host.replaceChild(span, img);
    }

    function fromCache(img, src) {
        if (!self.caches) return Promise.resolve(false);
        var abs;
        try { abs = new URL(src, document.baseURI).href; } catch (e) { return Promise.resolve(false); }
        return caches.open(CACHE).then(function (c) { return c.match(abs); }).then(function (r) {
            if (!r) return false;
            return r.blob().then(function (b) {
                if (!b || !b.size) return false;
                img.src = URL.createObjectURL(b);
                return true;
            });
        }).catch(function () { return false; });
    }

    function rescue(img) {
        if (!img || img.tagName !== 'IMG' || img.__vmf) return;
        var src = img.getAttribute('src') || '';
        if (!src || src.indexOf('data:') === 0 && src.length < 64) return;
        img.__vmf = 1;
        // Only listing photos are handled; site art and icons are left alone.
        var listing = src.indexOf('vero-media/') > -1 ||
            (img.closest && img.closest('.product-card, .hm-rcard, .hm-promo, .pfx-card, .product-image'));
        if (!listing) return;
        var tryCache = src.indexOf('vero-media/') > -1 ? fromCache(img, src) : Promise.resolve(false);
        tryCache.then(function (ok) { if (!ok) placeholder(img); });
    }

    // Load errors don't bubble, so listen in the capture phase.
    document.addEventListener('error', function (e) { rescue(e.target); }, true);

    // Images that failed before this ran (or before the listener saw them).
    function sweep() {
        var imgs = document.getElementsByTagName('img');
        for (var i = 0; i < imgs.length; i++) {
            var im = imgs[i];
            if (im.complete && im.naturalWidth === 0 && (im.getAttribute('src') || '')) rescue(im);
        }
    }
    document.addEventListener('DOMContentLoaded', sweep);
    window.addEventListener('load', sweep);
})();
