/* ------------------------------------------------------------------
   moravchick — the pages slider (home, right after the hero): New Arrivals, Sale,
   Winter, Magazine, Events… as zanzullie's category cards. Each card is its page's
   photo with a line icon, the name and a line about it; the one at the starting edge
   is large and has the round arrow, the next ones are smaller.

   Swiping: the sizes and the drift of the photos are tied to the rail's own scroll
   (a ViewTimeline), so the browser moves them with the finger without waiting for a
   script. Browsers without it get the same from a frame loop.

   Tapping the card in front opens its page: that very photo flies from the
   card to the whole screen and lands on the page's hero (assets/page-handoff.js,
   veroFly); Back flies it home into its card.
   Styles: assets/page-slider.css.     VeroPageSlider(el)
------------------------------------------------------------------ */
(function () {
    'use strict';
    // d: the line under the name; i: its icon
    var PAGES_FASHION = [
        { t: 'New Arrivals', i: 'spark', d: 'The latest pieces, just in from our sellers', img: 'assets/hero/slide-fashion-new.jpg', url: 'category.html?cat=new' },
        { t: 'Sale', i: 'sale', d: 'Up to 50% off, for as long as they last', img: 'assets/hero/slide-fashion-sale.jpg', url: 'category.html?cat=sale' },
        { t: 'Winter', i: 'snow', d: 'Coats, knits and warm layers for the season', img: 'assets/hero/slide-fashion-winter.jpg', url: 'category.html?cat=autumn' },
        { t: 'Magazine', i: 'book', d: 'Looks, stories and ideas to read', img: 'assets/hero/slide-fashion-magazine.jpg', url: 'category.html?cat=magazine' },
        { t: 'Events', i: 'cal', d: 'Markets, meetups and pop-ups near you', img: 'assets/hero/slide-fashion-events.jpg', url: 'events.html' },
        { t: 'Donations', i: 'gift', d: 'Free pieces, looking for a good home', img: 'assets/hero/slide-fashion-donations.jpg', url: 'donations.html?side=fashion' },
        { t: 'Plans', i: 'gem', d: 'Free, Premium or Luxury', img: 'assets/hero/slide-fashion-plans.jpg', url: 'plans.html', dme: true }
    ];
    // Art & Home shows its own pages in the same cards (same order of roles: new, sale, then the shop's rooms, last the plans).
    var PAGES_ART = [
        { t: 'New Arrivals', i: 'spark', d: 'The latest works, just in from our artists', img: 'assets/hero/slide-art-new.jpg', url: 'category.html?cat=art-new' },
        { t: 'Sale', i: 'sale', d: 'Up to 50% off, for as long as they last', img: 'assets/hero/slide-art-sale.jpg', url: 'category.html?cat=art-sale' },
        { t: 'Interiors', i: 'lamp', d: 'Furniture, light and objects for the home', img: 'assets/hero/slide-art-interiors.jpg', url: 'category.html?cat=interiors' },
        { t: 'Sculpture', i: 'vase', d: 'Works in the round, to walk around', img: 'assets/hero/slide-art-sculpture.jpg', url: 'category.html?cat=sculpture' },
        { t: 'Wall Art', i: 'frame', d: 'Canvas and prints, ready to hang', img: 'assets/hero/slide-art-wall-art.jpg', url: 'category.html?cat=wall-art' },
        { t: 'Donations', i: 'gift', d: 'Free pieces, looking for a good home', img: 'assets/hero/slide-art-donations.jpg', url: 'donations.html?side=art' },
        { t: 'Plans', i: 'gem', d: 'Free, Premium or Luxury', img: 'assets/hero/slide-art-plans.jpg', url: 'plans.html', dme: true }
    ];
    var ICON = {
        spark: '<path d="M11 4l1.7 5.3L18 11l-5.3 1.7L11 18l-1.7-5.3L4 11l5.3-1.7zM18.5 15.5v4M16.5 17.5h4"/>',
        sale: '<path d="M20.5 13.3 13.3 20.5 4 11.2V4h7.2zM8.2 8.2v.1M10.5 14.5l4-4"/>',
        snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.8 4.5 12 6.7l2.2-2.2M9.8 19.5l2.2-2.2 2.2 2.2M4.4 11.2l3-.8-.8-3M19.6 12.8l-3 .8.8 3M19.6 11.2l-3-.8.8-3M4.4 12.8l3 .8-.8 3"/>',
        book: '<path d="M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5zM12 6.5v13.6"/>',
        cal: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7M8 14h2M14 14h2"/>',
        gift: '<path d="M12 12.3 8.3 8.6a2.5 2.5 0 0 1 3.5-3.5l.2.2.2-.2a2.5 2.5 0 0 1 3.5 3.5zM3 14.5h3.5l3 1.5h3.7c1.6 0 1.6 2.3 0 2.3H10M13.9 17.3l4.6-2.3c1.7-.7 2.9 1.2 1.5 2.3L14 21H8.5l-2-1H3"/>',
        gem: '<path d="M7 4.5h10l4 5-9 10.5L3 9.5zM3 9.5h18M9 9.5l3 10.5 3-10.5-3-5z"/>',
        lamp: '<path d="M8.5 4h7l2.5 7H6zM12 11v9.5M8.5 20.5h7"/>',
        vase: '<path d="M8.5 3.5h7M9.8 3.5c0 3-3.8 4-3.8 8.3 0 3.7 2.5 5.9 3.4 8.7h5.2c.9-2.8 3.4-5 3.4-8.7 0-4.3-3.8-5.3-3.8-8.3"/>',
        frame: '<path d="M4 4h16v16H4zM7.5 7.5h9v9h-9z"/>'
    };
    var svg = function (d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var isArt = function () { return document.body && document.body.getAttribute('data-mode') === 'art'; };
    var FLY = window.veroFly || null;
    var reduce = FLY ? FLY.reduce : matchMedia('(prefers-reduced-motion: reduce)').matches;
    var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    var GROW = 700, HOME = 620;

    // The page a card opens, carrying the card's own photo (ph=) so the page's hero is that same photo.
    function dest(p) { return p.url + (p.url.indexOf('?') < 0 ? '?' : '&') + 'ph=' + encodeURIComponent(p.img); }

    // ---- What a card looks like at a distance d from its resting place (1 = one card away) ----
    function look(sd) {
        var d = Math.abs(sd), sgn = sd < 0 ? -1 : 1, sc = 1 - Math.min(d, 1.2) * .16;
        return {
            pull: -sgn * (1 - sc) / 2 * 100,                                 // % of the card: the smaller card keeps its gap to the one before it
            sc: sc,
            px: -Math.max(-1.3, Math.min(1.3, sd)) * 11,                     // the photo drifts in its frame a little slower than the frame
            pz: 1.16 + Math.min(d, 1.3) * .2
        };
    }
    var tCard = function (s) { return 'translate3d(' + s.pull.toFixed(3) + '%,0,0) scale(' + s.sc.toFixed(5) + ')'; };
    var tPic = function (s) { return 'translate3d(' + s.px.toFixed(3) + '%,0,0) scale(' + s.pz.toFixed(5) + ')'; };

    // A tiny, soft copy of a photo and its colour: what the flight shows until the photo itself is decoded.
    var soft = {};
    function softOf(p, im) {
        if (soft[p.img]) return soft[p.img];
        try {
            var a = document.createElement('canvas'), w = 14, h = Math.round(14 * im.naturalHeight / im.naturalWidth);
            var g = function (c, W, H, s) { c.width = W; c.height = H; var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); return x; };
            // halved step by step, then up again a little at a time: a smooth blur without a filter
            var s = im, W = im.naturalWidth, H = im.naturalHeight;
            while (W > w * 2.2) { W = Math.round(W / 2); H = Math.round(H / 2); var n = document.createElement('canvas'); g(n, W, H, s); s = n; }
            var x = g(a, w, h, s), px = x.getImageData(0, 0, w, h).data, c = [0, 0, 0];
            for (var i = 0; i < px.length; i += 4) { c[0] += px[i]; c[1] += px[i + 1]; c[2] += px[i + 2]; }
            c = c.map(function (v) { return Math.round(v / (px.length / 4)); });
            var u = document.createElement('canvas'); g(u, w * 3, h * 3, a);
            return (soft[p.img] = { lq: u.toDataURL('image/jpeg', .7), c: 'rgb(' + c.join(',') + ')', ar: im.naturalWidth / im.naturalHeight });
        } catch (e) { return null; }
    }

    window.VeroPageSlider = function (el) {
        if (!el) return;
        var PAGES = (isArt() ? PAGES_ART : PAGES_FASHION).slice();
        el.classList.add('pgs');
        el.innerHTML = '<div class="pgs-h"><h2>Explore</h2><button type="button" class="pgs-find" aria-label="Search">' + svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', 1.5) + '</button></div>' +
            '<div class="pgs-rail" role="list">' + PAGES.map(function (p, i) {
                return '<a class="pgs-c" role="listitem" data-i="' + i + '" draggable="false"><span class="pgs-pic"><img alt="" decoding="async" draggable="false"></span>' +
                    '<span class="pgs-w"></span><span class="pgs-go" aria-hidden="true">' + svg('<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>', 1.7) + '</span></a>';
            }).join('') + '</div>';
        var rail = el.querySelector('.pgs-rail');
        var cards = [].slice.call(el.querySelectorAll('.pgs-c')).map(function (c) {
            return { el: c, pic: c.querySelector('.pgs-pic'), img: c.querySelector('img'), w: c.querySelector('.pgs-w') };
        });
        el.querySelector('.pgs-find').addEventListener('click', function () { if (window.veroOpenSearchPage) window.veroOpenSearchPage(); });
        var cur = -1, want = 0, opening = false;

        // ---- The photos ------------------------------------------------------------
        var warm = false;                                                    // fetched when the slider is a couple of screens away
        function fill() {
            cards.forEach(function (c, i) {
                var p = PAGES[i];
                c.el.setAttribute('href', dest(p)); c.el.setAttribute('aria-label', p.t + ': ' + p.d);
                c.w.innerHTML = svg(ICON[p.i], 1.2) + '<b>' + p.t + '</b><small>' + p.d + '</small>';
                var m = c.el.querySelector('.pgs-dme');
                if (p.dme && !m) { m = document.createElement('span'); m.className = 'pgs-dme'; m.setAttribute('aria-hidden', 'true'); c.el.appendChild(m); }
                if (!p.dme && m) m.remove();
                if (warm) load(i);
            });
        }
        function load(i) {
            var c = cards[i], p = PAGES[i];
            if (c.img.getAttribute('src') === p.img && soft[p.img]) return;
            var n = new Image(); n.src = p.img;
            // shown only once decoded: a photo never paints in halves, and a switch of mode never shows an empty card
            (n.decode ? n.decode() : new Promise(function (r) { n.onload = r; })).catch(function () {}).then(function () {
                if (PAGES[i] !== p) return;
                c.img.src = p.img; c.el.classList.add('has');
                var s = softOf(p, n);
                if (s) c.el.style.setProperty('--pc', s.c);
            });
        }
        function warmUp() { if (warm) return; warm = true; var o = cur < 0 ? 0 : cur; cards.map(function (_, i) { return i; }).sort(function (a, b) { return Math.abs(a - o) - Math.abs(b - o); }).forEach(load); }

        // ---- The motion of a swipe ---------------------------------------------------
        var CW = 1, GAP = 8, RW = 1, REST = 0, CX = [], anims = [], native = 'ViewTimeline' in window && 'animate' in el;
        function geo() {
            RW = rail.clientWidth || 1; CW = cards[0].el.offsetWidth || 1; GAP = parseFloat(getComputedStyle(rail).columnGap) || 0;
            REST = (parseFloat(getComputedStyle(rail).paddingLeft) || 0) + CW / 2;       // the middle of the card at rest: by the starting edge on a phone, in the middle on a wide screen
            cards.forEach(function (c, i) { CX[i] = c.el.offsetLeft + CW / 2; });
        }
        function bind() {
            anims.forEach(function (a) { a.cancel(); }); anims = [];
            if (!native) return frame();
            var N = 60, A = [], B = [], half = (RW + CW) / 2 / (CW + GAP), off = (RW / 2 - REST) / (CW + GAP);
            // (one step falls exactly on the resting place, so the card at rest is at its full size, on whole pixels)
            for (var k = 0, T = [(1 + off / half) / 2]; k <= N; k++) T.push(k / N);
            T.sort(function (a, b) { return a - b; }).forEach(function (t) {
                var s = look(half * (1 - 2 * t) + off);
                A.push({ offset: t, transform: tCard(s) }); B.push({ offset: t, transform: tPic(s) });
            });
            try {
                cards.forEach(function (c) {
                    var o = { timeline: new ViewTimeline({ subject: c.el, axis: 'inline' }), fill: 'both', easing: 'linear', rangeStart: 'cover 0%', rangeEnd: 'cover 100%' };
                    anims.push(c.el.animate(A, o), c.pic.animate(B, o));
                });
            } catch (e) { anims.forEach(function (a) { a.cancel(); }); anims = []; native = false; frame(); }
        }
        function best() { var mid = rail.scrollLeft + REST, b = 0, bd = 1e9; CX.forEach(function (x, i) { var d = Math.abs(x - mid); if (d < bd) { bd = d; b = i; } }); return b; }
        var raf = 0;
        function ask() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; frame(); }); }
        function frame() {
            if (opening) return;
            if (!native) {
                var mid = rail.scrollLeft + REST;
                cards.forEach(function (c, i) {
                    var s = look((CX[i] - mid) / (CW + GAP));
                    c.el.style.transform = tCard(s); c.pic.style.transform = tPic(s);
                });
            }
            setCap(best());
        }
        rail.addEventListener('scroll', ask, { passive: true });
        var rw0 = 0;
        window.addEventListener('resize', function () { if (rail.clientWidth === rw0 || !rail.clientWidth) return; rw0 = rail.clientWidth; geo(); bind(); setCap(best()); });

        // ---- The card in front --------------------------------------------------------
        // It gets its arrow at once; the pieces under the slider follow once it has arrived.
        var capT = 0;
        function commit() {
            var i = want, p = PAGES[i], changed = i !== cur; cur = i; front(i);
            if (changed) { window.__pgsCur = p.url; try { window.dispatchEvent(new CustomEvent('vero:page', { detail: { i: i, url: p.url, t: p.t } })); } catch (e) {} }
            ready();
        }
        function front(i) { cards.forEach(function (c, k) { c.el.classList.toggle('on', k === i); }); }
        function setCap(i) {
            var first = cur < 0; if (!first && i === want) return;
            want = i; clearTimeout(capT);
            if (first || reduce) return commit();
            front(i); capT = setTimeout(commit, 220);
        }

        // The page in front is made ready while the slide rests: the app's frame asks for its latest
        // version, a browser fetches it.
        var readyT = 0, asked = {};
        function ready() {
            clearTimeout(readyT);
            readyT = setTimeout(function () {
                if (!near || cur < 0) return;
                var u = dest(PAGES[cur]); if (asked[u]) return; asked[u] = 1;
                try { if (framed && window.parent.__pfPeek) return void window.parent.__pfPeek(u); } catch (e) {}
                if (framed) return;
                var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l);
            }, 450);
        }

        // ---- Coming into view ------------------------------------------------------------
        // The cards rise into their places from a slight zoom, the one in front first.
        var near = false, seen = !!window.__veroReturn || reduce || !('IntersectionObserver' in window);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; if (near) { warmUp(); ready(); } }, { rootMargin: '1600px 0px' }).observe(el);
            if (!seen) {
                var io = new IntersectionObserver(function (es) {
                    if (!es.some(function (e) { return e.isIntersecting; })) return;
                    io.disconnect(); if (seen) return; seen = true;
                    var at = best();
                    cards.forEach(function (c, i) {
                        var d = i - at; if (Math.abs(d) > 1) return;
                        c.el.animate([{ translate: d * 12 + '% ' + (34 + 22 * Math.abs(d)) + 'px', scale: 1.1 + .06 * Math.abs(d) }, { translate: '0 0', scale: 1 }],
                            { duration: 1100, delay: 70 * Math.abs(d), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
                    });
                }, { threshold: .22 });
                io.observe(el);
            }
        } else { near = true; warmUp(); }

        // ---- Opening ------------------------------------------------------------------------
        function center(i) { return CX[i] - REST; }
        function flight(c, p) {                                                     // where the card and its photo are now
            var ar = c.img.naturalWidth ? c.img.naturalWidth / c.img.naturalHeight : .5625;
            var b = FLY.rect(c.el), rad = parseFloat(getComputedStyle(c.el).borderTopLeftRadius) || 0;       // (its round corners, as large as they are drawn)
            return { ar: ar, at: { box: b, pic: FLY.picOf(c.img, ar), r: rad * b[2] / (c.el.offsetWidth || b[2]) } };
        }
        // Made on the finger's touch, so it is decoded by the time the tap lands.
        var pre = null;
        function prepare(i) {
            var c = cards[i], p = PAGES[i]; if (!FLY || reduce || !c.img.naturalWidth || (pre && pre.p === p)) return;
            var s = softOf(p, c.img) || {}, ar = c.img.naturalWidth / c.img.naturalHeight;
            pre = { p: p, ar: ar, s: s, L: FLY.layer({ img: p.img, ar: ar, c: s.c, lq: s.lq }) };
            pre.ok = pre.L.img.decode ? pre.L.img.decode().catch(function () {}) : Promise.resolve();
        }
        rail.addEventListener('pointerdown', function (e) { var c = e.target.closest('.pgs-c'); if (c && +c.dataset.i === cur && !opening) prepare(cur); }, { passive: true });
        function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
        // The card's words stay a moment over the photo that takes off, and fade there.
        function lift(c) {
            var b = c.el.getBoundingClientRect(), w = document.createElement('div'); w.className = 'pgs-lift'; w.setAttribute('aria-hidden', 'true');
            w.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px;';
            w.appendChild(c.w.cloneNode(true)); document.documentElement.appendChild(w);
            w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease', fill: 'forwards' }).onfinish = function () { w.remove(); };
        }
        // The others step aside; the same the other way round when the photo comes home.
        function aside(i, back) {
            var out = [];
            cards.forEach(function (c, k) {
                if (k === i || Math.abs(k - i) > 2) return;
                var f = [{ translate: '0 0', opacity: 1 }, { translate: (k < i ? -34 : 34) + 'vw 0', opacity: 0 }]; f[0].opacity = getComputedStyle(c.el).opacity;
                out.push(c.el.animate(back ? f.reverse() : f, { duration: back ? HOME : GROW * .8, easing: back ? 'cubic-bezier(.2,.7,.2,1)' : 'cubic-bezier(.5,0,.2,1)', fill: back ? 'none' : 'forwards' }));
            });
            return out;
        }
        var moved = [], live = null;
        function open(i) {
            if (opening) return;
            var c = cards[i], p = PAGES[i], u = dest(p);
            if (!FLY || reduce || !c.img.naturalWidth) { keepPlace(i); location.href = u; return; }
            prepare(i); opening = true;
            var k = pre; pre = null;
            Promise.race([k.ok, wait(160)]).then(function () {
                var L = live = k.L; L.set(flight(c, p).at);
                L.el.style.pointerEvents = 'auto'; L.el.style.touchAction = 'none';
                document.documentElement.appendChild(L.el);
                lift(c); c.el.classList.add('gone', 'bare');
                document.documentElement.classList.add('pgs-opening');
                moved = aside(i, false);
                keepPlace(i);
                // The page starts loading at once in the app (behind this one); in a browser, as the photo lands.
                FLY.put('pgs_open', { img: p.img, ar: k.ar, c: k.s.c, lq: k.s.lq, S: L.S, url: p.url, t: Date.now(), dur: GROW });
                L.to(L.full(), GROW, [.5, 0, .1, 1]);
                if (framed) requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () { location.href = u; }, 30); }); }); else setTimeout(function () { leave(p, u); }, GROW - 30);
                setTimeout(function () { if (opening && live === L && document.visibilityState === 'visible') reset(); }, 14000);    // the page never came (no network): the slider is back
            });
        }
        // Pages that only live in the app's frame (events.html) are opened in it directly, not by way of an empty page.
        function leave(p, u) { location.href = /^events\.html/.test(p.url) ? 'phone-frame.html#page=' + encodeURIComponent(u) : u; }
        function keepPlace(i) { var s = soft[PAGES[i].img] || {}; if (FLY) FLY.put('pgs_from', { i: i, img: PAGES[i].img, y: Math.round(window.scrollY), lq: s.lq }); }
        function reset() {
            opening = false; pre = null;
            moved.forEach(function (a) { a.cancel(); }); moved = [];
            if (live) { live.remove(); live = null; }
            cards.forEach(function (c) { c.el.classList.remove('gone', 'bare'); });
            document.documentElement.classList.remove('pgs-opening');
            geo(); frame();
        }

        // ---- Home again ------------------------------------------------------------------------
        function jump(i) { rail.style.scrollSnapType = 'none'; rail.scrollLeft = center(i); rail.style.scrollSnapType = ''; want = i; clearTimeout(capT); commit(); }
        function find(img) { for (var i = 0; i < PAGES.length; i++) if (PAGES[i].img === img) return i; return -1; }
        // The photo is where the page left had it (L, or made here); it flies into its card.
        function flyHome(bk, L) {
            var i = bk ? find(bk.img) : -1, c = cards[i];
            if (!bk || !FLY || reduce) { if (L) L.remove(); return; }
            if (!L) { L = FLY.layer(bk); L.set({ box: bk.box, pic: bk.pic }); document.documentElement.appendChild(L.el); }
            var r = c && c.el.getBoundingClientRect();
            if (!c || r.bottom < 40 || r.top > innerHeight - 40) { L.fade(320); return; }          // its card is not on the screen: it clears
            live = L; opening = true;
            if (i !== cur) jump(i);
            c.el.classList.add('gone', 'bare');                                                    // (its words come back once the photo is home)
            var hold = aside(i, true); hold.forEach(function (a) { a.pause(); });
            var ok = Promise.all([started(), c.img.naturalWidth ? 0 : Promise.race([wait(700), new Promise(function (y) { c.img.addEventListener('load', y, { once: true }); })])]);
            ok.then(function () { return new Promise(function (y) { requestAnimationFrame(function () { requestAnimationFrame(y); }); }); }).then(function () {
                if (live !== L) return;
                hold.forEach(function (a) { a.play(); });
                L.to(flight(c, PAGES[i]).at, HOME, [.4, 0, .1, 1], function () {
                    c.el.classList.remove('gone');
                    requestAnimationFrame(function () { requestAnimationFrame(function () { L.remove(); if (live === L) live = null; opening = false; c.el.classList.remove('bare'); frame(); }); });
                });
            });
        }
        // The home page is on the screen (the page left has gone from over it).
        function started() {
            return Promise.race([wait(1500), new Promise(function (y) {
                if (framed) return addEventListener('vero:shown', y, { once: true });
                var vt = window.__pgsVT; if (vt && vt.finished) vt.finished.then(y, y); else setTimeout(y, 60);
            })]);
        }
        window.addEventListener('pageshow', function (e) {
            if (!e.persisted) return;
            reset();
            var bk = FLY && FLY.get('pgs_back');
            flyHome(bk && Date.now() - bk.t < 9000 ? bk : null, null);
        });

        // ---- Touch -----------------------------------------------------------------------------
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.pgs-c'); if (!c || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault(); e.stopPropagation();
            if (opening) return;
            var i = +c.dataset.i;
            if (i !== best()) rail.scrollTo({ left: center(i), behavior: reduce ? 'auto' : 'smooth' });
            else open(i);
        });

        // Clothing / Art switch: the same seven cards take the other mode's pages.
        function refresh() {
            var src = isArt() ? PAGES_ART : PAGES_FASHION;
            if (PAGES[0] === src[0]) return;
            PAGES = src.slice(); fill();
            var i = cur < 0 ? 0 : cur; cur = -1; want = i; commit();
        }
        try { new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] }); } catch (e) {}

        fill(); rw0 = rail.clientWidth; geo(); bind();
        // Loaded anew on the way back: the same slide in front, the page where it was, the photo flying in.
        var from = window.__veroReturn && FLY ? FLY.get('pgs_from', true) : null, at = from ? find(from.img) : -1;
        if (at >= 0) {
            // its photo is there from the first frame: a tiny copy of it at once, the photo itself as soon as the cache gives it
            var fc = cards[at];
            if (from.lq) fc.el.style.setProperty('--ph', 'url(' + from.lq + ')');
            fc.img.decoding = 'sync'; fc.img.src = PAGES[at].img; fc.el.classList.add('has', 'now');
            warmUp(); jump(at);
        } else {
            frame();
            if (!reduce && !window.__pgsHome && !window.__veroReturn && 'IntersectionObserver' in window) {      // the first time they are seen, the cards come in from the side
                rail.classList.add('lv-wait');
                var seen = new IntersectionObserver(function (en) {
                    if (!en[en.length - 1].isIntersecting) return;
                    seen.disconnect(); rail.classList.remove('lv-wait'); rail.classList.add('lv-go');
                    setTimeout(function () { rail.classList.remove('lv-go'); }, 900);
                }, { threshold: .35 });
                seen.observe(rail);
            }
        }
        if (window.__pgsHome) {
            var hl = window.__pgsHome, bk = FLY.get('pgs_back'); window.__pgsHome = null;
            var go = function () { if (from && from.y != null && Math.abs(scrollY - from.y) > 2) scrollTo({ top: from.y, behavior: 'instant' }); flyHome(bk, hl); };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
        }
    };
})();
