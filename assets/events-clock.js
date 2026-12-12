/* moravchick — Events: a fine-line clock, and a parallax fall into its centre screw.
   The screw head is a window onto the events collection; the zoom opens it to the whole screen.
   Layers scale at different rates (outer rings fastest, the screw exactly as the hole), strokes stay hairlines. */
(function () {
    'use strict';
    var root = document.documentElement;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the site itself runs inside the phone frame (named 'vero-phone'); other iframes (the slider's previews) never play it
    var skip = reduce || location.hash || /[?&]clock=0/.test(location.search) || (window.self !== window.top && window.name !== 'vero-phone');

    // ---- the way on: the collection → the feed (always available) ----
    function wireEnter() {
        var a = document.getElementById('evEnter'); if (!a) return;
        a.addEventListener('click', function (e) {
            if (reduce) return;
            e.preventDefault();
            var r = a.querySelector('.ring').getBoundingClientRect();
            var d = document.createElement('div'); d.id = 'ecGo';
            d.style.left = (r.left) + 'px'; d.style.top = (r.top) + 'px';
            document.body.appendChild(d);
            var k = Math.ceil(Math.hypot(innerWidth, innerHeight) / 32);
            requestAnimationFrame(function () { requestAnimationFrame(function () { d.style.transform = 'scale(' + k + ')'; }); });
            setTimeout(function () { location.href = a.getAttribute('href'); }, 720);
        });
    }
    if (document.readyState !== 'loading') wireEnter(); else document.addEventListener('DOMContentLoaded', wireEnter);
    if (skip) { root.classList.remove('ec-pre'); return; }

    // ---- the clock ----
    var NS = 'http://www.w3.org/2000/svg';
    function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
    function build() {
        var o = document.createElement('div'); o.id = 'evClock'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Clock — tap to enter events');
        o.innerHTML = '<div class="ec-mask"></div><button class="ec-skip" type="button">Skip</button><div class="ec-hint">Tap the centre<i></i></div>';
        var mask = o.firstChild;
        var svg = el('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' });
        mask.appendChild(svg);
        var L = {};
        var defs = el('defs', {}, svg);
        var g1 = el('linearGradient', { id: 'ecCase', x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
        [['0', '#fafafa'], ['.35', '#bdbdbd'], ['.6', '#f2f2f2'], ['1', '#8d8d8d']].forEach(function (st) { el('stop', { offset: st[0], 'stop-color': st[1] }, g1); });
        var g2 = el('linearGradient', { id: 'ecStrap', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        [['0', '#0b0b0b'], ['.5', '#242424'], ['1', '#0b0b0b']].forEach(function (st) { el('stop', { offset: st[0], 'stop-color': st[1] }, g2); });
        L.ring = el('g', {}, svg); L.dial = el('g', {}, svg); L.ticks = el('g', {}, svg); L.hands = el('g', {}, svg);
        // the watch: black leather above and below, a silver crown, a polished case
        el('rect', { x: -80, y: -520, width: 160, height: 350, fill: 'url(#ecStrap)' }, L.ring);
        el('rect', { x: -80, y: 170, width: 160, height: 350, fill: 'url(#ecStrap)' }, L.ring);
        el('rect', { x: 188, y: -9, width: 15, height: 18, rx: 2, fill: 'url(#ecCase)', stroke: 'rgba(0,0,0,.35)', 'stroke-width': .6 }, L.ring);
        el('path', { d: 'M0 -192a192 192 0 1 0 .01 0zM0 -178a178 178 0 1 1-.01 0z', 'fill-rule': 'evenodd', fill: 'url(#ecCase)' }, L.ring);
        el('circle', { r: 192, fill: 'none', stroke: 'rgba(0,0,0,.35)', 'stroke-width': .6 }, L.ring);
        el('circle', { r: 178, fill: 'none', stroke: 'rgba(0,0,0,.3)', 'stroke-width': .6 }, L.ring);
        // the dial
        el('circle', { r: 178, fill: '#e9e6df' }, L.dial);
        // the minute track and the twelve hour lines
        el('circle', { r: 164, class: 'ln' }, L.ticks); el('circle', { r: 152, class: 'ln' }, L.ticks);
        for (var i = 0; i < 60; i++) {
            var a1 = i * 6 * Math.PI / 180;
            el('line', { x1: Math.sin(a1) * 152, y1: -Math.cos(a1) * 152, x2: Math.sin(a1) * 164, y2: -Math.cos(a1) * 164, class: 'ln soft' }, L.ticks);
        }
        for (var h = 0; h < 12; h++) {
            var b1 = h * 30 * Math.PI / 180;
            el('line', { x1: Math.sin(b1) * 112, y1: -Math.cos(b1) * 112, x2: Math.sin(b1) * 152, y2: -Math.cos(b1) * 152, class: 'ln heavy' }, L.ticks);
        }
        // two black hands, as real strokes of the case: they grow with the zoom
        L.hh = el('g', {}, L.hands); el('path', { d: 'M-1.7 16L-1.1 -88L1.1 -88L1.7 16z', fill: '#0a0a0a' }, L.hh);
        L.mh = el('g', {}, L.hands); el('path', { d: 'M-1.2 18L-.7 -134L.7 -134L1.2 18z', fill: '#0a0a0a' }, L.mh);
        L.sh = el('g', {}, L.hands);
        // the centre where the hands meet: a black cap, with the page showing through its middle
        var top = el('svg', { viewBox: '-200 -200 400 400', class: 'ec-top', 'aria-hidden': 'true' });
        o.appendChild(top);
        L.hub = el('g', {}, top);
        el('path', { d: 'M0 -5.4a5.4 5.4 0 1 0 .01 0zM0 -3.6a3.6 3.6 0 1 1-.01 0z', 'fill-rule': 'evenodd', fill: '#0a0a0a' }, L.hub);
        L.slot = el('g', {}, L.hub);
        L.pulse = el('circle', { r: 14, class: 'ec-pulse' }, top);
        return { o: o, mask: mask, svg: svg, top: top, L: L, hint: o.querySelector('.ec-hint'), skip: o.querySelector('.ec-skip') };
    }

    var C, p = 0, raf = 0, tw = null, done = false, auto = 0;
    var SMAX = 140, RH = 3.6;
    function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
    function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

    function draw() {
        var e = ease(p), px = C.svg.getBoundingClientRect().width / 400;
        function sc(n, ex) { return Math.exp(Math.log(SMAX) * e * ex); }
        var L = C.L, fade = 1 - sm(.5, .8, e);
        L.ring.style.transform = 'scale(' + sc('r', 1.3) + ')'; L.ring.style.opacity = fade;
        L.ticks.style.transform = 'scale(' + sc('t', 1.18) + ')'; L.ticks.style.opacity = fade;
        L.dial.style.transform = 'scale(' + sc('d', 1.06) + ')'; L.dial.style.opacity = 1 - sm(.6, .86, e);
        L.hands.style.transform = 'scale(' + sc('h', 1.03) + ')'; L.hands.style.opacity = 1 - sm(.72, .92, e);
        var s = sc('b', 1);
        L.hub.style.transform = 'scale(' + s + ')';
        C.top.style.opacity = 1 - sm(.9, .99, e);
        var R = RH * s * px;                                   // the screw head's inside = the window
        var m = 'radial-gradient(circle at 50% 50%, transparent ' + R.toFixed(1) + 'px, #000 ' + (R + .6).toFixed(1) + 'px)';
        C.mask.style.webkitMaskImage = m; C.mask.style.maskImage = m;
        C.hint.style.opacity = p > .02 ? 0 : 1; C.skip.style.opacity = p > .02 ? 0 : 1;
        C.L.pulse.style.display = p > .02 ? 'none' : '';
    }
    function hands() {
        var n = new Date(), ms = n.getMilliseconds(), s = n.getSeconds() + ms / 1000, m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60;
        C.L.hh.setAttribute('transform', 'rotate(' + (h * 30).toFixed(2) + ')');
        C.L.mh.setAttribute('transform', 'rotate(' + (m * 6).toFixed(2) + ')');
        C.L.sh.setAttribute('transform', 'rotate(' + (s * 6).toFixed(2) + ')');
    }
    function loop() { raf = 0; if (done) return; hands(); draw(); raf = requestAnimationFrame(loop); }

    function to(target, ms, cb) {
        var from = p, t0 = performance.now(), d = Math.max(240, ms * Math.abs(target - from)); tw = 1;
        (function st(now) {
            if (tw !== 1) return;
            var k = Math.min(1, (now - t0) / d); p = from + (target - from) * k;
            if (k < 1) requestAnimationFrame(st); else { tw = null; if (cb) cb(); }
        })(t0);
    }
    function enter() {
        if (done || tw) return; clearTimeout(auto);
        to(1, 2600, function () { finish(); });
    }
    function finish() {
        if (done) return; done = true; clearTimeout(auto);
        root.classList.remove('ec-on');
        C.o.style.transition = 'opacity .35s ease'; C.o.style.opacity = '0';
        setTimeout(function () { if (C.o.parentNode) C.o.parentNode.removeChild(C.o); }, 400);
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
    }

    function start() {
        C = build(); document.body.appendChild(C.o); root.classList.add('ec-on'); root.classList.remove('ec-pre'); loop();
        var sy = 0, sx = 0, drag = false, moved = false, base = 0;
        C.o.addEventListener('pointerdown', function (e) { if (done || tw) return; sy = e.clientY; sx = e.clientX; drag = true; moved = false; base = p; clearTimeout(auto); });
        addEventListener('pointermove', function (e) {
            if (!drag || done) return;
            var dy = sy - e.clientY; if (Math.abs(dy) > 8 || Math.abs(e.clientX - sx) > 8) moved = true;
            if (moved) p = Math.max(0, Math.min(1, base + dy / (innerHeight * .7)));
        });
        addEventListener('pointerup', function () {
            if (!drag || done) return; drag = false;
            if (!moved || p > .18) { if (p >= 1) finish(); else enter(); } else to(0, 900, function () { auto = setTimeout(enter, 6000); });
        });
        C.o.addEventListener('wheel', function (e) { if (done || tw) return; p = Math.max(0, Math.min(1, p + e.deltaY / 1400)); clearTimeout(auto); clearTimeout(C.wt); C.wt = setTimeout(function () { if (p > .22) enter(); else to(0, 700); }, 220); }, { passive: true });
        addEventListener('keydown', function (e) { if (!done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); enter(); } if (!done && e.key === 'Escape') finish(); });
        C.skip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        C.skip.addEventListener('click', function (e) { e.stopPropagation(); finish(); });
        auto = setTimeout(enter, 6500);   // left alone, it falls in by itself
    }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
