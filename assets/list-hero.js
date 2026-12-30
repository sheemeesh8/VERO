/* ------------------------------------------------------------------
   moravchick — the hero of the cart and the wishlist (styles: assets/list-hero.css).
   It is the home page's own (assets/hero-caption.css, hx-home): the film,
   and on it the greeting, the logo, the slogan and the menu (the name: assets/hero-hello.js). In the strip under it, where the home page has its bar, stands the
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
    // The home page's film (feed.html, hm-hero-suit): the film, its first frame, the part of it to keep.
    var art = true;   // the shop the home page was left in: its new arrivals
    try { art = localStorage.getItem('vero_category') !== 'clothing'; } catch (e) {}
    var FILM = ['assets/hero/hero-art-swans.mp4?v=1', 'assets/hero/hero-art-swans-poster.jpg?v=1', 'center'];
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hero = document.createElement('section');
    hero.className = 'lh-top hx hx-home'; hero.id = 'lhHero'; hero.setAttribute('aria-label', 'moravchick');
    hero.setAttribute('data-fixed', '');   // a dark film: a white header
    hero.innerHTML =
        '<div class="lh-film" aria-hidden="true" style="background-image:url(\'' + FILM[1] + '\');--at:' + FILM[2] + '">' +
            (still ? '' : '<video src="' + FILM[0] + '" muted loop playsinline preload="auto" disablepictureinpicture disableremoteplayback tabindex="-1"></video>') + '</div>' +
        '<div class="hx-cap"><p class="hx-hey">Hey <bdi data-hello>there</bdi>,</p><p class="hx-wel">Welcome to</p><p class="hx-t">moravchick</p><p class="hx-d">Straight fashion</p>' +
            '<nav class="hx-menu" aria-label="Where to"><a href="feed.html?mode=fashion">Clothing</a><a href="feed.html?mode=art">Art &amp; Home</a>' +
            '<a href="category.html?cat=' + (art ? 'art-new' : 'new') + '">New in</a><a href="events.html">Events</a><a href="feed.html#magazine">Magazine</a></nav></div>' +
        '<div class="lh-band"><p class="lh-rail-head">' + esc(C.rail) + '</p><div class="lh-rail" id="lhRail"></div></div>';
    wrap.parentNode.insertBefore(hero, wrap);
    if (window.veroHello) window.veroHello();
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
    // At the top the strip under the hero is the switch's; the floating bar comes in as the page starts to move.
    function top() { document.documentElement.classList.toggle('lh-at-top', window.scrollY < 60); }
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
