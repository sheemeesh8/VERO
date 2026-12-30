/* ------------------------------------------------------------------
   moravchick — every search row as a Spotlight bar: a rounded grey pill with a
   large field, a word that blurs in and out of it, round shortcuts that pour out
   of its end and stand on its own line while it is empty, and, in the site's search, the first finds listed
   inside it while one types. Styles: assets/spotlight.css.
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (window.veroSpotlight) return;
    window.veroSpotlight = true;

    // The field, what becomes the pill around it (none: one is made), and how it behaves.
    var ROWS = [
        ['#vspInput', '.vs-bar', { global: true }],
        ['.hq .hq-in', '.hq-row', { global: true, header: true }],
        ['.sh-search-wrap > #listSearch', '.sh-search-wrap', { header: true }],
        ['.lc-search > #listSearch', '.lc-search', {}],
        ['#chatSearch', '.chat-controls', {}],
        ['.fa-search > #q', '.fa-search', {}],
        ['#storeSearch', '.search-pop', {}],
        ['#pfxSearch', '.pfx-sbar', {}],
        ['#evFind', '.ph-find', { header: true }],
        ['#dnQ', '', {}],
        ['#cpLocInput', '', { header: true, noCuts: true }],
        ['.hm-search input', '.hm-search', {}]
    ];

    var calm = false;
    try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    function svg(cls, d) { return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
    var GLASS = '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>';
    var CHEVRON = '<path d="m9 18 6-6-6-6"/>';
    var PLACES = {
        home: ['Home', 'feed.html', '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
        wish: ['Wishlist', 'wishlist.html', '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>'],
        cart: ['Cart', 'cart-store.html', '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'],
        chats: ['Chats', 'chats.html', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
        me: ['Profile', 'profile.html', '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>']
    };
    var here = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
    function placesFor(o) {
        if (o.global) return ['wish', 'cart', 'chats', 'me'];
        var skip = { wishlist: 'wish', cart: 'cart', 'cart-store': 'cart', chats: 'chats' }[here];
        return ['home', 'wish', 'cart', 'chats', 'me'].filter(function (k) { return k !== skip; }).slice(0, 4);
    }
    // In the app's frame a link is followed by the frame holding the site, not by a panel inside it.
    function go(url) {
        var w = window;
        try { while (w !== w.parent && w.parent !== w.top && w.parent.location.origin === location.origin) w = w.parent; } catch (e) {}
        w.location.href = new URL(url, location.href).href;
    }

    // The gooey join of the shortcuts and the pill.
    function goo() {
        if (document.getElementById('sl-blob')) return;
        var d = document.createElement('div');
        d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="sl-blob" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">' +
            '<feGaussianBlur stdDeviation="9" in="SourceGraphic"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -9" result="blob"/><feBlend in="SourceGraphic" in2="blob"/></filter></svg>';
        document.body.appendChild(d.firstChild);
    }

    /* ---- what stands open under a pill: the shortcuts, or the first finds ---- */
    var open = null;        // one at a time
    function shows(input) { return input.getClientRects().length > 0; }      // (its width may pass through nothing while the pill opens up)

    // How many shortcuts stand on the field's own line, and how large: the field keeps room for its glass,
    // the word "Search" and any button of its own.
    function fit(pill) {
        var w = pill.offsetWidth, gap = w < 360 ? 6 : 8, keep = w < 360 ? 100 : 110, n = 4;
        [].forEach.call(pill.querySelectorAll('button:not(.usearch-close)'), function (b) {
            if (b.offsetWidth) keep += b.classList.contains('hq-x') ? 30 : b.offsetWidth + 6;
        });
        while (n && w - n * (34 + gap) < keep - 4) n--;
        return { n: n, gap: gap, size: n ? Math.max(34, Math.min(36, Math.floor((w - keep - n * gap) / n))) : 0 };      // as tall as the pill beside them
    }

    function close(now) {
        var s = open; if (!s) return;
        open = null; cancelAnimationFrame(s.raf);
        s.f.pill.classList.remove('sl-open');
        if (s.kind === 'cuts') { s.f.pill.classList.remove('sl-side'); s.f.say(s.f.input.placeholder); }
        if (s.mo) s.mo.disconnect();
        if (now || calm || s.kind !== 'cuts' || !s.items[0].animate) { s.el.remove(); return; }
        s.el.classList.add('sl-going');
        s.items.forEach(function (it) {
            it.els.forEach(function (el) {
                el.animate([{ transform: 'none', opacity: 1 }, { transform: it.from + ' scale(.7)', opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
            });
        });
        setTimeout(function () { s.el.remove(); }, 250);
    }

    function track(s) {                          // the pill moves (the keyboard, scrolling): what hangs from it follows
        var last = '';
        (function step() {
            if (open !== s) return;
            var r = s.f.pill.getBoundingClientRect(), key = [r.left, r.top, r.width, r.height, window.innerHeight].join();
            if (!r.width || !shows(s.f.input)) { close(true); return; }
            if (key !== last) { last = key; s.place(r); }
            s.raf = requestAnimationFrame(step);
        })();
    }

    function openCuts(f) {
        if (open && open.f === f && open.kind === 'cuts') return;
        close(true); goo();
        var size = fit(f.pill), SIZE = size.size, GAP = size.gap, keys = placesFor(f.o).slice(0, size.n), n = keys.length;
        if (!n) return;
        var WIDE = n * (SIZE + GAP);                    // what the field gives up, at its right end
        var el = document.createElement('div'), blobs = document.createElement('div');
        el.className = 'sl-cuts'; blobs.className = 'sl-goo'; blobs.setAttribute('aria-hidden', 'true');
        el.style.setProperty('--sl-s', SIZE + 'px');
        f.pill.style.setProperty('--sl-w', WIDE + 'px'); f.pill.style.setProperty('--sl-h', SIZE + 'px');
        el.appendChild(blobs);
        var seed = document.createElement('i'); seed.className = 'sl-seed'; blobs.appendChild(seed);
        var items = keys.map(function (k) {
            var p = PLACES[k], blob = document.createElement('i'), a = document.createElement('a');
            a.className = 'sl-cut'; a.href = p[1]; a.setAttribute('aria-label', p[0]); a.innerHTML = svg('', p[2]);
            a.addEventListener('mousedown', function (e) { e.preventDefault(); });      // the field keeps the keyboard
            a.addEventListener('pointerdown', function () { f.say(p[0]); });
            a.addEventListener('pointerenter', function () { f.say(p[0]); });
            a.addEventListener('pointerleave', function () { f.say('Search'); });
            a.addEventListener('click', function (e) { e.preventDefault(); f.input.blur(); go(p[1]); });
            blobs.appendChild(blob); el.appendChild(a);
            return { els: [blob, a], a: a, blob: blob, from: '' };
        });
        document.body.appendChild(el);
        var s = open = { kind: 'cuts', f: f, el: el, items: items, raf: 0 };
        f.pill.classList.toggle('sl-narrow', f.pill.offsetWidth < 360); f.pill.classList.add('sl-side'); f.say('Search');
        s.place = function (r) {
            var end = r.right - WIDE, x0 = end + GAP, y = r.top + (r.height - SIZE) / 2, sx = end - SIZE;
            var gl = sx - 30, gt = y - 30;
            blobs.style.left = gl + 'px'; blobs.style.top = gt + 'px';
            blobs.style.width = (r.right + 30 - gl) + 'px'; blobs.style.height = (SIZE + 60) + 'px';
            blobs.style.clipPath = 'inset(0 0 0 ' + (end - gl - 1) + 'px)';      // the join shows beyond the pill's end, not over it
            seed.style.left = (sx - gl) + 'px'; seed.style.top = (y - gt) + 'px';
            items.forEach(function (it, i) {
                var x = x0 + i * (SIZE + GAP);
                it.blob.style.left = (x - gl) + 'px'; it.blob.style.top = (y - gt) + 'px';
                it.a.style.left = x + 'px'; it.a.style.top = y + 'px';
                it.from = 'translate(' + (sx - x) + 'px,0px)';
            });
        };
        s.place(f.pill.getBoundingClientRect());
        if (!calm && items[0].a.animate) {
            items.forEach(function (it, i) {
                it.els.forEach(function (node) {
                    node.animate([{ transform: it.from + ' scale(.7)' }, { transform: 'none' }], { duration: 640, delay: i * 50, easing: 'cubic-bezier(.34,1.4,.5,1)', fill: 'backwards' });
                });
                it.a.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 160 + i * 50, fill: 'backwards' });
            });
            setTimeout(function () { blobs.style.display = 'none'; el.classList.add('sl-set'); }, 860);
        } else { blobs.style.display = 'none'; el.classList.add('sl-set'); }
        track(s);
    }

    function finds() {
        return [].slice.call(document.querySelectorAll('#veroSearchPage .vs-cards .product-card'), 0, 4);
    }
    function row(card) {
        var a = document.createElement('a'); a.className = 'sl-hit'; a.href = card.getAttribute('href');
        var thumb = document.createElement('span'); thumb.className = 'sl-th';
        var pic = card.querySelector('.product-image img, .product-image svg');
        if (pic) thumb.appendChild(pic.cloneNode(true)); else thumb.textContent = card.getAttribute('data-icon') || '';
        var text = document.createElement('span'), b = document.createElement('b'), small = document.createElement('small');
        text.className = 'sl-tx'; b.textContent = card.getAttribute('data-name') || '';
        var price = parseFloat(card.getAttribute('data-price'));
        small.textContent = [card.getAttribute('data-seller'), isNaN(price) ? '' : '₪' + price.toLocaleString('en-US')].filter(Boolean).join(' · ');
        text.appendChild(b); text.appendChild(small);
        a.appendChild(thumb); a.appendChild(text); a.insertAdjacentHTML('beforeend', svg('sl-chev', CHEVRON));
        a.addEventListener('mousedown', function (e) { e.preventDefault(); });
        a.addEventListener('click', function () {                                       // kept among the recent searches
            var q = document.getElementById('vspInput');
            if (q) q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        });
        return a;
    }
    function openHits(f) {
        var cards = finds();
        if (!cards.length) { close(true); return; }
        var s = open && open.f === f && open.kind === 'hits' ? open : null;
        if (!s) {
            close(true);
            var el = document.createElement('div'); el.className = 'sl-drop sl-new';
            document.body.appendChild(el);
            s = open = { kind: 'hits', f: f, el: el, raf: 0, key: '' };
            s.place = function (r) { el.style.left = r.left + 'px'; el.style.top = (r.bottom - 1) + 'px'; el.style.width = r.width + 'px'; };
            f.pill.classList.add('sl-open');
            var page = document.getElementById('veroSearchPage');
            if (page && window.MutationObserver) {
                s.mo = new MutationObserver(function () { if (open === s) update(f); });
                s.mo.observe(page, { childList: true, subtree: true });
            }
            setTimeout(function () { el.classList.remove('sl-new'); }, 700);
            track(s);
        }
        var key = cards.map(function (c) { return c.getAttribute('href'); }).join('|');
        if (key === s.key) return;
        s.key = key; s.el.textContent = '';
        cards.forEach(function (c, i) { var a = row(c); a.style.animationDelay = i * 70 + 'ms'; s.el.appendChild(a); });
    }

    function update(f) {
        var focused = document.activeElement === f.input && shows(f.input);
        var q = f.input.value.trim();
        if (focused && !q && !f.o.noCuts) openCuts(f);
        else if (focused && q && f.o.global) openHits(f);
        else if (open && open.f === f) close();
    }

    /* ---- one row ---- */
    function enhance(input, sel, o) {
        if (input.getAttribute('data-sl')) return;
        var pill = sel ? input.closest(sel) : null;
        if (!pill) {
            if (sel) return;
            pill = document.createElement('div'); pill.className = 'sl-wrap';
            var had = document.activeElement === input;
            input.parentNode.insertBefore(pill, input); pill.appendChild(input);
            if (had) input.focus();
        }
        input.setAttribute('data-sl', '1');
        pill.classList.add('sl-pill'); input.classList.add('sl-f');
        if (o.header) pill.classList.add('sl-header');
        if (!pill.classList.contains('hq-row')) pill.insertAdjacentHTML('afterbegin', svg('sl-ico', GLASS));
        if (getComputedStyle(pill).position === 'static') pill.style.position = 'relative';

        // The placeholder, drawn over the field so it can blur in and out.
        var ph = document.createElement('span'); ph.className = 'sl-ph'; ph.setAttribute('aria-hidden', 'true');
        pill.appendChild(ph); input.classList.add('sl-hasph');
        var word = null;
        function say(text, again) {
            if (word && word.textContent === text && !again) return;
            var old = word;
            word = document.createElement('b'); word.textContent = text; ph.appendChild(word);
            if (old) { old.classList.add('out'); setTimeout(function () { old.remove(); }, 220); }
        }
        function place() {
            if (!input.offsetWidth) return;
            var cs = getComputedStyle(input);
            ph.style.left = (input.offsetLeft + parseFloat(cs.paddingLeft)) + 'px'; ph.style.top = input.offsetTop + 'px';
            ph.style.width = (input.offsetWidth - parseFloat(cs.paddingLeft)) + 'px'; ph.style.height = input.offsetHeight + 'px';
        }
        function filled() { ph.classList.toggle('gone', !!input.value); }
        var f = { input: input, pill: pill, o: o, say: say };
        say(input.placeholder); filled(); place();

        // It comes in the way the Spotlight opens, each time the row is shown.
        var seen = false;
        function arrive() {
            if (calm || pill.classList.contains('hq-row')) return;
            pill.classList.remove('sl-in'); void pill.offsetWidth; pill.classList.add('sl-in');
            say(pill.classList.contains('sl-side') ? 'Search' : input.placeholder, true);
        }
        pill.addEventListener('animationend', function (e) { if (e.animationName === 'sl-in') pill.classList.remove('sl-in'); });
        function look() {
            var v = shows(input);
            if (v && !seen) arrive();
            if (!v && open && open.f === f) close(true);
            seen = v; place(); filled();
        }
        if (window.ResizeObserver) { var ro = new ResizeObserver(look); ro.observe(input); ro.observe(pill); }
        else look();
        var fold = pill.closest('.dn-find');       // unfolded, not un-hidden
        if (fold) new MutationObserver(function () { if (fold.classList.contains('on')) arrive(); else if (open && open.f === f) close(true); })
            .observe(fold, { attributes: true, attributeFilter: ['class'] });

        input.addEventListener('focus', function () { place(); filled(); update(f); });
        input.addEventListener('input', function () { filled(); update(f); });
        input.addEventListener('blur', function () {
            setTimeout(function () { filled(); update(f); }, 180);
            // The header's search closing: its shortcuts must not linger over the header's own icons.
            setTimeout(function () { if (open && open.f === f && pill.classList.contains('hq-row') && !document.documentElement.classList.contains('hq-on')) close(true); }, 0);
        });
        // A value set by the page itself (a cross, a word picked from the results) shows no event.
        pill.addEventListener('click', function () { setTimeout(function () { filled(); if (document.activeElement === input) update(f); }, 30); });
        document.addEventListener('vero:searchtext', function () { setTimeout(function () { filled(); update(f); }, 30); });
        if (document.activeElement === input) update(f);
    }

    function scan() {
        ROWS.forEach(function (r) {
            var list = document.querySelectorAll(r[0]);
            for (var i = 0; i < list.length; i++) enhance(list[i], r[1], r[2]);
        });
    }
    function start() {
        scan();
        var due = 0;
        new MutationObserver(function () {
            if (due) return;
            due = requestAnimationFrame(function () { due = 0; scan(); });
        }).observe(document.body, { childList: true, subtree: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
