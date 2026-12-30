/* ------------------------------------------------------------------
   moravchick — the pages slider (home): Women, Men, Winter, Donations…
   each as its page's photo, the one in the middle large, its neighbours smaller
   at the sides behind frosted glass, on the same bottom line; the page's name in
   large type over the photo's corner, a line about it on the photo's foot. One slide is four rows that
   come out of the screen's left edge, a page on each.

   Swiping: the sizes, the glass and the drift of the photos are tied to the
   rail's own scroll (a ViewTimeline), so the browser moves them with the finger
   without waiting for a script. Browsers without it get the same from a frame loop.

   Tapping the photo in the middle opens its page: that very photo flies from the
   card to the whole screen and lands on the page's hero (assets/page-handoff.js,
   veroFly); Back flies it home into its card.
   Styles: assets/page-slider.css.     VeroPageSlider(el)

   The event cards (assets/event-cal.js) are the same cards and move the same way: veroSlide, below.
------------------------------------------------------------------ */
(function () {
    'use strict';
    // Clothing: the genders, the collection, the magazine, Donations, then one slide of four rows (a page on each).
    var PAGES_FASHION = [
        { t: 'Women', e: 'For her', d: 'Timeless elegance and modern style.', img: 'assets/hero/slide-gender-women.jpg?v=2', url: 'category.html?cat=women' },
        { t: 'Men', e: 'For him', d: 'Tailoring, denim and outerwear.', img: 'assets/hero/slide-gender-men.jpg?v=2', url: 'category.html?cat=men' },
        { t: 'Unisex', e: 'For everyone', d: 'Easy shapes in quiet colours, made to be shared.', img: 'assets/hero/slide-gender-unisex.jpg?v=2', url: 'category.html?cat=unisex' },
        { t: 'Kids', e: 'For the little ones', d: 'Soft, sturdy and ready to play.', img: 'assets/hero/slide-gender-kids.jpg?v=2', url: 'category.html?cat=kids' },
        { t: 'Winter', e: 'The season', d: 'Heavy knits, wool coats and deep, quiet tones.', img: 'assets/hero/slide-fashion-winter.jpg?v=2', url: 'category.html?cat=autumn' },
        { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and the pieces behind them.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=fashion' },
        { t: 'Donations', e: 'Free to a good home', d: 'Good clothes, given away for free.', img: 'assets/hero/slide-fashion-donations.jpg?v=2', url: 'donations.html?side=fashion' },
        { t: 'Explore', e: 'In the shop', img: 'bars', url: 'category.html?cat=sale', bars: [
            { t: 'Sale', e: 'Up to 50% off', d: 'Marked-down pieces across the shop.', img: 'assets/hero/slide-fashion-sale.jpg?v=2', url: 'category.html?cat=sale' },
            { t: 'New Arrivals', e: 'Just in', d: 'The latest pieces from our sellers.', img: 'assets/hero/slide-fashion-new.jpg?v=2', url: 'category.html?cat=new' },
            { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and their pieces.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=fashion' },
            { t: 'Plans', e: 'Free · Premium · Luxury', d: 'Choose the plan that suits you.', img: 'assets/hero/slide-fashion-plans.jpg', url: 'plans.html', dme: true }
        ] }
    ];
    // Art & Home: its three kinds of pieces, the magazine, then all the rest as the slide of rows.
    var PAGES_ART = [
        { t: 'Wall Art', e: 'Canvas & prints', d: 'Paintings, prints and framed pieces.', img: 'assets/hero/slide-art-wall-art.jpg?v=2', url: 'category.html?cat=wall-art' },
        { t: 'Sculpture', e: 'In the round', d: 'Carved, cast and hand-built pieces.', img: 'assets/hero/slide-art-sculpture.jpg?v=2', url: 'category.html?cat=sculpture' },
        { t: 'Interiors', e: 'The collection', d: 'Lighting, furniture and objects for the home.', img: 'assets/hero/slide-art-interiors.jpg?v=2', url: 'category.html?cat=interiors' },
        { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and the pieces behind them.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=art' },
        { t: 'Explore', e: 'In the shop', img: 'bars', url: 'category.html?cat=art-sale', bars: [
            { t: 'Sale', e: 'Up to 50% off', d: 'Marked-down art and home pieces.', img: 'assets/hero/slide-art-sale.jpg', url: 'category.html?cat=art-sale' },
            { t: 'New Arrivals', e: 'Just in', d: 'The latest art and home pieces.', img: 'assets/hero/slide-art-new.jpg', url: 'category.html?cat=art-new' },
            { t: 'Donations', e: 'Free to a good home', d: 'Good pieces, given away for free.', img: 'assets/hero/slide-art-donations.jpg', url: 'donations.html?side=art' },
            { t: 'Plans', e: 'Free · Premium · Luxury', d: 'Choose the plan that suits you.', img: 'assets/hero/slide-art-plans.jpg', url: 'plans.html', dme: true }
        ] }
    ];
    var isArt = function () { return document.body && document.body.getAttribute('data-mode') === 'art'; };
    var FLY = window.veroFly || null;
    var reduce = FLY ? FLY.reduce : matchMedia('(prefers-reduced-motion: reduce)').matches;
    var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    var GROW = 1050, HOME = 760, DIVE = 1.36,     // DIVE: how far into the photo the way in goes
        INTO = [.5, 0, .28, .94], OUT = [.45, 0, .1, 1];

    // The page a card opens, carrying the card's own photo (ph=) so the page's hero is that same photo.
    function dest(p) { return p.url + (p.url.indexOf('?') < 0 ? '?' : '&') + 'ph=' + encodeURIComponent(p.img); }

    // ---- What a card looks like at a distance d from the middle (1 = one card away) ----
    function look(sd) {
        var d = Math.abs(sd), sgn = sd < 0 ? -1 : 1, sc = 1 - Math.min(d, 1.2) * .24;
        var fr = Math.max(0, Math.min(1, (d - .12) / .6));
        return {
            pull: -sgn * (1 - sc) / 2 * 100,                                 // % of the card: the shrunk photo keeps its gap to the one before it
            sc: sc,
            op: 1 - Math.min(d, 1) * .12,
            glass: fr * fr * (3 - 2 * fr),
            px: -Math.max(-1.3, Math.min(1.3, sd)) * 13,                     // the photo drifts in its frame a little slower than the frame
            pz: 1.16 + Math.min(d, 1.3) * .3
        };
    }
    var tCard = function (s) { return 'translate3d(' + s.pull.toFixed(3) + '%,0,0) scale(' + s.sc.toFixed(5) + ')'; };
    var tPic = function (s) { return 'translate3d(' + s.px.toFixed(3) + '%,0,0) scale(' + s.pz.toFixed(5) + ')'; };

    // A small, soft copy of a photo (the frosted look), and a tiny one with its colour for the flight.
    var soft = {};
    function softOf(p, im) {
        if (soft[p.img]) return soft[p.img];
        try {
            var a = document.createElement('canvas'), b = document.createElement('canvas'), w = 14, h = Math.round(14 * im.naturalHeight / im.naturalWidth);
            var g = function (c, W, H, s) { c.width = W; c.height = H; var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); return x; };
            // halved step by step, then up again a little at a time: a smooth blur without a filter
            var s = im, W = im.naturalWidth, H = im.naturalHeight;
            while (W > w * 2.2) { W = Math.round(W / 2); H = Math.round(H / 2); var n = document.createElement('canvas'); g(n, W, H, s); s = n; }
            var x = g(a, w, h, s), px = x.getImageData(0, 0, w, h).data, c = [0, 0, 0];
            for (var i = 0; i < px.length; i += 4) { c[0] += px[i]; c[1] += px[i + 1]; c[2] += px[i + 2]; }
            c = c.map(function (v) { return Math.round(v / (px.length / 4)); });
            var u = document.createElement('canvas'); g(u, w * 3, h * 3, a); g(b, w * 9, h * 9, u);
            return (soft[p.img] = { el: b, lq: u.toDataURL('image/jpeg', .7), c: 'rgb(' + c.join(',') + ')', ar: im.naturalWidth / im.naturalHeight });
        } catch (e) { return null; }
    }

    // ---- A card on its rail: { el, img, ph, pic, soft, frost, words }, words = what is written on the photo ----
    var native = 'ViewTimeline' in window && 'animate' in document.documentElement;
    // Every look on the way across a rail RW wide, for cards CW wide with GAP between them.
    function frames(RW, CW, GAP) {
        var N = 48, half = (RW + CW) / 2 / (CW + GAP), F = { D: [], A: [], B: [], C: [], P: [], W: [] };
        for (var k = 0; k <= N; k++) {
            var s = look(F.D[k] = half * (1 - 2 * k / N));
            F.A.push({ transform: tCard(s), opacity: s.op }); F.B.push({ transform: tPic(s) }); F.C.push({ opacity: s.glass }); F.P.push({ opacity: under(s) }); F.W.push({ opacity: words(s) });
        }
        return F;
    }
    function words(s) { return Math.max(0, 1 - s.glass * 1.8); }             // gone before the glass is there
    function under(s) { return s.glass > .97 ? 0 : 1; }                      // the photo goes once its soft copy covers it: it would show as a thin line round it
    // The card's looks tied to the rail's scroll; beside(sd) dims it further.
    function tie(c, F, beside) {
        var o = { timeline: new ViewTimeline({ subject: c.el, axis: 'inline' }), fill: 'both', easing: 'linear', rangeStart: 'cover 0%', rangeEnd: 'cover 100%' };
        return [c.el.animate(beside ? F.A.map(function (f, k) { return { transform: f.transform, opacity: f.opacity * beside(F.D[k]) }; }) : F.A, o),
            c.pic.animate(F.B, o), c.soft.animate(F.C, o), c.frost.animate(F.C, o), c.ph.animate(F.P, o), c.words.animate(F.W, o)];
    }
    // The same for one moment, where there are no timelines.
    function set(c, sd, dim) {
        var s = look(sd);
        c.el.style.transform = tCard(s); c.el.style.opacity = s.op * (dim == null ? 1 : dim); c.pic.style.transform = tPic(s); c.soft.style.opacity = c.frost.style.opacity = s.glass; c.ph.style.opacity = under(s); c.words.style.opacity = words(s);
    }
    // Shown only once decoded: a photo never paints in halves, and a switch of mode never shows an empty card.
    function show(c, src, still) {
        var n = new Image(); n.src = src;
        (n.decode ? n.decode() : new Promise(function (r) { n.onload = r; })).catch(function () {}).then(function () {
            if (still && !still()) return;
            c.img.src = src; c.el.classList.add('has');
            var s = softOf({ img: src }, n);
            c.el.classList.toggle('bare', !s);                               // (no soft copy: the photo stays)
            if (s) { c.soft.width = s.el.width; c.soft.height = s.el.height; c.soft.getContext('2d').drawImage(s.el, 0, 0); c.el.style.setProperty('--pc', s.c); }
        });
    }
    // The first time on the screen the cards rise into their places from a slight zoom, the middle one (at) first.
    function rise(cards, at) {
        cards.forEach(function (c, i) {
            var d = i - at; if (Math.abs(d) > 1) return;
            c.el.animate([{ translate: d * 12 + '% ' + (34 + 22 * Math.abs(d)) + 'px', scale: 1.1 + .06 * Math.abs(d) }, { translate: '0 0', scale: 1 }],
                { duration: 1100, delay: 70 * Math.abs(d), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
            // ...and the photo inside settles more slowly than its frame (a parallax).
            if (c.img) c.img.animate([{ scale: 1.34, translate: '0 -7%' }, { scale: 1, translate: '0 0' }], { duration: 1700, delay: 70 * Math.abs(d), easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        });
    }
    // To a card at the side. The snapping rests until it is there: it would aim at the card where it stands now,
    // pulled in and smaller, and stop beside the middle.
    function glider(rail) {
        var t = 0;
        function on() { clearTimeout(t); rail.style.scrollSnapType = ''; rail.removeEventListener('scrollend', on); }
        rail.addEventListener('touchstart', on, { passive: true });
        return {
            to: function (x) { on(); rail.style.scrollSnapType = 'none'; rail.addEventListener('scrollend', on); t = setTimeout(on, 1100); rail.scrollTo({ left: x, behavior: 'smooth' }); },
            jump: function (x) { on(); rail.style.scrollSnapType = 'none'; rail.scrollLeft = x; rail.style.scrollSnapType = ''; }
        };
    }
    var INNER = '<span class="pgs-pic"><span class="pgs-ph"><img alt="" decoding="async" draggable="false"></span><canvas class="pgs-soft" width="1" height="1"></canvas></span><span class="pgs-frost" aria-hidden="true"></span><span class="pgs-d"></span>';
    function parts(el) {
        var q = function (s) { return el.querySelector(s); };
        return { el: el, pic: q('.pgs-pic'), ph: q('.pgs-ph'), img: q('img'), soft: q('.pgs-soft'), frost: q('.pgs-frost'), words: q('.pgs-d') };
    }
    window.veroSlide = { native: native, inner: INNER, parts: parts, frames: frames, tie: tie, set: set, show: show, rise: rise, glider: glider };

    window.VeroPageSlider = function (el) {
        if (!el) return;
        var PAGES = (isArt() ? PAGES_ART : PAGES_FASHION).slice();
        function photos(l) { return l.filter(function (p) { return !p.bars; }).length; }
        el.classList.add('pgs');
        el.innerHTML = '<div class="pgs-cap" aria-hidden="true"><span class="pgs-e"></span><b class="pgs-t"></b></div>' +
            '<div class="pgs-rail" role="list">' + PAGES_FASHION.concat(PAGES_ART).slice(0, Math.max(photos(PAGES_FASHION), photos(PAGES_ART))).map(function (p, i) {
                return '<a class="pgs-c" role="listitem" data-i="' + i + '" draggable="false">' + INNER + '</a>';
            }).join('') + '</div>' +
            '<div class="pgs-foot"><span class="pgs-n"></span><button type="button" class="pgs-go"></button></div>';
        var $ = function (s) { return el.querySelector(s); };
        var rail = $('.pgs-rail'), cap = $('.pgs-cap'), num = $('.pgs-n'), goBtn = $('.pgs-go');
        var ALL = [].slice.call(el.querySelectorAll('.pgs-c')).map(parts);
        // The slide of rows: a link on each. It does not come in from the side: its place in the rail is empty, and
        // as soon as the slide before it is crossed the bars rise in the middle of the screen, one after the other (lift).
        function barsCard(p) {
            if (p.card) return p.card;
            var d = document.createElement('div'); d.className = 'pgs-c pgs-bars'; d.setAttribute('role', 'listitem'); d.setAttribute('aria-label', p.t);
            d.innerHTML = '<div class="pgs-rise">' + p.bars.map(function (q, k) {
                return '<a class="pgs-bar" style="--k:' + k + ';--n:' + (p.bars.length - k) + '" data-k="' + k + '" draggable="false" href="' + dest(q).replace(/&/g, '&amp;') + '">' + (q.dme ? '<i class="pgs-dme" aria-hidden="true"></i>' : '') + '<span><small>' + q.e + '</small><b>' + q.t + '</b><u>' + q.d + '</u></span><em aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12h17M14 6l6 6-6 6"/></svg></em></a>';
            }).join('') + '</div>';
            return (p.card = { el: d, rise: d.firstChild });
        }
        // The cards in use, in the mode's order: a photo card for every page, the bars where they stand.
        var cards;
        function deal() {
            var n = 0;
            cards = PAGES.map(function (p) { return p.bars ? barsCard(p) : ALL[n++]; });
            rail.textContent = '';
            cards.forEach(function (c, i) { c.el.dataset.i = i; rail.appendChild(c.el); });
        }
        deal();
        var cur = -1, want = 0, opening = false;

        // ---- The photos ------------------------------------------------------------
        var warm = false;                                                    // fetched when the slider is a couple of screens away
        function fill() {
            cards.forEach(function (c, i) {
                var p = PAGES[i]; if (p.bars) return;
                c.el.setAttribute('href', dest(p)); c.el.setAttribute('aria-label', p.t + (p.d ? '. ' + p.d : ''));
                c.words.textContent = p.d || ''; c.words.hidden = !p.d; c.words.classList.add('pgs-ink');
                var m = c.el.querySelector('.pgs-dme');
                if (p.dme && !m) { m = document.createElement('span'); m.className = 'pgs-dme'; m.setAttribute('aria-hidden', 'true'); c.el.appendChild(m); }
                if (!p.dme && m) m.remove();
                if (warm) load(i);
            });
        }
        function load(i) {
            var c = cards[i], p = PAGES[i]; if (p.bars) return;
            if (c.img.getAttribute('src') === p.img && c.soft.width > 1) return;
            show(c, p.img, function () { return PAGES[i] === p; });
        }
        function warmUp() { if (warm) return; warm = true; var o = cur < 0 ? 0 : cur; cards.map(function (_, i) { return i; }).sort(function (a, b) { return Math.abs(a - o) - Math.abs(b - o); }).forEach(load); }

        // ---- The motion of a swipe ---------------------------------------------------
        var CW = 1, GAP = 8, RW = 1, CX = [], anims = [], tied = native;
        function geo() {
            RW = rail.clientWidth || 1; CW = cards[0].el.offsetWidth || 1; GAP = parseFloat(getComputedStyle(rail).columnGap) || 0;
            CX = cards.map(function (c) { return c.el.offsetLeft + CW / 2; });
        }
        // The slides beside the bars fade out as the bars come to the middle, and in again as they leave it.
        function beside(i, sd) {
            var b = PAGES.findIndex(function (p) { return p.bars; }), side = i - b;
            return b < 0 || Math.abs(side) !== 1 ? 1 : Math.max(0, Math.min(1, (.94 - side * sd) / .4));
        }
        function bind() {
            anims.forEach(function (a) { a.cancel(); }); anims = [];
            if (!tied) return frame();
            var F = frames(RW, CW, GAP);
            try {
                cards.forEach(function (c, i) {
                    // the bars keep to the middle of the screen while the rail moves under them
                    if (c.rise) {
                        var at = center(i), end = rail.scrollWidth - RW;
                        return anims.push(c.rise.animate([{ transform: 'translateX(' + -at + 'px)' }, { transform: 'translateX(' + (end - at) + 'px)' }], { timeline: new ScrollTimeline({ source: rail, axis: 'x' }), fill: 'both', easing: 'linear' }));
                    }
                    anims = anims.concat(tie(c, F, function (sd) { return beside(i, sd); }));
                });
            } catch (e) { anims.forEach(function (a) { a.cancel(); }); anims = []; tied = false; frame(); }
        }
        function best() { var mid = rail.scrollLeft + RW / 2, b = 0, bd = 1e9; CX.forEach(function (x, i) { var d = Math.abs(x - mid); if (d < bd) { bd = d; b = i; } }); return b; }
        var raf = 0;
        function ask() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; frame(); }); }
        function frame() {
            if (opening) return;
            if (!tied) {
                var mid = rail.scrollLeft + RW / 2;
                cards.forEach(function (c, i) {
                    if (c.rise) return;
                    var sd = (CX[i] - mid) / (CW + GAP); set(c, sd, beside(i, sd));
                });
            }
            var b = best(); lift(b); setCap(b);
        }
        // The bars go up when their place is the nearest to the middle, and down again when it no longer is.
        function lift(i, now) {
            cards.forEach(function (c, k) {
                if (!c.rise || c.el.classList.contains('up') === (k === i)) return;
                c.el.classList.toggle('now', !!now || reduce); c.el.classList.toggle('up', k === i);
                if (k === i) el.classList.add('at-bars');       // the words go at once; they come back with the next slide's name (name)
            });
        }
        rail.addEventListener('scroll', ask, { passive: true });
        var rw0 = 0;
        window.addEventListener('resize', function () { if (rail.clientWidth === rw0 || !rail.clientWidth) return; rw0 = rail.clientWidth; geo(); bind(); setCap(best()); });

        // ---- The name, the counter, the link -------------------------------------------
        // The new name is there as soon as its slide is the nearest to the middle (name), so it arrives with the photo;
        // what follows the page (the pieces under the slider, making it ready) waits until the slider rests (commit).
        var capT = 0, due = false;
        function name(still) {
            var p = PAGES[want], t = $('.pgs-t');
            el.classList.toggle('at-bars', !!p.bars);
            if (p.bars && t.textContent) return;                             // over the bars the words fade out as they are
            $('.pgs-e').textContent = p.e; t.textContent = p.t;
            num.textContent = String(want + 1).padStart(2, '0') + ' / ' + String(PAGES.length).padStart(2, '0');
            goBtn.textContent = p.t + ' \u2192';
            if (!still && !reduce && t.animate) [$('.pgs-e'), t, num, goBtn].forEach(function (n) { n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); });
        }
        function commit() {
            var i = want, p = PAGES[i], changed = i !== cur; cur = i; due = false;
            cards.forEach(function (c, k) { c.el.classList.toggle('on', k === i); });
            if (changed) {
                // Tell the feed which page is in front, so the pieces slider under it can follow.
                window.__pgsCur = p.url; try { window.dispatchEvent(new CustomEvent('vero:page', { detail: { i: i, url: p.url, t: p.t } })); } catch (e) {}
            }
            ready();
        }
        function setCap(i) {
            var first = cur < 0; if (!first && i === want && !due) return;
            if (first || i !== want) { want = i; name(first); }
            clearTimeout(capT);
            if (first || reduce) return commit();
            due = true; capT = setTimeout(commit, 220);
        }

        // The page in front is made ready while the slide rests: the app's frame asks for its latest
        // version, a browser fetches it.
        var readyT = 0, asked = {};
        function ready() {
            clearTimeout(readyT);
            readyT = setTimeout(function () {
                if (!near || cur < 0) return;
                var u = dest(PAGES[cur].bars ? PAGES[cur].bars[0] : PAGES[cur]); if (asked[u]) return; asked[u] = 1;
                try { if (framed && window.parent.__pfPeek) return void window.parent.__pfPeek(u); } catch (e) {}
                if (framed) return;
                var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l);
            }, 450);
        }

        // ---- Coming into view ------------------------------------------------------------
        // The cards rise into their places; the name is there from the start.
        var near = false, seen = !!window.__veroReturn || reduce || !('IntersectionObserver' in window);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; if (near) { warmUp(); ready(); } }, { rootMargin: '1600px 0px' }).observe(el);
            if (!seen) {
                var io = new IntersectionObserver(function (es) {
                    if (!es.some(function (e) { return e.isIntersecting; })) return;
                    io.disconnect(); if (seen) return; seen = true;
                    rise(cards, best());
                }, { threshold: .22 });
                io.observe(el);
            }
        } else { near = true; warmUp(); }

        // ---- Opening ------------------------------------------------------------------------
        function center(i) { return CX[i] - RW / 2; }
        function flight(c, p) {                                                     // where the card and its photo are now
            var ar = c.img.naturalWidth ? c.img.naturalWidth / c.img.naturalHeight : .5625;
            var b = FLY.rect(c.el), rad = parseFloat(getComputedStyle(c.el).borderTopLeftRadius) || 0;     // (its corners too, at the size it is seen)
            return { ar: ar, at: { box: b, pic: FLY.picOf(c.img, ar), r: rad * b[2] / (c.el.offsetWidth || b[2]) } };
        }
        // Made on the finger's touch, so it is decoded by the time the tap lands.
        var pre = null;
        function prepare(i) {
            var c = cards[i], p = PAGES[i]; if (!FLY || reduce || p.bars || !c.img.naturalWidth || (pre && pre.p === p)) return;
            var s = softOf(p, c.img) || {}, ar = c.img.naturalWidth / c.img.naturalHeight;
            pre = { p: p, ar: ar, s: s, edge: edge(s.el), L: FLY.layer({ img: p.img, ar: ar, c: s.c, lq: s.lq }) };
            pre.ok = pre.L.img.decode ? pre.L.img.decode().catch(function () {}) : Promise.resolve();
        }
        // The photo's soft copy, clear in the middle: its edges out of focus while the camera moves.
        function edge(soft) {
            if (!soft) return null;
            var n = document.createElement('canvas'), w = n.width = soft.width, h = n.height = soft.height, x = n.getContext('2d'), g;
            x.drawImage(soft, 0, 0); x.globalCompositeOperation = 'destination-in';
            x.scale(1, h / w); g = x.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w * .62);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
            x.fillStyle = g; x.fillRect(0, 0, w, w);
            return n;
        }
        rail.addEventListener('pointerdown', function (e) { var c = e.target.closest('.pgs-c'); if (c && +c.dataset.i === cur && !opening) prepare(cur); }, { passive: true });
        function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
        // A camera going into the photo: the whole page is one wall that comes nearer round the point it heads
        // for, the slider's words, closer to it, go by faster, and the bars leave by the top and the foot. at, far: the
        // photo in its card and at the end (as L.to has them). back: the same the other way round.
        function camera(at, far, back) {
            var k = far.pic[2] / at.pic[2], fx = (far.pic[0] - at.pic[0] * k) / (1 - k), fy = (far.pic[1] - at.pic[1] * k) / (1 - k);
            var ms = back ? HOME : GROW, out = [];
            function go(n, a, b, o) {
                out.push(n.animate(back ? [b, a] : [a, b], Object.assign({ duration: ms, easing: 'cubic-bezier(' + (back ? OUT : INTO).join(',') + ')', fill: back ? 'backwards' : 'forwards' }, o)));
            }
            function nearer(n, z, o) {
                var r = n.getBoundingClientRect(), at = (fx - r.left) + 'px ' + (fy - r.top) + 'px';
                go(n, { transformOrigin: at, transform: 'scale(1)' }, { transformOrigin: at, transform: 'scale(' + z + ')' }, o);
            }
            for (var n = el; n.parentNode && n.tagName !== 'MAIN' && n !== document.body; n = n.parentNode) [].forEach.call(n.parentNode.children, function (m) {
                var r = m.getBoundingClientRect();
                if ((m === el || !m.contains(el)) && r.height && r.bottom > 0 && r.top < innerHeight && getComputedStyle(m).position !== 'fixed') nearer(m, k);
            });
            [cap, num, goBtn].forEach(function (m) {
                nearer(m, 1.5);
                go(m, { opacity: 1 }, { opacity: 0 }, { duration: ms * .42, delay: back ? ms * .58 : 0, easing: 'ease' });
            });
            [['#siteHeader', -1], ['#feedSubnav', 1]].forEach(function (b) {
                var m = document.querySelector(b[0]); if (!m || !m.getClientRects().length) return;
                go(m, { translate: '0 0' }, { translate: '0 ' + b[1] * 110 + '%' }, { duration: ms * .6, delay: back ? ms * .4 : 0 });
            });
            return out;
        }
        // What is written on the photo clears over it while it flies out, and comes back once it is home.
        function ghost(c, at, far) {
            if (c.words.hidden) return;
            var g = c.words.cloneNode(true), r = c.el.getBoundingClientRect();
            g.setAttribute('aria-hidden', 'true');
            g.style.cssText = 'position:fixed;inset:auto;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:2147483201;box-sizing:border-box';
            document.documentElement.appendChild(g);
            var k = far.pic[2] / at.pic[2];
            g.style.transformOrigin = '0 0';
            g.animate([{ transform: 'none' }, { transform: 'translate(' + (far.pic[0] - at.pic[0] * k + r.left * (k - 1)) + 'px,' + (far.pic[1] - at.pic[1] * k + r.top * (k - 1)) + 'px) scale(' + k + ')' }], { duration: GROW, easing: 'cubic-bezier(' + INTO.join(',') + ')', fill: 'forwards' });
            g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease', fill: 'forwards' }).onfinish = function () { g.remove(); };
        }
        var moved = [], live = null;
        function open(i) {
            if (opening) return;
            var c = cards[i], p = PAGES[i], u = dest(p);
            if (!FLY || reduce || !c.img.naturalWidth) { keepPlace(i); location.href = u; return; }
            prepare(i); opening = true;
            var k = pre; pre = null;
            Promise.race([k.ok, wait(160)]).then(function () {
                var L = live = k.L, at = flight(c, p).at; L.set(at);
                var far = L.into(DIVE);
                L.el.style.pointerEvents = 'auto'; L.el.style.touchAction = 'none';
                document.documentElement.appendChild(L.el);
                ghost(c, at, far);
                c.el.classList.add('gone');
                document.documentElement.classList.add('pgs-opening');
                moved = camera(at, far, false);
                keepPlace(i);
                // The page starts loading at once in the app (behind this one); in a browser, as the photo lands.
                FLY.put('pgs_open', { img: p.img, ar: k.ar, c: k.s.c, lq: k.s.lq, S: L.S, url: p.url, t: Date.now(), dur: GROW, z: DIVE });
                if (k.edge) L.rush(k.edge, GROW);
                L.to(far, GROW, INTO, null, true);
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
            cards.forEach(function (c) { c.el.classList.remove('gone'); });
            document.documentElement.classList.remove('pgs-opening');
            geo(); frame();
        }

        // ---- Home again ------------------------------------------------------------------------
        function jump(i) { rail.style.scrollSnapType = 'none'; rail.scrollLeft = center(i); rail.style.scrollSnapType = ''; want = i; clearTimeout(capT); lift(i, true); name(true); commit(); }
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
            c.el.classList.add('gone');
            var hold = camera(flight(c, PAGES[i]).at, L.at, true); hold.forEach(function (a) { a.pause(); });
            var ok = Promise.all([started(), c.img.naturalWidth ? 0 : Promise.race([wait(700), new Promise(function (y) { c.img.addEventListener('load', y, { once: true }); })])]);
            ok.then(function () { return new Promise(function (y) { requestAnimationFrame(function () { requestAnimationFrame(y); }); }); }).then(function () {
                if (live !== L) return;
                hold.forEach(function (a) { a.cancel(); });                     // (measured again: the page may have settled since)
                var at = flight(c, PAGES[i]).at; camera(at, L.at, true);
                L.to(at, HOME, OUT, function () {
                    c.el.classList.remove('gone'); c.words.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease' });
                    requestAnimationFrame(function () { requestAnimationFrame(function () { L.remove(); if (live === L) live = null; opening = false; frame(); }); });
                }, true);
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
        var glide = glider(rail);
        function slide(i) { if (reduce) jump(i); else glide.to(center(i)); }
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.pgs-c'); if (!c || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault(); e.stopPropagation();
            if (opening) return;
            var i = +c.dataset.i;
            if (i !== best()) slide(i);
            else if (!PAGES[i].bars) open(i);
            else { var b = e.target.closest('.pgs-bar'); if (b) { keepPlace(i); location.href = dest(PAGES[i].bars[+b.dataset.k]); } }
        });
        goBtn.addEventListener('click', function () { if (cur >= 0 && !PAGES[want].bars) open(want); });

        // Clothing / Art switch: the cards take the other mode's pages, from the first one.
        function refresh() {
            var src = isArt() ? PAGES_ART : PAGES_FASHION;
            if (PAGES[0] === src[0]) return;
            PAGES = src.slice(); cur = -1; deal(); fill(); geo(); bind(); jump(0);
        }
        try { new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] }); } catch (e) {}

        fill(); rw0 = rail.clientWidth; geo(); bind();
        // Loaded anew on the way back: the same slide in front, the page where it was, the photo flying in.
        var from = window.__veroReturn && FLY ? FLY.get('pgs_from', true) : null, at = from ? find(from.img) : -1;
        if (at >= 0) {
            // its photo is there from the first frame: a tiny copy of it at once, the photo itself as soon as the cache gives it
            var fc = cards[at];
            if (from.lq) fc.el.style.setProperty('--ph', 'url(' + from.lq + ')');
            if (fc.img) { fc.img.decoding = 'sync'; fc.img.src = PAGES[at].img; fc.el.classList.add('has', 'now'); }
            warmUp(); jump(at);
        } else frame();
        if (window.__pgsHome) {
            var hl = window.__pgsHome, bk = FLY.get('pgs_back'); window.__pgsHome = null;
            var go = function () { if (from && from.y != null && Math.abs(scrollY - from.y) > 2) scrollTo({ top: from.y, behavior: 'instant' }); flyHome(bk, hl); };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
        }
    };
})();
