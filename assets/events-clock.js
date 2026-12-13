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
        // the watch itself, in its parts: dial, hands (live time), case + strap. Their shared centre is the pin where we fall in.
        var Fz = Math.min(innerWidth * 1.12, 560), PYf = 515 / 1024, now = new Date(), mi = now.getMinutes() + now.getSeconds() / 60, hr = (now.getHours() % 12) + mi / 60;
        var parts = [['back', 1.22, 0], ['dial', 1, 0], ['hour', 1.02, hr * 30], ['minute', 1.035, mi * 6], ['case', 1.25, 0]], layers = [];
        parts.forEach(function (q) {
            var im = document.createElement('img'); im.className = 'ec-photo'; im.alt = ''; im.draggable = false; im.src = 'assets/hero/watch-' + q[0] + '.png?v=6';
            im.style.cssText = 'width:' + Fz + 'px;height:' + Fz + 'px;left:' + (innerWidth / 2 - Fz / 2) + 'px;top:' + (innerHeight / 2 - Fz * PYf) + 'px;transform-origin:50% ' + (PYf * 100) + '%';
            mask.appendChild(im); layers.push({ im: im, s: q[1], rot: q[2] - 90 });
        });
        var W = Fz * 500 / 1024;
        var L = { ph: layers[0].im, layers: layers };
        // the real cap is silver with a hole; we draw it over the photo's own, so it can keep growing after the photo has given out
        var top = el('svg', { viewBox: '-200 -200 400 400', class: 'ec-top', 'aria-hidden': 'true' });
        var defs = el('defs', {}, top);
        o.appendChild(top);
        L.hub = el('g', {}, top);
        el('path', { d: 'M0 -5.4a5.4 5.4 0 1 0 .01 0zM0 -3.6a3.6 3.6 0 1 1-.01 0z', 'fill-rule': 'evenodd', fill: '#0a0a0a' }, L.hub);
        L.pulse = el('circle', { r: 14, class: 'ec-pulse' }, top);
        L.k0 = (9 * Fz / 1024) / 5.4;
        return { o: o, mask: mask, top: top, L: L, hint: o.querySelector('.ec-hint'), skip: o.querySelector('.ec-skip') };
    }

    var C, p = 0, raf = 0, tw = null, done = false, auto = 0;
    var RH = 3.6, SEND = 1;
    function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
    function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

    function draw() {
        var e = ease(p), L = C.L;
        var S = Math.exp(Math.log(SEND) * e);                    // the cap's own zoom
        // one camera into the pin: each part at its own depth (S^k), so the case flies past first, then the hands, then the dial
        L.layers.forEach(function (q, i) {
            var z = Math.exp(Math.log(S) * q.s), op = i === 0 ? (S > 10 ? 0 : 1) : q.s >= 1.2 ? (z > 70 ? 0 : 1) : q.s > 1 ? 1 - sm(9, 20, S) : (S > 14 ? 0 : 1);
            q.im.style.opacity = op; q.im.style.visibility = op ? '' : 'hidden';
            if (op) q.im.style.transform = 'translate3d(0,0,0) scale(' + z.toFixed(4) + ') rotate(' + q.rot.toFixed(2) + 'deg)';
        });
        C.mask.style.backgroundColor = S > 12 ? '#dcd8cd' : '#fff';
        L.hub.style.transform = 'scale(' + (S * L.k0).toFixed(3) + ')';
        C.top.style.opacity = 1 - sm(.92, .99, e);
        var R = RH * L.k0 * S;                                   // the cap's hole = the window onto the page
        var m = 'radial-gradient(circle at 50% 50%, transparent ' + R.toFixed(1) + 'px, #000 ' + (R + .6).toFixed(1) + 'px)';
        C.mask.style.webkitMaskImage = m; C.mask.style.maskImage = m;
        C.hint.style.opacity = p > .02 ? 0 : 1; C.skip.style.opacity = p > .02 ? 0 : 1;
        L.pulse.style.display = p > .02 ? 'none' : '';
    }
    function hands() {}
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
        C = build(); SEND = Math.max(60, 480 / (RH * C.L.k0)); document.body.appendChild(C.o); root.classList.add('ec-on'); root.classList.remove('ec-pre'); loop();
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
