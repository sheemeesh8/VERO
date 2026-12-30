/* ------------------------------------------------------------------
   moravchick — the colour of the words on a hero photo (assets/hero-caption.css).
   There is no shade over the photos, so the words are white or dark by what is
   really behind them: the photo is looked at under every line, and under the
   header's name and icons, as it lies on the screen now. Where neither colour
   is clear all along, the letters get a soft glow of the other one.
   A shop's own cover is treated the same way.

     sets on .hx: data-ink (the words), data-head (the name), data-icons (the header's icons): "dark" or "white",
     and data-glow, data-head-glow, data-icons-glow
     .hx[data-fixed] keeps what the page wrote; data-fixed="icons" keeps the icons' alone.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var WHITE = 1, DARK = .0065, loaded = {};
    function lum(r, g, b) {
        function f(v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
        return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
    }
    function place(v) { return /%$/.test(v) ? parseFloat(v) / 100 : .5; }
    // The photo and where all of it lies: { im, x, y, w, h }.
    function photo(hx) {
        var film = document.querySelector('.has-video > video.hero-video'), im = [].filter.call(hx.querySelectorAll('img.hx-pic, img.cat-hero-img'), function (i) { return i.getClientRects().length && getComputedStyle(i).opacity > .5; })[0], el = im, pos;
        if (film && film.parentNode.contains(hx) && film.videoWidth) { im = el = film; pos = getComputedStyle(film).objectPosition; }
        else if (im) pos = getComputedStyle(im).objectPosition;
        else {
            el = hx;
            var cs = getComputedStyle(el), u = (cs.backgroundImage.match(/url\((["']?)(.*?)\1\)/) || [])[2]; if (!u) return null;
            pos = cs.backgroundPosition;
            im = loaded[u]; if (!im) { im = loaded[u] = new Image(); im.onload = look; im.src = u; }
        }
        var nw = im.videoWidth || im.naturalWidth, nh = im.videoHeight || im.naturalHeight; if (!nw || (im.tagName === 'IMG' && !im.complete)) return null;
        var r = el.getBoundingClientRect(), k = Math.max(r.width / nw, r.height / nh), p = (pos || '').split(' ');
        return { im: im, w: nw * k, h: nh * k, x: r.left + (r.width - nw * k) * place(p[0]), y: r.top + (r.height - nh * k) * place(p[1]) };
    }
    function lines(els) {
        var out = [];
        [].forEach.call(els, function (e) {
            if (!e.getClientRects().length) return;
            var g = document.createRange(); g.selectNodeContents(e);
            var rs = [].filter.call(g.getClientRects(), function (r) { return r.width > 2; }); if (rs.length) out.push(rs);
        });
        return out;
    }
    function look() {
        var y = window.scrollY, words = y <= 60;                                 // (on the way down only the header's: the photo moves under it)
        [].forEach.call(document.querySelectorAll('.hx:not([data-fixed=""])'), function (hx) {
            var p = photo(hx), b = hx.getBoundingClientRect(); if (!p || !b.width || b.bottom < 90) return;
            var W = 128, k = W / b.width, H = Math.max(1, Math.round(b.height * k)), c = document.createElement('canvas'), x, d;
            c.width = W; c.height = H; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'medium';
            try { x.drawImage(p.im, (p.x - b.left) * k, (p.y - b.top) * k, p.w * k, p.h * k); d = x.getImageData(0, 0, W, H).data; } catch (e) { return; }
            // how much of what is under these lines is too near to white, and to the dark ink (0-1, each line alike;
            // then the worst of the lines)
            function near(groups, need) {
                var w = 0, k2 = 0, w1 = 0, k1 = 0;
                groups.forEach(function (rs, g) {
                    var n = 0, a = 0, z = 0, min = need[g] || need[need.length - 1];
                    rs.forEach(function (r) {
                        for (var j = Math.max(0, Math.round((r.top - b.top) * k)); j < Math.min(H, Math.round((r.bottom - b.top) * k)); j++)
                            for (var i = Math.max(0, Math.round((r.left - b.left) * k)); i < Math.min(W, Math.round((r.right - b.left) * k)); i++) {
                                var q = (j * W + i) * 4, l = lum(d[q], d[q + 1], d[q + 2]); n++;
                                if ((WHITE + .05) / (l + .05) < min) a++; if ((l + .05) / (DARK + .05) < min) z++;
                            }
                    });
                    if (n) { w += a / n; k2 += z / n; w1 = Math.max(w1, a / n); k1 = Math.max(k1, z / n); }
                });
                return groups.length ? [w / groups.length, k2 / groups.length, w1, k1] : null;
            }
            function set(s, ink, glow, was) {
                if (!s) return;
                var dark = (hx.getAttribute(ink) || was) === 'dark';
                if (Math.abs(s[0] - s[1]) > .08) dark = s[1] < s[0];                  // (as good as each other: as it was)
                hx.setAttribute(ink, dark ? 'dark' : 'white'); hx.toggleAttribute(glow, (dark ? s[3] : s[2]) > .06);
            }
            if (words) set(near(lines(hx.querySelectorAll('.hx-k, .hx-t, .hx-d')), [3.5, 2.6, 3.5]), 'data-ink', 'data-glow');
            var head = document.querySelector('.page-header.ph-overlay[data-brand]');
            if (!head) return;
            var was = hx.getAttribute('data-head');
            set(near(lines(head.querySelectorAll('.ph-name')), [2.4]), 'data-head', 'data-head-glow');
            if (hx.getAttribute('data-fixed') === 'icons') return;
            var ic = [].map.call(head.querySelectorAll('.tb-ico svg, .ph-back svg'), function (s) { return [s.getBoundingClientRect()]; }).filter(function (r) { return r[0].width; });
            set(near(ic, [2.4]), 'data-icons', 'data-icons-glow', was);
        });
    }
    var t = 0;
    function soon() { clearTimeout(t); t = setTimeout(look, 60); }
    look();
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG' && e.target.closest('.hx')) look(); }, true);
    document.addEventListener('playing', function (e) { if (e.target && e.target.classList.contains('hero-video')) soon(); }, true);
    addEventListener('vero:landed', look);                                      // the slider's photo has come into the hero (assets/page-handoff.js)
    addEventListener('resize', soon);
    var due = 0;
    addEventListener('scroll', function () { if (!due) due = setTimeout(function () { due = 0; look(); }, 140); }, { passive: true });
    addEventListener('load', soon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    [].forEach.call(document.querySelectorAll('.hx'), function (hx) {           // a cover that is set or changed later
        new MutationObserver(soon).observe(hx, { attributes: true, attributeFilter: ['style', 'class'] });
    });
})();
