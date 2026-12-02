/* ------------------------------------------------------------------
   moravchick — List hero for the cart and the wishlist (styles: assets/list-hero.css).
   Opens the page like the home page's hero: a photograph (a chair, with a man on
   it for the cart, with folded clothes for the wishlist) whole on the light-grey
   ground, the title and count centred above it and text links at its foot; then
   the page's own search, a "You may also like" slider and the list.

     <body data-list="cart">  or  data-list="wishlist"
     <script src="assets/list-hero.js"></script>   (end of body)
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (document.documentElement.classList.contains('embed')) return;   // in the personal area: its own hero
    var kind = document.body.getAttribute('data-list') === 'wishlist' ? 'wishlist' : 'cart';
    var C = {
        cart:     { key: 'vero_cart',     eyebrow: 'Your selection', title: 'Cart',     img: 'assets/hero/cart-chair.jpg?v=2',     rail: 'You may also like' },
        wishlist: { key: 'vero_wishlist', eyebrow: 'Saved for later', title: 'Wishlist', img: 'assets/hero/wishlist-chair.jpg?v=2', rail: 'You may also like' }
    }[kind];
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var items = [];
    try { items = JSON.parse(localStorage.getItem(C.key)) || []; } catch (e) {}
    if (!Array.isArray(items)) items = [];
    var n = items.reduce(function (s, i) { return s + ((i && i.qty) || 1); }, 0);
    var total = items.reduce(function (s, i) { var p = parseFloat(String((i && i.price) || 0).replace(/[^\d.]/g, '')) || 0; return s + p * ((i && i.qty) || 1); }, 0);
    var sub = !n ? (kind === 'cart' ? 'Nothing in your cart yet.' : 'Nothing saved yet — tap the heart on a piece you love.')
        : n + (n === 1 ? ' piece' : ' pieces') + (kind === 'cart' && total ? ' · ₪' + Math.round(total).toLocaleString('en-US') : kind === 'wishlist' ? ' you love' : '');

    var wrap = document.querySelector('.wrap');
    if (!wrap) return;
    // As on the home page: one photograph (the chair) whole on the light-grey ground,
    // the words centred above it and a row of text links at its foot.
    var links = [['feed.html', 'keep shopping'], ['#filter', 'filter'], ['#list', 'your pieces \u2193']];
    var hero = document.createElement('section');
    hero.className = 'lh-hero lh-photo'; hero.id = 'lhHero';
    hero.innerHTML =
        '<div class="lh-pic" aria-hidden="true" style="background-image:url(\'' + C.img + '\')"></div>' +
        // The words as on the home hero: the peacock, a small line (the count), and the
        // Cart / Wishlist switch with a fine line under the current one.
        '<div class="lh-brand"><a class="lh-mark" href="feed.html" aria-label="moravchick \u2014 home"></a>' +
            '<h1 class="lh-slogan"><span class="lh-sr">' + esc(C.title) + ' \u2014 </span>' + esc(n ? sub : C.eyebrow) + '</h1>' +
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
