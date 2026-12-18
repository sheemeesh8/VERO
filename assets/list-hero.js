/* ------------------------------------------------------------------
   moravchick — List hero for the cart and the wishlist (styles: assets/list-hero.css).
   Opens the page like the home page's hero: a film of flowing fabric (the same on
   both pages; switching between them never starts it over), the title and count centred above it and text links at its foot; then
   the page's own search, a "You may also like" slider and the list.

     <body data-list="cart">  or  data-list="wishlist"
     <script src="assets/list-hero.js"></script>   (end of body)
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (document.documentElement.classList.contains('embed')) return;   // in the personal area: its own hero
    var kind = document.body.getAttribute('data-list') === 'wishlist' ? 'wishlist' : 'cart';
    var C = {
        cart:     { key: 'vero_cart',     eyebrow: 'Your selection', title: 'Cart', desc: 'The pieces you picked, held for you until you check out.',     img: 'assets/hero/cart-chair.jpg?v=2',     rail: 'You may also like' },
        wishlist: { key: 'vero_wishlist', eyebrow: 'Saved for later', title: 'Wishlist', desc: 'Everything you saved for later, kept in one place.', img: 'assets/hero/wishlist-chair.jpg?v=2', rail: 'You may also like' }
    }[kind];
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var items = [];
    try { items = JSON.parse(localStorage.getItem(C.key)) || []; } catch (e) {}
    if (!Array.isArray(items)) items = [];
    var n = items.reduce(function (s, i) { return s + ((i && i.qty) || 1); }, 0);
    var total = items.reduce(function (s, i) { var p = parseFloat(String((i && i.price) || 0).replace(/[^\d.]/g, '')) || 0; return s + p * ((i && i.qty) || 1); }, 0);
    var sub = !n ? (kind === 'cart' ? 'Nothing in your cart yet.' : 'Nothing saved yet — tap the heart on a piece you love.')
        : n + (n === 1 ? ' piece' : ' pieces') + (kind === 'cart' && total ? ' · ₪' + Math.round(total).toLocaleString('en-US') : kind === 'wishlist' ? ' you love' : '');

    // The lines the hero's slider cycles through, from what is in this list.
    var money = function (v) { return '₪' + Math.round(v).toLocaleString('en-US'); };
    var priceOf = function (i) { return parseFloat(String((i && i.price) || 0).replace(/[^\d.]/g, '')) || 0; };
    var ART_CATS = ['Acrylic','Oil','Watercolor','Mixed Media','Digital','Gouache','Pastel','Epoxy','Stone Sculpture','Metal Sculpture','Ceramic','Photography','Sculpture','Painting'];
    var isArt = function (i) { return i.type === 'art' || (i.type !== 'clothing' && ART_CATS.indexOf(i.category) >= 0); };
    var stats = [];
    var real = items.filter(Boolean);
    if (!real.length) {
        stats.push(kind === 'cart' ? 'Nothing in your cart yet' : 'Nothing saved yet');
        stats.push(kind === 'cart' ? 'Pieces you add from the feed appear here' : 'Tap the heart on a piece you love');
    } else {
        stats.push(n + (n === 1 ? ' piece' : ' pieces') + (kind === 'cart' ? ' in your cart' : ' you love'));
        if (total) stats.push(kind === 'cart' ? money(total) + ' in total' : money(total) + ' worth of pieces');
        var sellers = {}; real.forEach(function (i) { if (i.seller) sellers[i.seller] = 1; });
        var ns = Object.keys(sellers).length;
        if (ns) stats.push('From ' + ns + (ns === 1 ? ' seller' : ' sellers'));
        var art = real.filter(isArt).length, clo = real.length - art;
        if (art && clo) stats.push(clo + ' clothing · ' + art + ' art');
        else stats.push(art ? art + ' art ' + (art === 1 ? 'piece' : 'pieces') : clo + ' clothing ' + (clo === 1 ? 'piece' : 'pieces'));
        var dear = real.slice().sort(function (a, b) { return priceOf(b) - priceOf(a); })[0];
        if (dear && priceOf(dear) && dear.name) stats.push('Top piece · ' + dear.name);
        var last = real.slice().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); })[0];
        if (last && last.addedAt && last.name && last !== dear) stats.push('Latest · ' + last.name);
        if (total && real.length > 1) stats.push('Average ' + money(total / n));
    }

    var wrap = document.querySelector('.wrap');
    if (!wrap) return;
    // As on the home page: one photograph (the chair) whole on the light-grey ground,
    // the words centred above it and a row of text links at its foot.
    var links = [['feed.html', 'keep shopping'], ['#filter', 'filter'], ['#list', 'your pieces \u2193']];
    var hero = document.createElement('section');
    hero.className = 'lh-hero lh-photo'; hero.id = 'lhHero';
    hero.innerHTML =
        // The hero's film (flowing fabric), the same on both pages — see syncFilm below.
        // Chronograph look: the same film four times, each a moment behind the last and fainter, so every movement leaves its trail.
        '<div class="lh-film" aria-hidden="true">' + [0, 0.22, 0.44, 0.66].map(function (off, k) {
            return '<video class="lh-vid" data-off="' + off + '" data-k="' + k + '" src="assets/hero/list-hero.mp4?v=1"' + (k ? '' : ' poster="assets/hero/list-hero-poster.jpg?v=1"') + ' muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1"></video>';
        }).join('') + '</div>' +
        // In the middle: the title (Cart / Wishlist), a short line under it, a slider that
        // fades through the figures of this list, and under it the Cart / Wishlist switch.
        '<div class="lh-brand">' +
            '<h1 class="lhc-title">' + esc(C.title) + '</h1>' +
            '<p class="lhc-desc">' + esc(C.desc) + '</p>' +
            '<div class="lhc-stats" aria-live="off">' + stats.map(function (t, k) { return '<span class="lhc-stat' + (k ? '' : ' on') + '">' + esc(t) + '</span>'; }).join('') + '</div>' +
            '<nav class="lh-modes" aria-label="Cart or wishlist">' +
                '<a href="cart-store.html"' + (kind === 'cart' ? ' class="on" aria-current="page"' : '') + '>Cart</a>' +
                '<a href="wishlist.html"' + (kind === 'wishlist' ? ' class="on" aria-current="page"' : '') + '>Wishlist</a></nav></div>' +
        '<nav class="lh-links" aria-label="Shortcuts">' + links.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>' +
        '<div class="lh-band"><p class="lh-rail-head">' + esc(C.rail) + '</p><div class="lh-rail" id="lhRail"></div></div>';
    wrap.parentNode.insertBefore(hero, wrap);
    if (!wrap.id) wrap.id = 'list';
    var fl = hero.querySelector('.lh-links a[href="#filter"]');
    if (fl) fl.addEventListener('click', function (e) { e.preventDefault(); if (window.openFilters) window.openFilters(); });
    hero.querySelector('.lh-links a[href="#list"]').addEventListener('click', function (e) {
        e.preventDefault(); wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.documentElement.classList.add('has-lh', 'has-lh-light');
    // ----- The film: one clock for the Cart and the Wishlist -----
    // Both pages play the same loop, and each sets it to the moment the wall clock
    // gives (now, modulo the film's length). So switching between Cart and Wishlist
    // never starts it over: the other page picks the film up exactly where it was.
    var layers = [].slice.call(hero.querySelectorAll('.lh-vid')), film = layers[0];
    if (film) {
        var stillFilm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        layers.forEach(function (v) { v.muted = true; v.defaultMuted = true; });
        var syncFilm = function () {
            layers.forEach(function (v) {
                var d = v.duration;
                if (!d || !isFinite(d)) return;
                var off = parseFloat(v.getAttribute('data-off')) || 0;
                var t = (((Date.now() / 1000 - off) % d) + d) % d;
                if (Math.abs(v.currentTime - t) > 0.12) { try { v.currentTime = t; } catch (e) {} }
                if (!stillFilm) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
            });
        };
        layers.forEach(function (v) { if (v.readyState >= 1) syncFilm(); else v.addEventListener('loadedmetadata', syncFilm, { once: true }); });
        // A slow start or a stall can leave it behind the clock: every few seconds, if it
        // has drifted by more than a few frames, put it back on time.
        var lastCheck = 0;
        film.addEventListener('timeupdate', function () {
            var now = Date.now(), d = film.duration;
            if (now - lastCheck < 3000 || film.paused || film.seeking || !d || !isFinite(d)) return;
            lastCheck = now;
            var drift = Math.abs(film.currentTime - (now / 1000) % d);
            if (drift > 0.35 && drift < d - 0.35) syncFilm();
        });
        // Back from the background (a paused film) or from the page cache: on the clock again.
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncFilm(); });
        window.addEventListener('pageshow', function (e) { if (e.persisted) syncFilm(); });
        // The app's frame fades this page in only once the film shows the right moment
        // (phone-frame.html waits for window.__pfHold, never more than a second).
        window.__pfHold = new Promise(function (res) {
            var done = function () { res(); };
            film.addEventListener('seeked', done, { once: true });
            film.addEventListener('playing', done, { once: true });
            film.addEventListener('error', done, { once: true });
            setTimeout(done, 900);
        });
    }
    // The figures fade one into the next.
    (function () {
        var els = hero.querySelectorAll('.lhc-stat');
        if (els.length < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
        var k = 0;
        setInterval(function () {
            if (document.hidden) return;
            els[k].classList.remove('on'); k = (k + 1) % els.length; els[k].classList.add('on');
        }, 3200);
    })();
    // Cart ↔ Wishlist: the home hero's swap. This page's photo and words leave, then
    // the other page opens with its photo and words coming in.
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
        if (sessionStorage.getItem('vero_lh_swap')) {
            sessionStorage.removeItem('vero_lh_swap');
            hero.classList.add('lh-in');
            setTimeout(function () { hero.classList.remove('lh-in'); }, 1400);
        }
    } catch (e) {}
    [].forEach.call(hero.querySelectorAll('.lh-modes a:not(.on)'), function (a) {
        a.addEventListener('click', function (e) {
            if (still || e.metaKey || e.ctrlKey) return;
            e.preventDefault();
            var on = hero.querySelector('.lh-modes a.on');
            if (on) {
                hero.style.setProperty('--lh-shift', (a.offsetLeft - on.offsetLeft) + 'px');
                hero.style.setProperty('--lh-scale', (a.offsetWidth / on.offsetWidth).toFixed(3));
            }
            try { sessionStorage.setItem('vero_lh_swap', '1'); } catch (x) {}
            hero.classList.add('lh-out');
            setTimeout(function () { location.href = a.getAttribute('href'); }, 520);
        });
    });
    // As on the home page: the search + filter row right under the hero (top of
    // .wrap), then the slider under it.
    var band = hero.querySelector('.lh-band'), controls = wrap.querySelector('.list-controls');
    if (controls && controls.nextSibling) wrap.insertBefore(band, controls.nextSibling); else wrap.insertBefore(band, wrap.firstChild);
    // The page header goes clear over the photo, solid once past it (page-header.js).
    var hdr = document.querySelector('.page-header');
    if (hdr) { hdr.classList.add('ph-overlay', 'ph-float'); hdr.setAttribute('data-hero', '#lhHero'); }

    // "You may also like": pieces not already in the list, best rated first (collections.js).
    function card(vc, p) {
        var d = vc.discountOf(p._raw) || {};
        var pct = d.onSale ? '<span class="lh-pct">-' + d.percent + '%</span>' : '';
        var inner = p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="lh-card-emoji">' + esc(p.icon || '🛍️') + '</span>';
        var price = d.onSale ? '<span class="lh-was">' + vc.money(d.original) + '</span>' + vc.money(d.price) : vc.money(p.price);
        var data = JSON.stringify({ name: p.name, price: vc.toNum(d.onSale ? d.price : d.original), icon: p.icon, cover: p.cover || '', category: p.category || '', seller: p.seller });
        return '<a class="lh-card' + (d.onSale ? ' is-sale' : '') + '" href="product-showcase.html?product=' + esc(encodeURIComponent(data)) + '">' +
            '<div class="lh-card-img">' + pct + inner + '</div>' +
            '<div class="lh-cap"><div class="lh-brand">' + esc(p.seller || '') + '</div><div class="lh-name">' + esc(p.name) + '</div><div class="lh-price">' + price + '</div></div></a>';
    }
    function rail() {
        var vc = window.veroCollections; if (!vc) return false;
        var mine = {}; items.forEach(function (i) { if (i) { mine[i.id] = 1; mine[i.name] = 1; } });
        var list = (vc.allProducts() || []).filter(function (p) { return !mine[p.id] && !mine[p.name]; }).sort(function (a, b) {
            var ra = (a._raw && a._raw.rating) || 0, rb = (b._raw && b._raw.rating) || 0;
            return rb - ra || (b.createdAt || 0) - (a.createdAt || 0);
        }).slice(0, 10);
        var el = document.getElementById('lhRail');
        if (list.length) el.innerHTML = list.map(function (p) { return card(vc, p); }).join('');
        else { el.remove(); var hd = document.querySelector('#lhHero .lh-rail-head, .lh-rail-head'); if (hd) hd.remove(); }
        return true;
    }
    loadCollections(rail);

    function loadCollections(fn) {
        if (fn()) return;
        var s = document.createElement('script'); s.src = 'collections.js';
        s.onload = function () { fn(); };
        document.body.appendChild(s);
    }

})();
