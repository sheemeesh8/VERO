/* moravchick — entering a product from its card: a zoom with parallax. The piece flies from where it lies in
   the card to where the product page shows it, the card's frame opening around it, the picture a little slower
   than its frame and swelling on the way, the page left washing out to white behind; then the product page
   comes up around it.

   The flight starts at the tap, on the page left; the page opened holds that very last frame until it is ready.
   Loads after assets/page-handoff.js (the flying layer, veroFly). Between the pages: sessionStorage pz_open.
   localStorage vero_pz: where the product page last drew its first photo on this screen.

   As product-showcase.html draws it: a cut-out (clear edges) whole on the white, with its shadow; an ordinary
   photo edge to edge, in the same place. */
(function () {
    'use strict';
    var F = window.veroFly;
    if (!F || window.__veroProductZoom) return;
    window.__veroProductZoom = true;
    var root = document.documentElement, DUR = 620, EASE = [.62, 0, .12, 1], GROUND = '#fff';
    var FIELD = '.product-image, .hm-rcard-img, .hm-promo-shot';

    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    // Where the product page will draw its first photo: as it last did on this screen, else the usual place.
    function place(S, cut) {
        var m = null; try { m = JSON.parse(localStorage.getItem('vero_pz') || 'null'); } catch (e) {}
        var v = m && m.w === S[2] && m.h === S[3] && m[cut ? 'c' : 'p'];
        return v ? [0, v[0], S[2], v[1]] : [0, S[3] * .29, S[2], S[3] * .57];
    }
    function contain(b, ar) { var w = Math.min(b[2], b[3] * ar), h = w / ar; return [b[0] + (b[2] - w) / 2, b[1] + (b[3] - h) / 2, w, h]; }
    // The last frame of the flight: the cut-out whole on the screen's white, or the photo filling its band.
    function last(S, at, ar, cut) { return cut ? { box: [0, 0, S[2], S[3]], pic: contain(at, ar) } : { box: at, pic: F.cover(at, ar) }; }
    // The product page's own test: clear edges make a cut-out.
    function cutout(im) {
        if (/^data:image\/svg|\.svg(\?|$)/i.test(im.src)) return true;
        try {
            var c = document.createElement('canvas'), w = c.width = 40, h = c.height = 40, x = c.getContext('2d');
            x.drawImage(im, 0, 0, w, h);
            var d = x.getImageData(0, 0, w, h).data, a = function (i, j) { return d[(j * w + i) * 4 + 3]; }, clear = 0, i;
            for (i = 0; i < w; i++) { if (a(i, 0) < 200) clear++; if (a(i, h - 1) < 200) clear++; }
            for (i = 0; i < h; i++) { if (a(0, i) < 200) clear++; if (a(w - 1, i) < 200) clear++; }
            return clear > 8;
        } catch (e) { return true; }
    }
    // The product page's own shadow under a cut-out, given in the flying picture's pixels.
    function shadow(L, src, pic) {
        var k = parseFloat(L.img.style.width) / pic[2];
        function d(x, y, b, a) { return 'drop-shadow(' + (x * k).toFixed(1) + 'px ' + (y * k).toFixed(1) + 'px ' + (b * k).toFixed(1) + 'px rgba(0,0,0,' + a + '))'; }
        L.img.style.filter = /^data:image\/(png|webp)|\.(png|webp)/i.test(src) ? d(4, 6, 5, .14) + ' ' + d(1, 1.5, 1, .12) : d(0, 22, 30, .12);
    }
    // The page's white, under the piece in flight.
    function wash() {
        var w = document.createElement('div');
        w.setAttribute('aria-hidden', 'true'); w.setAttribute('data-no-motion', '');
        w.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;margin:0;padding:0;border:0;z-index:2147483199;pointer-events:none;background:' + GROUND;
        return w;
    }

    var css = document.createElement('style');
    css.textContent =
        'html.pz-arriving::view-transition-old(root){animation:pgsHold .09s step-end both;mix-blend-mode:normal;z-index:2}' +
        'html.pz-arriving::view-transition-group(root){animation-duration:.09s}' +
        'html.pz-arriving::view-transition-new(root){animation:none;opacity:1;mix-blend-mode:normal}' +
        'html.pz-arriving #siteHeader{view-transition-name:none!important}' +
        'html.pz-arriving::view-transition-group(vero-header){display:none}' +
        // the product page comes up around the piece that has landed
        'html.pz-land .topbar{animation:pzDown .6s cubic-bezier(.16,1,.3,1) both}' +
        'html.pz-land .ov-main>*{animation:pzUp .75s cubic-bezier(.16,1,.3,1) backwards}' +
        'html.pz-land .ov-main>:nth-child(2){animation-delay:.07s}' +
        'html.pz-land .ov-main>:nth-child(3){animation-delay:.14s}' +
        'html.pz-land .hero-count{animation:pzUp .75s cubic-bezier(.16,1,.3,1) .18s backwards}' +
        '@keyframes pzUp{from{opacity:0;translate:0 26px}}' +
        '@keyframes pzDown{from{opacity:0;translate:0 -12px}}';
    root.appendChild(css);

    // ---- The product page: the last frame of the flight, until the page is whole under it ----
    var d = /(^|\/)product-showcase(\.html)?$/.test(location.pathname) ? F.get('pz_open') : null;
    if (d && d.img && Date.now() - d.t < 9000 && !F.reduce) arrive(d);

    function arrive(d) {
        root.classList.add('pz-arriving', 'pgs-still');
        var L = F.layer({ img: d.img, ar: d.ar, S: d.S, c: GROUND }), under = wash();
        L.set(d.end); if (d.cut) shadow(L, d.img, d.end.pic); root.appendChild(under); root.appendChild(L.el);
        var left = Math.max(0, d.t + DUR - Date.now());
        var flown = Promise.all([wait(left), L.img.decode ? L.img.decode().catch(function () {}) : 0]);
        if (F.framed && !window.__pfHold) window.__pfHold = flown;      // the app's frame shows this page once the flight is over
        var shown = !F.framed ? Promise.resolve() : new Promise(function (r) { addEventListener('vero:shown', r, { once: true }); setTimeout(r, left + 2500); });
        var built = new Promise(function (r) { if (document.readyState !== 'loading') r(); else addEventListener('DOMContentLoaded', r); });
        built.then(L.fit);
        // the browser's own page change must be over first: the rules that hold it go with pz-arriving
        var vt = new Promise(function (r) {
            if (F.framed || !('onpagereveal' in window)) return r();
            addEventListener('pagereveal', function (e) { if (e.viewTransition) e.viewTransition.finished.then(r, r); else r(); }, { once: true });
            setTimeout(r, 1500);
        });
        function real() { return document.querySelector('#heroStack .st-slide img'); }
        Promise.race([wait(4500), Promise.all([flown, shown, built, vt]).then(function () {
            var im = real();
            return Promise.all([
                im && im.decode ? Promise.race([im.decode().catch(function () {}), wait(600)]) : 0,
                document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, wait(450)]) : 0      // the label's height places the photo
            ]);
        })]).then(function () { requestAnimationFrame(function () { requestAnimationFrame(land); }); });
        function land() {
            // the page's words come up around the piece while it settles; then the real photo takes over
            function reveal() {
                root.classList.remove('pz-arriving'); root.classList.add('pz-land');
                L.el.style.background = 'transparent';
                under.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease', fill: 'both' }).onfinish = function () { under.remove(); };
                setTimeout(function () { root.classList.remove('pz-land'); }, 1400);
            }
            function end() { L.fade(220); }
            var im = real();
            if (!im || !im.naturalWidth || scrollY > 4) { reveal(); return end(); }
            // where the page really drew it: keep that for next time, and close the gap if there is one
            var cs = getComputedStyle(im), cut = cs.objectFit !== 'cover', r = F.rect(im), ar = im.naturalWidth / im.naturalHeight;
            var to = last(L.S, r, ar, cut);
            try {
                var m = JSON.parse(localStorage.getItem('vero_pz') || 'null');
                if (!m || m.w !== L.S[2] || m.h !== L.S[3]) m = { w: L.S[2], h: L.S[3] };
                m[cut ? 'c' : 'p'] = [Math.round(r[1]), Math.round(r[3])];
                localStorage.setItem('vero_pz', JSON.stringify(m));
            } catch (e) {}
            var off = Math.max.apply(null, to.pic.concat(to.box).map(function (v, i) { return Math.abs(v - L.at.pic.concat(L.at.box)[i]); }));
            if (cut !== d.cut) L.img.style.filter = 'none';
            if (cut && cut !== d.cut) shadow(L, d.img, to.pic);
            reveal();
            if (off > 1.5 && Math.abs(ar - d.ar) < .02) L.to(to, 280, [.3, 0, .2, 1], end); else end();
        }
    }

    // ---- Leaving through a card ----
    var live = null;
    function clean() {
        if (!live) return;
        var l = live; live = null; clearTimeout(l.t);
        l.layer.remove(); l.under.remove();
        l.field.style.visibility = l.was;
    }
    addEventListener('vero:left', clean);                                  // the app's frame: the next page is up
    addEventListener('pageshow', function (e) { if (e.persisted) clean(); });   // Back to this page as it was
    // The photo the card shows now (a card may hold several, side by side).
    function photo(a) {
        var best = null, area = 0;
        [].forEach.call(a.querySelectorAll('img'), function (im) {
            if (!im.complete || !im.naturalWidth) return;
            var r = im.getBoundingClientRect(), box = (im.closest(FIELD) || a).getBoundingClientRect();
            var w = Math.min(r.right, box.right, innerWidth) - Math.max(r.left, box.left, 0), h = Math.min(r.bottom, box.bottom, innerHeight) - Math.max(r.top, box.top, 0);
            if (w > 40 && h > 40 && w * h > area) { area = w * h; best = im; }
        });
        return best;
    }
    // Where the card draws it: the frame that shows it and the picture inside.
    function lying(im) {
        var cs = getComputedStyle(im), fit = cs.objectFit, pos = cs.objectPosition.split(' '), ar = im.naturalWidth / im.naturalHeight;
        var px = /%$/.test(pos[0]) ? parseFloat(pos[0]) / 100 : .5, py = /%$/.test(pos[1]) ? parseFloat(pos[1]) / 100 : .5;
        var own = F.rect(im), field = im.closest(FIELD), around = field ? F.rect(field) : own;
        if (fit === 'cover') return { box: own, pic: F.cover(own, ar, px, py), ar: ar };
        var w = own[2], h = own[3];
        if (fit === 'contain' || fit === 'scale-down') { w = Math.min(own[2], own[3] * ar); h = w / ar; }
        else ar = w / h;
        return { box: around, pic: [own[0] + (own[2] - w) * px, own[1] + (own[3] - h) * py, w, h], ar: ar };
    }
    function ground(el) {
        for (; el && el !== root; el = el.parentElement) {
            var c = getComputedStyle(el).backgroundColor;
            if (c && c !== 'transparent' && !/,\s*0\)$/.test(c)) return c;
        }
        return GROUND;
    }
    function productLink(e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
        var t = e.target, a = t.closest && t.closest('a[href*="product-showcase.html"]');
        if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
        return t.closest('button, .product-icon, input, label, select') ? null : a;
    }
    // In the app's frame: ask about the product page's version as the finger comes down, so it opens at once.
    if (F.framed) addEventListener('pointerdown', function (e) {
        var a = productLink(e);
        try { if (a && window.parent.__pfPeek) window.parent.__pfPeek(a.href); } catch (x) {}
    }, { passive: true });
    // Last to hear the tap (window, bubbling): whatever else wanted it has said so by now.
    addEventListener('click', function (e) {
        if (e.defaultPrevented || live || F.reduce || !Element.prototype.animate) return;
        var a = productLink(e), im = a && photo(a);
        if (!im) return;
        var s = lying(im), src = im.currentSrc || im.src, field = im.closest(FIELD) || im, cut = cutout(im);
        var L = F.layer({ img: src, ar: s.ar, c: ground(field) }), end = last(L.S, place(L.S, cut), s.ar, cut), under = wash();
        if (cut) {
            shadow(L, src, end.pic);
            // the card's ground turns into the page's white as the frame opens
            var white = document.createElement('div');
            white.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;background:' + GROUND;
            L.el.insertBefore(white, L.img);
            white.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR * .7, easing: 'ease-in', fill: 'both' });
        }
        under.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR * .8, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
        L.set({ box: s.box, pic: s.pic });
        root.appendChild(under); root.appendChild(L.el);
        live = { layer: L, under: under, field: field, was: field.style.visibility, t: setTimeout(clean, DUR + 7000) };
        field.style.visibility = 'hidden';                                 // the piece is in the air: not there twice
        L.to(end, DUR, EASE, null, cut ? .14 : .1);
        F.put('pz_open', { img: src, ar: s.ar, S: L.S, end: end, cut: cut, t: Date.now() });
        // The app's frame keeps this page up while the next one loads. The browser itself would freeze it
        // wherever it is, so there the page is left only once the flight is all but over.
        if (!F.framed) { e.preventDefault(); setTimeout(function () { location.href = a.href; }, DUR - 50); }
    });
})();
