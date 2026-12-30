/* ------------------------------------------------------------------
   moravchick — List hero for the cart and the wishlist (styles: assets/list-hero.css).
   Opens the page like every page with a photograph (assets/hero-caption.css): the
   chair, the figures of the list, its title and a sentence low on the left with an
   arrow beside them; then the page, a white sheet over the photo's foot: the
   Cart / Wishlist switch, the links, a "You may also like" slider and the list.

     <body data-list="cart">  or  data-list="wishlist"
     <link rel="stylesheet" href="assets/hero-caption.css">
     <script src="assets/list-hero.js"></script>   (end of body)
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (document.documentElement.classList.contains('embed')) return;   // in the personal area: its own hero
    var kind = document.body.getAttribute('data-list') === 'wishlist' ? 'wishlist' : 'cart';
    var C = {
        cart:     { key: 'vero_cart',     eyebrow: 'Your selection', title: 'Cart', desc: 'The pieces you picked, held for you until you check out.',     img: 'assets/hero/cart-chair.jpg?v=20261230d', floor: '#e7e8e3', rail: 'You may also like' },
        wishlist: { key: 'vero_wishlist', eyebrow: 'Saved for later', title: 'Wishlist', desc: 'Everything you saved for later, kept in one place.', img: 'assets/hero/wishlist-chair.jpg?v=20261230d', floor: '#e6e7e2', rail: 'You may also like' }
    }[kind];
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var items = [];
    try { items = JSON.parse(localStorage.getItem(C.key)) || []; } catch (e) {}
    if (!Array.isArray(items)) items = [];
    var n = items.reduce(function (s, i) { return s + ((i && i.qty) || 1); }, 0);
    var total = items.reduce(function (s, i) { var p = parseFloat(String((i && i.price) || 0).replace(/[^\d.]/g, '')) || 0; return s + p * ((i && i.qty) || 1); }, 0);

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
        stats.push(n + (n === 1 ? ' piece' : ' pieces') + (total ? ' \u00b7 ' + money(total) : kind === 'cart' ? ' in your cart' : ' you love'));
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
    var links = [['feed.html', 'keep shopping'], ['#filter', 'filter']];
    var hero = document.createElement('section');
    hero.className = 'lh-hero lh-photo hx'; hero.id = 'lhHero';
    hero.setAttribute('data-ink', 'dark'); hero.setAttribute('data-head', 'dark');
    hero.style.setProperty('--hx-floor', C.floor);
    hero.innerHTML =
        '<div class="lh-pic" aria-hidden="true" style="background-image:url(\'' + C.img + '\')"></div>' +
        // The small line over the title fades through the figures of this list.
        '<div class="hx-cap">' +
            '<p class="hx-k lhc-stats" aria-live="off">' + stats.map(function (t, k) { return '<span class="lhc-stat' + (k ? '' : ' on') + '">' + esc(t) + '</span>'; }).join('') + '</p>' +
            '<h1 class="hx-t">' + esc(C.title) + '</h1>' +
            '<p class="hx-d">' + esc(C.desc) + '</p></div>' +
        '<a class="hx-go" href="#list" aria-label="Your pieces"><svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h20M16 1l5 5-5 5"/></svg></a>' +
        '<div class="lh-band"><p class="lh-rail-head">' + esc(C.rail) + '</p><div class="lh-rail" id="lhRail"></div></div>';
    wrap.parentNode.insertBefore(hero, wrap);
    wrap.classList.add('hx-sheet');
    if (!wrap.id) wrap.id = 'list';
    // The first line of the sheet: the Cart / Wishlist switch, and the links.
    var row = document.createElement('div');
    row.className = 'lh-row';
    row.innerHTML = '<nav class="lh-modes" aria-label="Cart or wishlist">' +
            '<a href="cart-store.html"' + (kind === 'cart' ? ' class="on" aria-current="page"' : '') + '>Cart</a>' +
            '<a href="wishlist.html"' + (kind === 'wishlist' ? ' class="on" aria-current="page"' : '') + '>Wishlist</a></nav>' +
        '<nav class="lh-links" aria-label="Shortcuts">' + links.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>';
    var fl = row.querySelector('.lh-links a[href="#filter"]');
    if (fl) fl.addEventListener('click', function (e) { e.preventDefault(); if (window.openFilters) window.openFilters(); });
    hero.querySelector('.hx-go').addEventListener('click', function (e) {
        e.preventDefault(); (document.getElementById('cartBody') || wrap).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.documentElement.classList.add('has-lh', 'has-lh-light');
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
    [].forEach.call(row.querySelectorAll('.lh-modes a:not(.on)'), function (a) {
        a.addEventListener('click', function (e) {
            if (still || e.metaKey || e.ctrlKey) return;
            e.preventDefault();
            var on = row.querySelector('.lh-modes a.on');
            if (on) {
                row.style.setProperty('--lh-shift', (a.offsetLeft - on.offsetLeft) + 'px');
                row.style.setProperty('--lh-scale', (a.offsetWidth / on.offsetWidth).toFixed(3));
            }
            try { sessionStorage.setItem('vero_lh_swap', '1'); } catch (x) {}
            hero.classList.add('lh-out'); row.classList.add('lh-out');
            setTimeout(function () { location.href = a.getAttribute('href'); }, 520);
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
