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
        { t: 'Winter', e: 'The season', d: 'Heavy knits, wool coats and deep, quiet tones.', img: 'assets/hero/cat-winter.jpg?v=1', url: 'category.html?cat=autumn' },
        { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and the pieces behind them.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=fashion' },
        { t: 'Donations', e: 'Free to a good home', d: 'Good clothes, given away for free.', img: 'assets/hero/slide-fashion-donations.jpg?v=2', url: 'donations.html?side=fashion' },
        { t: 'Explore', e: 'In the shop', img: 'bars', url: 'category.html?cat=sale', bars: [
            { t: 'Sale', e: 'Up to 50% off', d: 'Marked-down pieces across the shop.', img: 'assets/hero/cat-sale.jpg?v=1', url: 'category.html?cat=sale' },
            { t: 'New Arrivals', e: 'Just in', d: 'The latest pieces from our sellers.', img: 'assets/hero/look-rack.webp?v=1', url: 'category.html?cat=new' },
            { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and their pieces.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=fashion' },
            { t: 'Plans', e: 'Free · Premium · Luxury', d: 'Choose the plan that suits you.', img: 'assets/hero/slide-fashion-plans.jpg', url: 'plans.html', dme: true }
        ] }
    ];
    // Art & Home: its three kinds of pieces, the magazine, then all the rest as the slide of rows.
    var PAGES_ART = [
        { t: 'Interiors', e: 'The collection', d: 'Lighting, furniture and objects for the home.', img: 'assets/hero/slide-art-interiors.jpg?v=2', url: 'category.html?cat=interiors' },
        { t: 'Wall Art', e: 'Canvas & prints', d: 'Paintings, prints and framed pieces.', img: 'assets/hero/slide-art-wall-art.jpg?v=2', url: 'category.html?cat=wall-art' },
        { t: 'Sculpture', e: 'In the round', d: 'Carved, cast and hand-built pieces.', img: 'assets/hero/slide-art-sculpture.jpg?v=2', url: 'category.html?cat=sculpture' },
        { t: 'Magazine', e: 'Editorial', d: 'Stories, shoots and the pieces behind them.', img: 'assets/hero/slide-fashion-magazine.jpg?v=3', url: 'category.html?cat=magazine&side=art' },
        { t: 'Explore', e: 'In the shop', img: 'bars', url: 'category.html?cat=art-sale', bars: [
            { t: 'Sale', e: 'Up to 50% off', d: 'Marked-down art and home pieces.', img: 'assets/hero/cat-art-sale.jpg', url: 'category.html?cat=art-sale' },
            { t: 'New Arrivals', e: 'Just in', d: 'The latest art and home pieces.', img: 'assets/hero/cat-art-new.jpg', url: 'category.html?cat=art-new' },
            { t: 'Donations', e: 'Free to a good home', d: 'Good pieces, given away for free.', img: 'assets/hero/cat-art-donations.jpg', url: 'donations.html?side=art' },
            { t: 'Plans', e: 'Free · Premium · Luxury', d: 'Choose the plan that suits you.', img: 'assets/hero/slide-art-plans.jpg', url: 'plans.html', dme: true }
        ] }
    ];
    // A computer (a wide screen with a mouse, as assets/desktop.css): a row of smaller cards that comes round again.
    // The slide of rows is a card there like all the others (its rows always in it), and the whole row is laid three times over: at rest the
    // slider stands in the middle one, so there is always more on both sides.
    var DESK = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)'), flat = {};
    function pagesOf(src) {
        if (!DESK.matches) return src.slice();
        var k = src === PAGES_ART ? 'art' : 'fashion';
        function copy() { return src.map(function (p) { return p.bars ? Object.assign({}, p) : p; }); }      // (each copy of the rows has a card of its own)
        return flat[k] || (flat[k] = copy().concat(copy(), copy()));
    }
    var isArt = function () { return document.body && document.body.getAttribute('data-mode') === 'art'; };
    var FLY = window.veroFly || null;
    var reduce = FLY ? FLY.reduce : matchMedia('(prefers-reduced-motion: reduce)').matches;
    var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    var GROW = 440, HOME = 360, DIVE = 1.08;     // DIVE: how far into the photo the way in goes

    // The page a card opens, carrying the card's own photo (ph=) so the page's hero is that same photo.
    function dest(p) { return p.url + (p.url.indexOf('?') < 0 ? '?' : '&') + 'ph=' + encodeURIComponent(p.img); }

    // ---- What a card looks like at a distance d from the middle (1 = one card away) ----
    function look(sd) {
        var d = Math.abs(sd), sgn = sd < 0 ? -1 : 1, sc = 1 - Math.min(d, 1.2) * .24;
        var fr = Math.max(0, Math.min(1, (d - .12) / .6));
        // On a computer: one size from the first neighbour on, each drawn in by all that shrank before it, and no glass.
        if (DESK.matches) return {
            pull: -sgn * (Math.min(d, 1) * .12 + Math.max(0, d - 1) * .24) * 100, sc: 1 - Math.min(d, 1) * .24, op: 1 - Math.min(d, 1) * .22,
            glass: 0, w: 1 - fr, px: 0, pz: 1.02
        };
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
        var out = DESK.matches ? 2 : 1, N = 48 * out, half = out * (RW + CW) / 2 / (CW + GAP), F = { D: [], A: [], B: [], C: [], P: [], W: [] };
        for (var k = 0; k <= N; k++) {
            var s = look(F.D[k] = half * (1 - 2 * k / N));
            F.A.push({ transform: tCard(s), opacity: s.op }); F.B.push({ transform: tPic(s) }); F.C.push({ opacity: s.glass }); F.P.push({ opacity: under(s) }); F.W.push({ opacity: words(s) });
        }
        return F;
    }
    function words(s) { return s.w != null ? s.w : Math.max(0, 1 - s.glass * 1.8); }             // gone before the glass is there
    function under(s) { return s.glass > .97 ? 0 : 1; }                      // the photo goes once its soft copy covers it: it would show as a thin line round it
    // The card's looks tied to the rail's scroll; beside(sd) dims it further.
    function span(c) {
        return { timeline: new ViewTimeline({ subject: c.el, axis: 'inline' }), fill: 'both', easing: 'linear', rangeStart: DESK.matches ? 'cover -50%' : 'cover 0%', rangeEnd: DESK.matches ? 'cover 150%' : 'cover 100%' };     // (on a computer the cards past the sides are drawn in: they move already before they are in)
    }
    function tie(c, F, beside) {
        var o = span(c);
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
        var LOOP = DESK.matches, PAGES = pagesOf(isArt() ? PAGES_ART : PAGES_FASHION), ONE = LOOP ? PAGES.length / 3 : PAGES.length;     // (ONE: how many pages there are)
        function photos(l) { return l.filter(function (p) { return !p.bars; }).length; }
        el.classList.add('pgs');
        el.innerHTML = '<div class="pgs-cap" aria-hidden="true"><span class="pgs-e"></span><b class="pgs-t"></b></div>' +
            '<div class="pgs-rail" role="list">' + Array.from({ length: Math.max(photos(pagesOf(PAGES_FASHION)), photos(pagesOf(PAGES_ART))) }).map(function (p, i) {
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
            if (LOOP) d.classList.add('up', 'now');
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
            return LOOP || b < 0 || Math.abs(side) !== 1 ? 1 : Math.max(0, Math.min(1, (.94 - side * sd) / .4));
        }
        function bind() {
            anims.forEach(function (a) { a.cancel(); }); anims = [];
            if (!tied) return frame();
            var F = frames(RW, CW, GAP);
            try {
                cards.forEach(function (c, i) {
                    // the bars keep to the middle of the screen while the rail moves under them
                    if (c.rise && LOOP) return anims.push(c.el.animate(F.A, span(c)));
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
                    var sd = (CX[i] - mid) / (CW + GAP);
                    if (c.rise) { if (LOOP) { var s = look(sd); c.el.style.transform = tCard(s); c.el.style.opacity = s.op; } return; }
                    set(c, sd, beside(i, sd));
                });
            }
            var b = best(); lift(b); setCap(b);
        }
        // The bars go up when their place is the nearest to the middle, and down again when it no longer is.
        function lift(i, now) {
            if (LOOP) return;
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
            el.classList.toggle(LOOP ? 'at-rows' : 'at-bars', !!p.bars);
            if (!LOOP && p.bars && t.textContent) return;                             // over the bars the words fade out as they are
            $('.pgs-e').textContent = p.e; t.textContent = p.t;
            num.textContent = String(want % ONE + 1).padStart(2, '0') + ' / ' + String(ONE).padStart(2, '0');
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
        function flight(c, p, ar0) {                                                // where the card and its photo are now
            var ar = ar0 ? ar0 : c.img.naturalWidth ? c.img.naturalWidth / c.img.naturalHeight : .5625;
            var b = FLY.rect(c.el), rad = parseFloat(getComputedStyle(c.el).borderTopLeftRadius) || 0;     // (its corners too, at the size it is seen)
            return { ar: ar, at: { box: b, pic: FLY.picOf(c.img, ar), r: rad * b[2] / (c.el.offsetWidth || b[2]) } };
        }
        // Made on the finger's touch, so it is decoded by the time the tap lands.
        var pre = null;
        function prepare(i) {
            var c = cards[i], p = PAGES[i]; if (!FLY || reduce || p.bars || !c.img.naturalWidth || (pre && pre.p === p)) return;
            var s = softOf(p, c.img) || {}, ar = c.img.naturalWidth / c.img.naturalHeight;
            pre = { p: p, ar: ar, s: s, L: FLY.layer({ img: p.img, ar: ar, c: s.c, lq: s.lq }) };
            pre.ok = pre.L.img.decode ? pre.L.img.decode().catch(function () {}) : Promise.resolve();
        }
        rail.addEventListener('pointerdown', function (e) { var c = e.target.closest('.pgs-c'); if (c && +c.dataset.i === cur && !opening) prepare(cur); }, { passive: true });
        function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
        // The way in is a camera's: the whole slider comes nearer as one picture until its photo fills the screen. The slides
        // beside keep their places and their gaps to it, and leave the screen by its edges. The way home is the same, backwards.
        var IN = [.5, 0, .1, 1], OUT = [.4, 0, .1, 1];
        // Where a box of the slider (r) lies once the photo at a lies at b.
        function nearer(a, b, r) { var z = b[2] / a[2]; return [b[0] + (r[0] - a[0]) * z, b[1] + (r[1] - a[1]) * z, r[2] * z, r[3] * z]; }
        function dolly(at, pic, back) {
            var out = [], r = FLY.rect(rail), t = nearer(at.pic, pic, r);
            var f = [{ transform: 'translate(0px,0px) scale(1)' }, { transform: 'translate(' + (t[0] - r[0]).toFixed(3) + 'px,' + (t[1] - r[1]).toFixed(3) + 'px) scale(' + (t[2] / r[2]).toFixed(6) + ')' }];
            el.classList.add('pgs-zoom');
            out.push(rail.animate(back ? f.reverse() : f, { duration: back ? HOME : GROW, easing: 'cubic-bezier(' + (back ? OUT : IN).join(',') + ')', fill: 'both' }));
            // the words over and under it go
            [cap, num, goBtn].forEach(function (n) { var f = [{ opacity: 1 }, { opacity: 0 }]; out.push(n.animate(back ? f.reverse() : f, { duration: back ? HOME : 150, easing: 'ease', fill: back ? 'backwards' : 'forwards' })); });
            return out;
        }
        // How far into the photo: DIVE, or a little further where the card's own sides would else stop short of the screen's.
        function depth(at, L) { return Math.max(DIVE, Math.min(1.24, L.S[2] / at.box[2] * at.pic[2] / L.full(1).pic[2] * 1.02)); }
        // The card's frame once the photo fills the screen S: as much nearer as the photo, and opened to the screen where that would fall short of it.
        function opened(at, full) {
            var S = full.box, b = nearer(at.pic, full.pic, at.box), r = at.r * full.pic[2] / at.pic[2];
            var x = Math.min(b[0], S[0]), y = Math.min(b[1], S[1]), x2 = Math.max(b[0] + b[2], S[0] + S[2]), y2 = Math.max(b[1] + b[3], S[1] + S[3]);
            var away = Math.min(S[0] - x, x2 - S[0] - S[2]) >= r || Math.min(S[1] - y, y2 - S[1] - S[3]) >= r;     // (its corners are off the screen)
            return { box: [x, y, x2 - x, y2 - y], pic: full.pic, r: away ? r : 0 };
        }
        // The fade on the photo's foot, with its line: it goes down out of the photo while the photo opens, and comes up again while it flies home.
        function veil(c, back) {
            if (c.words.hidden) return null;
            var g = c.words.cloneNode(true), w = c.el.offsetWidth, h = c.el.offsetHeight;
            g.setAttribute('aria-hidden', 'true');
            g.style.cssText = 'position:absolute;inset:auto;left:0;top:0;width:' + w + 'px;height:' + h + 'px;margin:0;padding:0 20px 20px;box-sizing:border-box;opacity:1;transform-origin:0 0;will-change:transform';
            return { el: g, w: w, h: h, down: .5, back: back };
        }
        var moved = [], live = null;
        function open(i) {
            if (opening) return;
            var c = cards[i], p = PAGES[i], u = dest(p);
            if (!FLY || reduce || !c.img.naturalWidth) { keepPlace(i); location.href = u; return; }
            prepare(i); opening = true;
            var k = pre; pre = null;
            document.documentElement.classList.add('pgs-opening');
            Promise.race([k.ok, wait(80)]).then(function () {
                if (!opening) return;
                var L = live = k.L, at = flight(c, p).at, z = depth(at, L), full = L.full(z); L.set(at);
                L.el.style.pointerEvents = 'auto'; L.el.style.touchAction = 'none';
                document.documentElement.appendChild(L.el);
                c.el.classList.add('gone');
                // what is written on the page's hero comes up with the photo, out of the card's foot, and is there when the photo fills the screen
                var w = window.veroHeroWordsOf && veroHeroWordsOf(p.url); L.words(w, { x: 0, y: 0, k: 1 }, 0); L.g = L.small(at.box); L.set(at);
                moved = dolly(at, full.pic, false);
                keepPlace(i);
                // The page starts loading at once in the app (behind this one); in a browser, as the photo lands.
                FLY.put('pgs_open', { img: p.img, ar: k.ar, c: k.s.c, lq: k.s.lq, S: L.S, url: p.url, t: Date.now(), dur: GROW, z: z, w: w });
                L.to(opened(at, full), GROW, IN, null, 0, veil(c), true, { g: { x: 0, y: 0, k: 1 }, on: 1 });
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
            document.documentElement.classList.remove('pgs-opening'); el.classList.remove('pgs-zoom');
            geo(); frame();
        }

        // ---- Home again ------------------------------------------------------------------------
        function jump(i) { rail.style.scrollSnapType = 'none'; rail.scrollLeft = center(i); rail.style.scrollSnapType = ''; want = i; clearTimeout(capT); lift(i, true); name(true); commit(); }
        function find(img) { for (var i = LOOP ? ONE : 0; i < PAGES.length; i++) if (PAGES[i].img === img) return i; return -1; }
        // The photo is where the page left had it (L, or made here); it flies into its card.
        function flyHome(bk, L) {
            var i = bk ? find(bk.img) : -1, c = cards[i];
            if (!bk || !FLY || reduce) { if (L) L.remove(); return; }
            if (!L) L = FLY.last(bk);
            var r = c && c.el.getBoundingClientRect();
            if (!c || r.bottom < 40 || r.top > innerHeight - 40) { L.fade(200); return; }          // its card is not on the screen: it clears
            live = L; opening = true;
            if (i !== cur) jump(i);
            c.el.classList.add('gone');
            var hold = [], from = L.at.pic, at;
            // (measured with the slider in its place, so never while it is held near)
            function stage() { hold.forEach(function (a) { a.cancel(); }); at = flight(c, PAGES[i], bk.ar).at; hold = dolly(at, from, true); }
            stage(); hold.forEach(function (a) { a.pause(); });
            var ok = Promise.all([started(), c.img.naturalWidth ? 0 : Promise.race([wait(700), new Promise(function (y) { c.img.addEventListener('load', y, { once: true }); })])]);
            ok.then(function () { return new Promise(function (y) { requestAnimationFrame(function () { requestAnimationFrame(y); }); }); }).then(function () {
                if (live !== L) return;
                stage();
                // the frame sets out as wide as the slider's own is from here (past the screen's edges), so the slides beside keep their gap
                var h = L.at.box, w = nearer(at.pic, from, at.box), x = Math.min(h[0], w[0]), x2 = Math.max(h[0] + h[2], w[0] + w[2]);
                L.set({ box: [x, h[1], x2 - x, h[3]], pic: from });
                L.to(at, HOME, OUT, function () {
                    c.el.classList.remove('gone'); hold.forEach(function (a) { a.cancel(); }); el.classList.remove('pgs-zoom');
                    requestAnimationFrame(function () { requestAnimationFrame(function () { L.remove(); if (live === L) live = null; opening = false; frame(); }); });
                }, 0, veil(c, true), true, { g: L.small(at.box), on: 0 });                 // (the words go down with it, as they came)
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
        // The endless row: once it rests, on a card, it steps over to the same card of the middle copy (nothing is seen of it).
        var aim = -1;
        function rest() {
            if (opening) return;
            var b = best(), k = b < ONE ? ONE : b >= 2 * ONE ? -ONE : 0; aim = -1;
            if (Math.abs(center(b) - rail.scrollLeft) > 2) return slide(b);
            if (!k) return;
            rail.scrollLeft += CX[b + k] - CX[b];
            if (cur === want) cur += k;
            want += k; cards.forEach(function (c, i) { c.el.classList.toggle('on', i === cur); });
            frame();
        }
        function step(d) { var to = (aim < 0 ? want : aim) + d; if (opening || !PAGES[to]) return; aim = to; slide(to); }
        if (LOOP) {
            if ('onscrollend' in window) rail.addEventListener('scrollend', rest);
            else { var restT = 0; rail.addEventListener('scroll', function () { clearTimeout(restT); restT = setTimeout(rest, 160); }, { passive: true }); }
            [-1, 1].forEach(function (d) {
                var b = document.createElement('button'); b.type = 'button'; b.className = 'pgs-ar ' + (d < 0 ? 'is-prev' : 'is-next'); b.setAttribute('aria-label', d < 0 ? 'Previous page' : 'Next page');
                b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8') + '"/></svg>';
                b.addEventListener('click', function () { step(d); }); el.appendChild(b);
            });
        }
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
            PAGES = pagesOf(src); ONE = LOOP ? PAGES.length / 3 : PAGES.length; cur = -1; deal(); fill(); geo(); bind(); jump(LOOP ? ONE : 0);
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
        } else if (LOOP) jump(ONE); else frame();
        if (window.__pgsHome) {
            var hl = window.__pgsHome, bk = FLY.get('pgs_back'); window.__pgsHome = null;
            var go = function () { if (from && from.y != null && Math.abs(scrollY - from.y) > 2) scrollTo({ top: from.y, behavior: 'instant' }); flyHome(bk, hl); };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
        }
    };
})();
