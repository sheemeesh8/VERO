/* ------------------------------------------------------------------
   moravchick — the hero of the cart and the wishlist (styles: assets/list-hero.css).
   It is the home page's own (assets/hero-caption.css, hx-home): the name
   behind the woman, a description and two buttons. In the strip under it, where the home page has its bar, stands the
   Cart / Wishlist switch with the links; then a "You may also like" slider and the list.

     <body data-list="cart">  or  data-list="wishlist"
     <link rel="stylesheet" href="assets/hero-caption.css">
     <script src="assets/list-hero.js"></script>   (end of body)
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (document.documentElement.classList.contains('embed')) return;   // in the personal area: its own hero
    var kind = document.body.getAttribute('data-list') === 'wishlist' ? 'wishlist' : 'cart';
    var C = { key: kind === 'cart' ? 'vero_cart' : 'vero_wishlist', rail: 'You may also like' };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var items = [];
    try { items = JSON.parse(localStorage.getItem(C.key)) || []; } catch (e) {}
    if (!Array.isArray(items)) items = [];

    var wrap = document.querySelector('.wrap');
    if (!wrap) return;
    var links = [['feed.html', 'keep shopping'], ['#filter', 'filter']];
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A little of About us (about-lines.js): the next part, or the same one between the cart and the wishlist.
    var swap = false;
    try { swap = !!sessionStorage.getItem('vero_lh_swap'); } catch (e) {}
    var about = window.veroAboutLine ? window.veroAboutLine(swap) : 'A home for curation. Meticulous curation of rare fashion and art pieces \u2014 a respected stage for creators, for collectors and for pieces that carry a story. Curated for the timeless.';
    var hero = document.createElement('section');
    hero.className = 'lh-top hx hx-home'; hero.id = 'lhHero'; hero.setAttribute('aria-label', 'moravchick');
    hero.setAttribute('data-fixed', '');   // its header is white
    hero.innerHTML =
        '<div class="hx-photo" aria-hidden="true"><picture><source media="(min-aspect-ratio: 4/3)" srcset="assets/hero/cover-suit-wide.webp?v=2"><img src="assets/hero/cover-suit.webp?v=2" alt="" width="1080" height="1920" fetchpriority="high" decoding="async"></picture></div>' +
        '<div class="hx-cap"><p class="hx-t">moravchick</p></div>' +
        '<div class="hx-photo hx-front" aria-hidden="true"><picture><source media="(min-aspect-ratio: 4/3)" srcset="assets/hero/cover-suit-wide-front.webp?v=2"><img src="assets/hero/cover-suit-front.webp?v=2" alt="" width="1080" height="1920" fetchpriority="high" decoding="async"></picture></div>' +
        '<div class="hx-cap hx-foot"><p class="hx-d">' + about + '</p>' +
            '<nav class="hx-go" aria-label="Where to"><a href="feed.html?mode=fashion">Clothing &rarr;</a><a href="feed.html?mode=art">Art &amp; Home &rarr;</a></nav></div>' +
        '<div class="lh-band"><p class="lh-rail-head">' + esc(C.rail) + '</p><div class="lh-rail" id="lhRail"></div></div>';
    wrap.parentNode.insertBefore(hero, wrap);
    wrap.classList.add('hx-sheet');
    // The first line of the sheet: the Cart / Wishlist switch, and the links.
    var row = document.createElement('div');
    row.className = 'lh-row';
    row.innerHTML = '<nav class="lh-modes" aria-label="Cart or wishlist">' +
            '<a href="cart-store.html"' + (kind === 'cart' ? ' class="on" aria-current="page"' : '') + '>Cart</a>' +
            '<a href="wishlist.html"' + (kind === 'wishlist' ? ' class="on" aria-current="page"' : '') + '>Wishlist</a></nav>' +
        '<nav class="lh-links" aria-label="Shortcuts">' + links.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>';
    var fl = row.querySelector('.lh-links a[href="#filter"]');
    if (fl) fl.addEventListener('click', function (e) { e.preventDefault(); if (window.openFilters) window.openFilters(); });
    document.documentElement.classList.add('has-lh');
    // At the top the strip under the hero is the switch's; the floating bar comes in as the page starts to move.
    function top() { document.documentElement.classList.toggle('lh-at-top', window.scrollY < 60); }
    addEventListener('scroll', top, { passive: true }); top();
    // Cart / Wishlist: the hero is the same on both, so it stays as it is: the words are there at once;
    // only the line under the two names slides across.
    try {
        if (sessionStorage.getItem('vero_lh_swap')) { sessionStorage.removeItem('vero_lh_swap'); hero.classList.add('lh-same'); }
    } catch (e) {}
    [].forEach.call(row.querySelectorAll('.lh-modes a:not(.on)'), function (a) {
        a.addEventListener('click', function (e) {
            if (still || e.metaKey || e.ctrlKey) return;
            e.preventDefault();
            var on = row.querySelector('.lh-modes a.on');
            if (on) {
                row.style.setProperty('--lh-shift', (a.offsetLeft - on.offsetLeft) + 'px');
                row.style.setProperty('--lh-scale', (a.offsetWidth / on.offsetWidth).toFixed(3));
            }
            row.classList.add('lh-out');
            setTimeout(function () {
                try { sessionStorage.setItem('vero_lh_swap', '1'); } catch (x) {}
                location.href = a.getAttribute('href');
            }, 420);
        });
    });
    // As on the home page: the search + filter row right under the hero (top of
    // .wrap), then the slider under it.
    var band = hero.querySelector('.lh-band'), controls = wrap.querySelector('.list-controls');
    if (controls && controls.nextSibling) wrap.insertBefore(band, controls.nextSibling); else wrap.insertBefore(band, wrap.firstChild);
    wrap.insertBefore(row, wrap.firstChild);
    // The page header is clear over the hero, solid as soon as the page moves (page-header.js).
    var hdr = document.querySelector('.page-header');
    if (hdr) { hdr.classList.add('ph-overlay', 'ph-float'); hdr.setAttribute('data-hero', '#lhHero'); hdr.setAttribute('data-stick', 'scroll'); hdr.setAttribute('data-brand', ''); }

    // "You may also like": pieces not already in the list, best rated first (collections.js).
    function piece(vc, p) {
        var d = vc.discountOf(p._raw) || {};
        var data = JSON.stringify({ name: p.name, price: vc.toNum(d.onSale ? d.price : d.original), icon: p.icon, cover: p.cover || '', category: p.category || '', seller: p.seller });
        return { href: 'product-showcase.html?product=' + encodeURIComponent(data), name: p.name, seller: p.seller || '', cover: p.cover, icon: p.icon,
            price: vc.money(d.onSale ? d.price : p.price), was: d.onSale ? vc.money(d.original) : '', off: d.onSale ? d.percent : '' };
    }
    function rail() {
        var vc = window.veroCollections; if (!vc) return false;
        var mine = {}; items.forEach(function (i) { if (i) { mine[i.id] = 1; mine[i.name] = 1; } });
        var list = (vc.allProducts() || []).filter(function (p) { return !mine[p.id] && !mine[p.name]; }).sort(function (a, b) {
            var ra = (a._raw && a._raw.rating) || 0, rb = (b._raw && b._raw.rating) || 0;
            return rb - ra || (b.createdAt || 0) - (a.createdAt || 0);
        }).slice(0, 10);
        var el = document.getElementById('lhRail');
        if (list.length) veroTopRail(el, list.map(function (p) { return piece(vc, p); }));
        else { el.remove(); var hd = document.querySelector('#lhHero .lh-rail-head, .lh-rail-head'); if (hd) hd.remove(); }
        return true;
    }
    // Drawn as the home page's first slider (assets/top-rail.js).
    loadTopRail(function () { loadCollections(rail); });

    function loadTopRail(fn) {
        if (window.veroTopRail) return fn();
        var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'assets/top-rail.css?v=20261230a';
        document.head.appendChild(css);
        var s = document.createElement('script'); s.src = 'assets/top-rail.js?v=20261230a'; s.onload = fn;
        document.body.appendChild(s);
    }

    function loadCollections(fn) {
        if (fn()) return;
        var s = document.createElement('script'); s.src = 'collections.js';
        s.onload = function () { fn(); };
        document.body.appendChild(s);
    }

})();
