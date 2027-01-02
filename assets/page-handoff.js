/* moravchick — one photo from the home slider's card to the page it opens, and back.

   The photo flies on a layer of its own (veroFly) that only moves by transform, so it is smooth
   whatever the page under it is doing, and nothing white is ever on the screen:

     card  →  the whole screen  →  the page's own hero           (opening)
     the page's hero  →  its card                                (Back)

   Loads first in the <head> of the home page, of every page the slider opens and of the app's frame
   (phone-frame.html), so the photo is there from a page's very first frame.
   Between the pages (sessionStorage):
     pgs_open   the photo on its way in   { img, ar, c, lq, url, t, dur }
     pgs_from   where the slider was      { i, img, y }
     pgs_back   the photo on its way home { img, ar, box, pic, t }                                  */
(function () {
    'use strict';
    if (window.veroFly) return;
    var root = document.documentElement, framed = false;
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    var reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(JSON.parse(localStorage.getItem('vero_settings')) || {}).reduceMotion; } catch (e) {}

    function get(k, keep) { try { var v = JSON.parse(sessionStorage.getItem(k) || 'null'); if (!keep) sessionStorage.removeItem(k); return v; } catch (e) { return null; } }
    function put(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

    // ---- The layer ------------------------------------------------------------
    // Two boxes: the frame (clips) and the photo in it. A state is where each is on the screen:
    // { box: [x, y, w, h], pic: [x, y, w, h] }. Between two states both are sampled along the curve and
    // written as scales of one fixed size, so the browser never lays out or paints while it flies.
    function bezier(x1, y1, x2, y2) {
        function b(t, a, c) { return 3 * a * t * (1 - t) * (1 - t) + 3 * c * t * t * (1 - t) + t * t * t; }
        return function (x) {
            if (x <= 0) return 0; if (x >= 1) return 1;
            var lo = 0, hi = 1, t = x;
            for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (b(t, x1, x2) < x) lo = t; else hi = t; }
            return b(t, y1, y2);
        };
    }
    // The screen, its bars away: the same size on the page left and on the page opened.
    function screenBox() {
        var h = 0;
        try { var p = document.createElement('div'); p.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden'; root.appendChild(p); h = p.offsetHeight; p.remove(); } catch (e) {}
        return [0, 0, root.clientWidth || innerWidth, Math.max(h, innerHeight)];
    }
    // A photo of proportions ar covering a box: where all of it lies (like background-size: cover).
    function cover(b, ar, px, py, z) {
        var w = Math.max(b[2], b[3] * ar), h = w / ar, x, y;
        x = b[0] + (b[2] - w) * (px == null ? .5 : px); y = b[1] + (b[3] - h) * (py == null ? .5 : py);
        z = z || 1; var cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
        return [cx + (x - cx) * z, cy + (y - cy) * z, w * z, h * z];
    }
    // Where the photo of an <img> (object-fit: cover) really is, whatever scales it.
    function picOf(im, ar) {
        var r = im.getBoundingClientRect(), pos = (getComputedStyle(im).objectPosition || '50% 50%').split(' ');
        var f = function (v) { return /%$/.test(v) ? parseFloat(v) / 100 : .5; };
        return cover([r.left, r.top, r.width, r.height], ar, f(pos[0]), f(pos[1]));
    }
    function rect(el) { var r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }

    function layer(d) {
        // (S comes from the page left: this one may still be too young to know its own width.)
        var S = (d.S || screenBox()).slice(), B = cover([0, 0, S[2], S[3]], d.ar || .67);
        var o = document.createElement('div'), i = document.createElement('img');
        o.className = 'pgs-fly'; o.setAttribute('aria-hidden', 'true'); o.setAttribute('data-no-motion', '');
        var base = 'position:fixed;left:0;top:0;margin:0;padding:0;border:0;max-width:none;transform-origin:0 0;will-change:transform;pointer-events:none;';
        o.style.cssText = base + 'width:' + S[2] + 'px;height:' + S[3] + 'px;overflow:hidden;z-index:2147483200;contain:strict;background:' + (d.c || '#1b1a17');
        i.alt = ''; i.decoding = 'sync'; i.draggable = false; i.src = d.img;
        i.style.cssText = base + 'position:absolute;width:' + B[2] + 'px;height:' + B[3] + 'px;object-fit:fill;' + (d.lq ? 'background:url(' + d.lq + ') 0 0/100% 100% no-repeat;' : '');
        o.appendChild(i);
        function css(s) {
            var sx = Math.max(s.box[2], .01) / S[2], sy = Math.max(s.box[3], .01) / S[3];
            return ['translate(' + s.box[0].toFixed(3) + 'px,' + s.box[1].toFixed(3) + 'px) scale(' + sx.toFixed(6) + ',' + sy.toFixed(6) + ')',
                'translate(' + ((s.pic[0] - s.box[0]) / sx).toFixed(3) + 'px,' + ((s.pic[1] - s.box[1]) / sy).toFixed(3) + 'px) scale(' + (s.pic[2] / B[2] / sx).toFixed(6) + ',' + (s.pic[3] / B[3] / sy).toFixed(6) + ')',
                ((s.r || 0) / sx).toFixed(2) + 'px / ' + ((s.r || 0) / sy).toFixed(2) + 'px'];
        }
        var L = {
            el: o, img: i, at: null, S: S, z: d.z || 1,       // how far into the photo (full screen)
            full: function (z) { return { box: S.slice(), pic: cover(S, d.ar || .67, .5, .5, z) }; },
            // the screen turned out to be another size (a turned phone, the app's frame): full is full again
            fit: function () {
                var n = screenBox(); if (Math.abs(n[2] - S[2]) < 1 && Math.abs(n[3] - S[3]) < 1) return;
                S = L.S = n; B = cover([0, 0, S[2], S[3]], d.ar || .67);
                o.style.width = S[2] + 'px'; o.style.height = S[3] + 'px'; i.style.width = B[2] + 'px'; i.style.height = B[3] + 'px';
                L.set(L.full(L.z));
            },
            set: function (s) { L.at = s; var c = css(s); o.style.transform = c[0]; i.style.transform = c[1]; o.style.borderRadius = c[2]; return L; },
            // the frame on one curve, the photo in it on a slightly slower one: the frame opens onto the photo.
            // swell: how much the photo comes forward (and dips) half way, settling back as it lands
            // veil: { el, w, h, down, back } what lies on the photo's foot (el, made for a card w by h): it keeps to the frame's foot and
            // width (a pixel over them, so that no line of the photo shows round it) and, at the photo's own pace, goes down out of it,
            // by `down` of its height (back: comes up into it)
            // one: frame and photo on the one curve, so that they keep to each other as a picture one comes nearer to
            to: function (s, ms, ease, done, swell, veil, one) {
                var V = [];
                if (veil) o.appendChild(veil.el);
                var a = L.at, A = [], C = [], R = [], ra = a.r || 0, rb = s.r || 0, N = 56, fb = bezier.apply(null, ease), fp = bezier(ease[0], ease[1], Math.max(0, ease[2] - .06), 1);
                for (var k = 0; k <= N; k++) {
                    var t = k / N, p = fb(t), q = one ? p : fp(t), m = function (u, v, e) { return u.map(function (n, j) { return n + (v[j] - n) * e; }); };
                    var pic = m(a.pic, s.pic, q);
                    if (swell) { var lift = Math.sin(Math.PI * t), z = 1 + swell * lift; pic = [pic[0] + pic[2] * (1 - z) / 2, pic[1] + pic[3] * ((1 - z) / 2 + swell * .3 * lift), pic[2] * z, pic[3] * z]; }
                    var bx = m(a.box, s.box, p), c = css({ box: bx, pic: pic, r: ra + (rb - ra) * p });
                    if (veil) {
                        var kx = S[2] / bx[2], ky = S[3] / bx[3], vz = (bx[2] + 2) / veil.w;
                        V.push({ transform: 'translate(' + (-kx).toFixed(3) + 'px,' + ((bx[3] + 1 - veil.h * vz * (1 - veil.down * (veil.back ? 1 - p : p))) * ky).toFixed(3) + 'px) scale(' + (vz * kx).toFixed(6) + ',' + (vz * ky).toFixed(6) + ')' });
                    }
                    A.push({ transform: c[0] }); C.push({ transform: c[1] }); R.push({ borderRadius: c[2] });
                }
                var opt = { duration: ms, easing: 'linear', fill: 'both' }, x = o.animate(A, opt), y = i.animate(C, opt),
                    w = ra || rb ? o.animate(R, opt) : null;                       // (the corners apart, so the movement keeps to transform alone)
                if (veil) veil.el.animate(V, opt);
                L.set(s);
                x.onfinish = function () { if (veil && !veil.back) veil.el.remove(); x.cancel(); y.cancel(); if (w) w.cancel(); if (done) done(); };
                return x;
            },
            fade: function (ms, done, zoom) {
                var x = o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease', fill: 'both' });
                if (zoom) L.to({ box: L.at.box, r: L.at.r, pic: cover(L.at.pic, L.at.pic[2] / L.at.pic[3], .5, .5, zoom) }, ms, [.2, 0, .4, 1]);
                x.onfinish = function () { L.remove(); if (done) done(); };
            },
            // while something is awaited under it: the photo comes slowly nearer instead of standing still
            drift: function (z, ms) {
                var z0 = L.z, an = i.animate([{ transform: css(L.full(z0))[1] }, { transform: css(L.full(z0 * z))[1] }], { duration: ms, easing: 'linear', fill: 'forwards' });
                return { stop: function () { var p = Math.min(1, (an.currentTime || 0) / ms); an.cancel(); L.z = z0 * (1 + (z - 1) * p); L.set(L.full(L.z)); } };
            },
            // the tone the landing place lays over its photo (its ::after), coming on during the flight
            shade: function (place, ms) {
                var w = place && getComputedStyle(place, '::after');
                if (!w || w.content === 'none' || w.display === 'none' || !/gradient/.test(w.backgroundImage)) return;
                var s = document.createElement('div');
                var ph = place.offsetHeight || S[3];                         // (the layer is pressed to the place's height as it lands: the shade is stretched by as much, to lie there as the place's own)
                s.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:' + ph + 'px;opacity:0;transform-origin:0 0;transform:scaleY(' + (S[3] / ph).toFixed(6) + ')';
                s.style.backgroundImage = w.backgroundImage; s.style.backgroundBlendMode = w.backgroundBlendMode; s.style.mixBlendMode = w.mixBlendMode; o.appendChild(s);
                s.animate([{ opacity: 0 }, { opacity: +w.opacity || 1 }], { duration: ms, easing: 'cubic-bezier(.32,0,.12,1)', fill: 'forwards' });
            },
            remove: function () { if (o.parentNode) o.parentNode.removeChild(o); }
        };
        return L;
    }
    window.veroFly = { layer: layer, cover: cover, picOf: picOf, rect: rect, get: get, put: put, reduce: reduce, framed: framed };

    var css = document.createElement('style');
    css.textContent =
        // While the photo lands, the page waits under it finished; its own words come in after.
        // (pgs-still stays on: taking an animation:none away would start the entrance it holds off.)
        'html.pgs-still body{animation:none!important;opacity:1!important}' +
        'html.pgs-arriving :is(.cat-hero-copy,.lh-copy)::before,html.pgs-arriving :is(.cat-hero-copy,.lh-copy)::after,html.pgs-arriving :is(.cat-hero-copy,.lh-copy)>*{animation-play-state:paused!important}' +
        // Browser's own page change: the page left stays whole on the screen until the photo is up on the new one.
        'html.pgs-arriving::view-transition-old(root){animation:pgsHold .09s step-end both;mix-blend-mode:normal;z-index:2}' +
        'html.pgs-arriving::view-transition-group(root){animation-duration:.09s}' +
        'html.pgs-return::view-transition-group(root){animation-duration:.1s}' +
        'html.pgs-return::view-transition-old(root){animation:pgsHold .1s ease both;mix-blend-mode:normal;z-index:2}' +
        'html:is(.pgs-arriving,.pgs-return)::view-transition-new(root){animation:none;opacity:1;mix-blend-mode:normal}' +
        'html:is(.pgs-arriving,.pgs-return) #siteHeader{view-transition-name:none!important}' +
        'html:is(.pgs-arriving,.pgs-return)::view-transition-group(vero-header){display:none}' +
        '@keyframes pgsHold{from{opacity:1}to{opacity:0}}' +
        // Back on the home page: it is simply there, without its entrance.
        'html.pgs-still main.hm{animation:none!important}html.pgs-return main.hm{transition:none!important;opacity:1!important;transform:none!important}' +
        'html.pgs-still :is(#siteHeader .header-left,#siteHeader .logo,#siteHeader .header-right){animation:none!important}';
    root.appendChild(css);

    // ---- A page opened from the slider ----------------------------------------
    var home = /^(feed|index)?(\.html)?$/.test(location.pathname.split('/').pop());
    var shell = !!(document.currentScript && document.currentScript.hasAttribute('data-shell'));
    var d = get('pgs_open', true);
    var file = function (u) { return String(u || '').split(/[?#]/)[0].split('/').pop(); };
    if (d && (Date.now() - d.t > 9000 || !d.img)) { d = null; get('pgs_open'); }
    if (shell) {
        // From a page of the browser: that page stays on the screen until this one has something to show, then it fades.
        if (!reduce) css.textContent += '@view-transition{navigation:auto}::view-transition-group(root){animation-duration:.3s}' + (d ? '::view-transition-old(root){animation:pgsHold .09s step-end both;mix-blend-mode:normal;z-index:2}::view-transition-new(root){animation:none;mix-blend-mode:normal}' : '');
        // The app's frame opened straight on such a page (Events, from a browser): the photo holds the
        // screen here until the page inside has it too.
        if (d && !reduce && matchMedia('(max-width: 460px), (pointer: coarse)').matches) {
            var sl = layer(d); sl.set(sl.full(sl.z)); root.appendChild(sl.el);
            window.__pgsShellDone = function () { setTimeout(sl.remove, 60); window.__pgsShellDone = null; };
            setTimeout(function () { if (window.__pgsShellDone) window.__pgsShellDone(); }, 4000);
        }
        return;
    }
    if (d && file(d.url) === file(location.pathname) && !(window.self === window.top && file(d.url) === 'events.html')) { get('pgs_open'); arrive(d); }

    function arrive(d) {
        if (reduce) return;
        root.classList.add('pgs-arriving', 'pgs-still');
        var L = layer(d); L.set(L.full(L.z)); root.appendChild(L.el);
        // The app's frame shows this page once the photo has finished growing on the page before it.
        var left = Math.max(0, d.t + (d.dur || 0) + 30 - Date.now());
        var up = Promise.all([new Promise(function (r) { setTimeout(r, left); }), L.img.decode ? L.img.decode().catch(function () {}) : 0]);
        if (framed && !window.__pfHold) window.__pfHold = up;
        var shown = !framed ? Promise.resolve() : new Promise(function (r) { addEventListener('vero:shown', r, { once: true }); setTimeout(r, left + 2200); });
        var vt = new Promise(function (r) {
            if (framed || !('onpagereveal' in window)) return r();
            addEventListener('pagereveal', function (e) { if (e.viewTransition) e.viewTransition.finished.then(r, r); else r(); }, { once: true });
            setTimeout(r, 1500);
        });
        var built = new Promise(function (r) { if (document.readyState !== 'loading') r(); else addEventListener('DOMContentLoaded', r); });
        built.then(L.fit);
        var drift = null, gone = false;
        shown.then(function () { requestAnimationFrame(function () { if (!gone) drift = L.drift(1.03, 2400); }); });
        var cap = new Promise(function (r) { setTimeout(r, 4500); });
        Promise.race([cap, Promise.all([up, shown, vt, built]).then(function () {
            var im = hero(d.img);
            return im && im.decode ? Promise.race([im.decode().catch(function () {}), new Promise(function (r) { setTimeout(r, 500); })]) : 0;
        })]).then(function () { requestAnimationFrame(function () { requestAnimationFrame(land); }); });
        function land() {
            if (gone) return; gone = true; if (drift) drift.stop(); L.fit();
            var im = hero(d.img), box = im && im.closest('.cat-hero, .lh-hero');
            var end = function () { root.classList.remove('pgs-arriving'); };
            var next = box && [].filter.call(box.parentNode.children, function (el) { return box.compareDocumentPosition(el) & 4 && el.getClientRects().length; });
            var H = L.S[3], top = next && next.length ? next[0].getBoundingClientRect().top : H;
            if (!im || !box || !next.length || scrollY > 4 || (H - top < 24 && !box.classList.contains('hx-full'))) {
                // no photo of its own to stay in: on into the picture as it clears, and the page comes up
                end(); L.fade(320, null, 1.12); rise([document.querySelector('main')], 90, 0, true); return;
            }
            // We are inside the picture now: the page's photo is set exactly as the flying one (still, no
            // stepping back), and the rest of the site comes up over it from below.
            var an = [];
            [].forEach.call(box.querySelectorAll('.cat-hero-img, .lh-pic'), function (m) { an = an.concat(m.getAnimations ? m.getAnimations() : []); });
            an.forEach(function (a) { try { a.pause(); } catch (e) {} });
            match(box, im, L.at.pic, d.ar);
            dispatchEvent(new Event('vero:landed'));                                 // (assets/hero-ink.js: the words' colour by where the photo lies now)
            an.forEach(function (a) { try { a.play(); } catch (e) {} });
            // the flying photo goes into the hero, behind its words, so that they can come up over it at once
            var words = [].slice.call(box.querySelectorAll('.cat-hero-copy > *'));
            words.forEach(function (w) { w.style.animation = 'none'; });
            box.insertBefore(L.el, box.querySelector('.cat-hero-copy')); L.el.style.zIndex = 1;
            L.shade(box, RISE * .8);
            end();
            if (H - top >= 24) { rise(next, H - top, 0); rise([].slice.call(next[0].children), 46, 70); }
            rise(words, 40, 80, true);
            var head = document.querySelector('.page-header, #siteHeader');
            if (head && !reduce) head.animate([{ translate: '0 -16px', filter: 'opacity(0)' }, { translate: '0 0', filter: 'opacity(1)' }], { duration: RISE * .8, delay: 90, easing: 'cubic-bezier(' + UP.join(',') + ')', fill: 'backwards' });
            var out = false, leave = function () { if (out) return; out = true; removeEventListener('scroll', leave); L.fade(110); };
            addEventListener('scroll', leave, { passive: true });
            L.to({ box: [0, 0, L.S[2], Math.min(top, H)], pic: L.at.pic }, RISE, UP, leave);
        }
    }
    // The page's parts come up from below into their places, one a little after the other.
    var RISE = 460, UP = [.32, 0, .12, 1];
    function rise(list, by, delay, fade) {
        if (reduce) return;
        list.filter(function (el) { return el && el.animate && el.getClientRects().length && getComputedStyle(el).position !== 'fixed'; }).slice(0, 8).forEach(function (el, k) {
            var from = { translate: '0 ' + by + 'px' }, to = { translate: '0 0' };
            if (fade) { from.filter = 'opacity(0)'; to.filter = 'opacity(1)'; }      // (some words hold their opacity with !important)
            el.animate([from, to], { duration: RISE, delay: delay + k * 35, easing: 'cubic-bezier(' + UP.join(',') + ')', fill: 'backwards' });
        });
    }
    // The hero's picture (cover in its box) moved and scaled to lie exactly where the flying one is. By `transform`,
    // which the page's own slow drift (`scale`) and scroll parallax (`translate`) go on working on top of.
    function match(box, im, want, ar) {
        var cur = picOf(im, ar), r = im.getBoundingClientRect(), a = r.width / (im.offsetWidth || r.width), s = want[3] / cur[3];
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var x = (want[0] + want[2] / 2 - cx - s * (cur[0] + cur[2] / 2 - cx)) / a, y = (want[1] + want[3] / 2 - cy - s * (cur[1] + cur[3] / 2 - cy)) / a;
        // A wide screen: the photo is far taller than its box and the box cuts it, so moving the box would leave the hero's foot
        // without a picture. The photo is moved inside its box instead (object-position).
        var py = cur[3] - r.height > 2 ? (want[1] - (cy - s * r.height / 2)) / (s * (r.height - cur[3])) : -1, pos = '';
        if (py >= 0 && py <= 1) { y = 0; pos = getComputedStyle(im).objectPosition.split(' ')[0] + ' ' + (py * 100).toFixed(3) + '%'; }
        [].forEach.call(box.querySelectorAll('.cat-hero-img, .lh-pic'), function (m) { if (pos) m.style.setProperty('object-position', pos, 'important'); m.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')'; });
    }
    // The page's hero photo, if it is the slider's.
    function hero(src) {
        var im = document.getElementById('catHeroImg'); if (!im || !im.getClientRects().length) return null;
        var n = String(src || '').split('?')[0];
        return !src || (im.getAttribute('src') || '').split('?')[0] === n ? im : null;
    }

    // ---- Leaving that page: where its photo is, so that Back can take it home ----
    window.__pgsLeave = function () {
        if (home) return;
        var from = get('pgs_from', true), im = from && hero(from.img), box = im && im.closest('.cat-hero');
        get('pgs_back');
        if (!im || !box || !im.naturalWidth) return;
        var b = rect(box); if (b[1] < -b[3] * .3) return;                    // scrolled well past it: a plain cross-fade
        var ar = im.naturalWidth / im.naturalHeight;
        put('pgs_back', { img: from.img, S: screenBox(), ar: ar, box: b, pic: picOf(im, ar), t: Date.now() });
    };
    if (!framed) {
        addEventListener('pageswap', function () { window.__pgsLeave(); });
        addEventListener('pagehide', function () { if (!('onpageswap' in window)) window.__pgsLeave(); });
    }

    // ---- Home again -----------------------------------------------------------------
    if (!home) return;
    if (!framed) addEventListener('pagehide', function () { put('vero_home_y', Math.round(scrollY)); });
    var retT = 0;
    function returning(ms) { root.classList.add('pgs-return'); clearTimeout(retT); retT = setTimeout(function () { root.classList.remove('pgs-return'); }, ms); }
    // as it was left (the browser, or the app's frame, kept it)
    addEventListener('pageshow', function (e) { if (e.persisted) { window.__pgsVT = null; returning(1400); } });
    addEventListener('pagereveal', function (e) { window.__pgsVT = e.viewTransition || null; });
    // or loaded anew
    var nav = null;
    try { nav = performance.getEntriesByType('navigation')[0]; } catch (e) {}
    var ret = framed ? get('vero_ret') : nav && nav.type === 'back_forward';
    if (ret) {
        window.__veroReturn = true; root.classList.add('pgs-still'); returning(2600);
        // It is not drawn before it is whole and scrolled to where it was: until then the page left stays on the screen.
        var hy = framed ? ret.y : get('vero_home_y', true);
        try { var ex = document.createElement('link'); ex.rel = 'expect'; ex.setAttribute('blocking', 'render'); ex.href = '#feedEnd'; document.head.appendChild(ex); } catch (e) {}
        window.__veroHomeAt = function () { if (hy > 0) scrollTo({ top: hy, behavior: 'instant' }); };      // called at the end of the page, before it is first drawn
        addEventListener('DOMContentLoaded', window.__veroHomeAt);
        var bk = get('pgs_back', true);
        if (bk && Date.now() - bk.t < 9000 && !reduce) {
            var hl = window.__pgsHome = layer(bk); hl.set({ box: bk.box, pic: bk.pic }); root.appendChild(hl.el);
            if (framed && hl.img.decode) window.__pfHold = hl.img.decode().catch(function () {});
            setTimeout(function () { if (window.__pgsHome) { window.__pgsHome = null; hl.fade(300); } }, 3500);       // never left covering the page
        }
    }
})();
