/* ------------------------------------------------------------------
   moravchick — the hero of the cart and the wishlist (styles: assets/list-hero.css).
   It is the home page's own (assets/hero-caption.css, hx-mid): the film of the mode
   the home page was left in, at the same size, with the site's name and slogan in
   the middle, on its pane of glass. In the strip under it, where the home page has its bar, stands the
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
    // The home page's two films and their first frames (feed.html, hm-hero-suit), by its mode.
    var art = true;
    try { art = localStorage.getItem('vero_category') !== 'clothing'; } catch (e) {}
    var FILM = art ? ['assets/hero/hero-art-swans.mp4?v=1', 'assets/hero/hero-art-swans-poster.jpg?v=1', 'center'] : ['assets/hero/hero-clothing-film.mp4?v=3', 'assets/hero/hero-clothing-film-poster.jpg?v=3', 'center top'];
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hero = document.createElement('section');
    hero.className = 'lh-top hx hx-mid'; hero.id = 'lhHero'; hero.setAttribute('aria-label', 'moravchick');
    hero.innerHTML =
        '<div class="lh-film" aria-hidden="true" style="background-image:url(\'' + FILM[1] + '\');--at:' + FILM[2] + '">' +
            (still ? '' : '<video src="' + FILM[0] + '" muted loop playsinline preload="auto" disablepictureinpicture disableremoteplayback tabindex="-1"></video>') + '</div>' +
        '<div class="hx-cap"><div class="hx-glass"><p class="hx-t">MORAVCHICK</p><p class="hx-k">Straight fashion</p></div></div>' +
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
    // The film plays only while the hero is on the screen.
    var film = hero.querySelector('video');
    if (film) (function () {
        var inView = false;
        film.muted = film.defaultMuted = true;
        film.addEventListener('playing', function () { if (!film.seeking) film.classList.add('on'); });
        film.addEventListener('seeked', function () { film.classList.add('on'); });
        function sync() { if (!inView || document.hidden) { film.pause(); return; } var p = film.play(); if (p && p.catch) p.catch(function () {}); }
        if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[en.length - 1].isIntersecting; sync(); }, { threshold: 0.02 }).observe(hero);
        else { inView = true; sync(); }
        document.addEventListener('visibilitychange', sync);
    })();
    // At the top the strip under the film is the switch's; the floating bar comes in as the page starts to
    // move, and the words leave before they reach the header's own.
    var cap = hero.querySelector('.hx-glass');            // (itself, not the box around it: glass inside something half clear sees nothing to blur)
    function top() {
        var y = Math.max(0, window.scrollY);
        document.documentElement.classList.toggle('lh-at-top', y < 60);
        cap.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * .3));
    }
    addEventListener('scroll', top, { passive: true }); top();
    // Cart / Wishlist: the hero is the same on both, so it stays as it is: the words are there at once and
    // the film goes on from where it was, over the frame it was left on; only the line under the two names slides across.
    try {
        var from = JSON.parse(sessionStorage.getItem('vero_lh_swap') || 'null');
        if (from) {
            sessionStorage.removeItem('vero_lh_swap');
            hero.classList.add('lh-same');
            if (from.pic) hero.querySelector('.lh-film').style.backgroundImage = 'url(' + from.pic + ')';
            if (film && from.t) film.addEventListener('loadedmetadata', function () { film.currentTime = from.t; }, { once: true });
        }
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
                var keep = { t: 0, pic: '' };
                try {
                    if (film && film.classList.contains('on')) {
                        var c = document.createElement('canvas'), k = Math.min(1, 1000 / film.videoHeight);
                        c.width = film.videoWidth * k; c.height = film.videoHeight * k; c.getContext('2d').drawImage(film, 0, 0, c.width, c.height);
                        keep = { t: film.currentTime, pic: c.toDataURL('image/jpeg', .8) };
                    }
                    sessionStorage.setItem('vero_lh_swap', JSON.stringify(keep));
                } catch (x) {}
                location.href = a.getAttribute('href');
            }, 420);
        });
    });
    // As on the home page: the search + filter row right under the hero (top of
    // .wrap), then the slider under it.
    var band = hero.querySelector('.lh-band'), controls = wrap.querySelector('.list-controls');
    if (controls && controls.nextSibling) wrap.insertBefore(band, controls.nextSibling); else wrap.insertBefore(band, wrap.firstChild);
    wrap.insertBefore(row, wrap.firstChild);
    // The page header goes clear over the photo, solid once past it (page-header.js).
    var hdr = document.querySelector('.page-header');
    if (hdr) { hdr.classList.add('ph-overlay', 'ph-float'); hdr.setAttribute('data-hero', '#lhHero'); hdr.setAttribute('data-brand', ''); }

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
