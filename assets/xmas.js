/* ------------------------------------------------------------------
   moravchick — Christmas on the home page (feed.html). One file: take
   the <script> out and the page is as it was. By itself it shows from
   1 December to 6 January (?xmas=1 / ?xmas=0 to force it).

   · the hero: snow falls over the film and gathers along its lower edge,
     so the white page below begins as snow; a string of lights above
   · The Christmas edit: a fir engraved in fine lines, drawn in as you
     reach it, with its baubles and lights
   · ornaments on threads above Just landed, a bow on the red card, and a
     star on the 25th in the calendar
------------------------------------------------------------------ */
(function () {
    'use strict';
    var d = new Date(), force = /[?&]xmas=([01])/.exec(location.search);
    if (force ? force[1] === '0' : !(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6))) return;

    var INK = '#22392d', RED = '#6e1f2a', GOLD = '#b8945a';
    var calm = false;
    try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(JSON.parse(localStorage.getItem('vero_settings')) || {}).reduceMotion; } catch (e) {}
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function n1(v) { return v.toFixed(1); }
    function el(html) { var t = document.createElement('div'); t.innerHTML = html; return t.firstElementChild; }

    var N = ''; for (var k = 0; k < 14; k++) N += ':not(#xm' + k + ')';
    var css = document.createElement('style');
    css.id = 'xmas-css';
    css.textContent =
        'html' + N + ' #hmHeroCap > .xm-hero{display:block !important;position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}' +
        '.xm-hero canvas{position:absolute;inset:0;width:100%;height:100%}' +
        '.xm-drift{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:44px;display:block;transform-origin:50% 100%}' +
        '.xm-drift path{fill:#fff}' +
        '.xm-lights{position:absolute;left:0;top:66px;width:100%;height:auto;display:block;overflow:visible}' +
        'html.vero-night .xm-lights{filter:invert(1) hue-rotate(180deg)}' +
        // turned pages (night): these read as the same burgundy and gold there
        'html.vero-night :is(.xm-tree,.xm-hang) [fill="' + RED + '"]{fill:#ee9aa6}html.vero-night :is(.xm-tree,.xm-hang) [fill="' + GOLD + '"]{fill:#7b560e}' +
        '.xm-edit{display:block;box-sizing:border-box;width:100vw;max-width:100%;margin:26px auto 34px;padding:0 22px;text-align:center}' +
        '.xm-tree{display:block;width:min(74vw,330px);height:auto;margin:0 auto;overflow:visible}' +
        '.xm-e' + N + '{margin:22px 0 0;font:500 9px/1.4 Raleway,Inter,"Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif !important;letter-spacing:.3em !important;text-transform:uppercase;color:' + RED + ' !important}' +
        '.xm-t' + N + '{margin:10px 0 0;font:300 34px/1.12 Raleway,Inter,"Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif !important;letter-spacing:0 !important;text-transform:none;color:#16150f !important}' +
        '.xm-p' + N + '{margin:10px 0 0;font:400 12.5px/1.6 Raleway,Inter,"Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif !important;color:#6b665d !important}' +
        '.xm-a' + N + '{display:inline-block;margin-top:18px;padding:6px 0 7px;font:500 10px/1.3 Raleway,Inter,"Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif !important;letter-spacing:.24em !important;text-transform:uppercase;text-decoration:none;color:#16150f !important;border-bottom:1px solid #16150f}' +
        '.xm-hang{display:block;width:100%;height:auto;margin:0;overflow:visible}' +
        '.xm-bow{position:absolute;left:50%;top:-13px;width:54px;height:32px;margin-left:-29px;overflow:visible;pointer-events:none}' +
        '.ecal-d[data-d$="-12-25"]{position:relative}' +
        '.ecal-d[data-d$="-12-25"]::before{content:"";position:absolute;left:50%;bottom:-3px;width:11px;height:11px;margin-left:-5.5px;background:' + GOLD + ';clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%)}' +
        '@keyframes xmTw{0%,100%{opacity:1}50%{opacity:.28}}@keyframes xmSway{0%,100%{transform:rotate(-2.4deg)}50%{transform:rotate(2.4deg)}}' +
        '@keyframes xmGather{from{transform:scaleY(.12)}to{transform:none}}' +
        (calm ? '' :
        '.xm-tw{animation:xmTw 3.2s ease-in-out infinite}' +
        '.xm-sway{animation:xmSway 5s ease-in-out infinite}' +
        '.xm-drift{animation:xmGather 16s cubic-bezier(.2,.6,.3,1) both}' +
        '.xm-ecalstar{}.ecal-d[data-d$="-12-25"]::before{animation:xmTw 3s ease-in-out infinite}' +
        // drawn in as you reach it
        '.xm-tree .xm-b{stroke-dasharray:140;stroke-dashoffset:140;transition:stroke-dashoffset 1.5s cubic-bezier(.3,.6,.2,1)}' +
        '.xm-tree .xm-n{stroke-dasharray:14;stroke-dashoffset:14;transition:stroke-dashoffset .9s ease}' +
        '.xm-tree .xm-o{opacity:0;transition:opacity .7s ease}' +
        '.xm-in .xm-b,.xm-in .xm-n{stroke-dashoffset:0}.xm-in .xm-o{opacity:1}' +
        '.xm-words>*{opacity:0;translate:0 14px;transition:opacity .8s ease,translate .9s cubic-bezier(.22,1,.36,1)}' +
        '.xm-in .xm-words>*{opacity:1;translate:0 0}' +
        '.xm-words>:nth-child(1){transition-delay:.5s}.xm-words>:nth-child(2){transition-delay:.6s}.xm-words>:nth-child(3){transition-delay:.7s}.xm-words>:nth-child(4){transition-delay:.8s}' +
        '.xm-hang .xm-drop{transform:translateY(-105%);transition:transform 1.4s cubic-bezier(.22,1,.36,1)}.xm-hang.xm-in .xm-drop{transform:none}');
    document.head.appendChild(css);

    /* ---- one ornament on its thread: (x, y) is where the thread is tied ---- */
    function bauble(x, y, len, r, kind, delay) {
        var cy = y + len + r + 4, g = '<g class="xm-sway" style="transform-box:view-box;transform-origin:' + n1(x) + 'px ' + n1(y) + 'px;animation-delay:-' + n1(delay || 0) + 's">';
        if (len) g += '<path d="M' + n1(x) + ' ' + n1(y) + 'v' + n1(len) + '" fill="none" stroke="' + GOLD + '" stroke-width=".7"/>';
        g += '<path d="M' + n1(x - r * .22) + ' ' + n1(cy - r) + 'v-' + n1(r * .28) + 'h' + n1(r * .44) + 'v' + n1(r * .28) + 'z" fill="' + GOLD + '"/>';
        if (kind === 'line') {                                            // engraved: a ring, hatched
            g += '<circle cx="' + n1(x) + '" cy="' + n1(cy) + '" r="' + n1(r) + '" fill="#fff" stroke="' + INK + '" stroke-width=".9"/><path fill="none" stroke="' + INK + '" stroke-width=".6" d="';
            for (var i = -3; i <= 3; i++) { var yy = i * r / 4.2, hw = Math.sqrt(r * r - yy * yy); g += 'M' + n1(x - hw) + ' ' + n1(cy + yy) + 'q' + n1(hw) + ' ' + n1(r * .22) + ' ' + n1(hw * 2) + ' 0'; }
            g += '"/>';
        } else {
            g += '<circle cx="' + n1(x) + '" cy="' + n1(cy) + '" r="' + n1(r) + '" fill="' + (kind === 'gold' ? GOLD : RED) + '"/>' +
                '<path d="M' + n1(x - r * .62) + ' ' + n1(cy - r * .05) + 'a' + n1(r * .66) + ' ' + n1(r * .66) + ' 0 0 1 ' + n1(r * .5) + ' -' + n1(r * .58) + '" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="' + n1(Math.max(.7, r * .09)) + '" stroke-linecap="round"/>';
        }
        return g + '</g>';
    }

    /* ---- the fir: boughs that curve down from the trunk, each with its needles ---- */
    function fir() {
        var W = 300, cx = W / 2, top = 40, H = 330, rows = 15, out = '', tips = [];
        for (var r = 0; r < rows; r++) {
            var f = r / (rows - 1), y = top + 6 + Math.pow(f, .92) * (H - 62), w = 12 + f * 118, b = '', nd = '';
            for (var s = -1; s <= 1; s += 2) for (var q = 0; q < 3; q++) {
                var len = w * [1, .66, .34][q] * (.93 + rnd() * .12), x2 = cx + s * len, y2 = y + len * [.34, .5, .74][q] + 4, mx = cx + s * len * .55, my = y + len * [.06, .16, .3][q];
                b += 'M' + cx + ' ' + n1(y) + 'Q' + n1(mx) + ' ' + n1(my) + ' ' + n1(x2) + ' ' + n1(y2);
                if (!q) tips.push([x2, y2, s, r]);
                for (var t = .1; t <= 1; t += 3.1 / Math.max(len, 14)) {
                    var u = 1 - t, px = u * u * cx + 2 * u * t * mx + t * t * x2, py = u * u * y + 2 * u * t * my + t * t * y2;
                    var a = Math.atan2(2 * u * (my - y) + 2 * t * (y2 - my), 2 * u * (mx - cx) + 2 * t * (x2 - mx)), L = (5.5 + rnd() * 4.5) * (.6 + .4 * Math.min(1, len / 60));
                    [-.62, .72].forEach(function (o) { var aa = a + o + (rnd() - .5) * .3; nd += 'M' + n1(px) + ' ' + n1(py) + 'l' + n1(Math.cos(aa) * L) + ' ' + n1(Math.sin(aa) * L); });
                }
            }
            var dl = 'transition-delay:' + (.1 + f * 1.3).toFixed(2) + 's';
            out += '<path class="xm-b" style="' + dl + '" d="' + b + '" stroke-width=".9"/><path class="xm-n" style="' + dl + '" d="' + nd + '" stroke-width=".55"/>';
        }
        var trunk = '<path class="xm-b" d="M' + cx + ' ' + (top - 4) + 'V' + (top + H - 6) + 'M' + (cx - 5) + ' ' + (top + H - 34) + 'l-1.5 40M' + (cx + 5) + ' ' + (top + H - 34) + 'l1.5 40M' + (cx - 1.5) + ' ' + (top + H - 30) + 'v36M' + (cx + 2) + ' ' + (top + H - 30) + 'v36" stroke-width=".9"/>' +
            '<path class="xm-b" style="transition-delay:1.5s" d="M' + (cx - 62) + ' ' + (top + H + 6) + 'q62 -5 124 0M' + (cx - 40) + ' ' + (top + H + 10) + 'q40 -3 80 0" stroke-width=".7"/>';
        var o = '', kinds = ['red', 'gold', 'line'], i = 0;
        [[-.1, 3], [.3, 5], [-.52, 6], [.02, 7.4], [.62, 8.4], [-.34, 9.2], [.28, 10.4], [-.72, 11], [-.06, 11.8], [.72, 12.4], [.4, 13.4], [-.42, 13.6]].forEach(function (p) {
            var f = p[1] / (rows - 1), w = 12 + f * 118, x = cx + p[0] * w, y = top + 8 + Math.pow(f, .92) * (H - 62) + Math.abs(p[0]) * w * .16;
            o += '<g class="xm-o" style="transition-delay:' + (1 + f * .9).toFixed(2) + 's">' + bauble(x, y, 3, 5.4 + (i % 3) * 1.1, kinds[i % 3], i * .7) + '</g>'; i++;
        });
        tips.forEach(function (t, j) {
            if (t[3] > 1 && (j >> 1) % 2 === (j % 2)) return;
            o += '<g class="xm-o" style="transition-delay:' + (1.4 + t[3] * .06).toFixed(2) + 's"><g class="xm-tw" style="animation-delay:-' + n1(rnd() * 3.2) + 's"><circle cx="' + n1(t[0]) + '" cy="' + n1(t[1]) + '" r="5.5" fill="' + GOLD + '" opacity=".18"/><circle cx="' + n1(t[0]) + '" cy="' + n1(t[1]) + '" r="1.9" fill="' + GOLD + '"/></g></g>';
        });
        var st = 'M' + cx + ' 6l3.4 17.2 13.6 4.8 -13.6 4.8L' + cx + ' 50l-3.4 -17.2 -13.6 -4.8 13.6 -4.8z';
        o += '<g class="xm-o" style="transition-delay:1.9s"><path class="xm-tw" d="' + st + '" fill="' + GOLD + '"/></g>';
        return '<svg class="xm-tree" viewBox="0 0 ' + W + ' 384" aria-hidden="true"><g fill="none" stroke="' + INK + '" stroke-linecap="round">' + trunk + out + '</g>' + o + '</svg>';
    }

    /* ---- the string of lights: swags across the film, as many as its width takes ---- */
    function lights(W) {
        var n = Math.max(3, Math.round(W / 130)), p = [], wire = '', bulbs = '';
        for (var q = 0; q <= n; q++) p.push([-8 + (W + 16) * q / n + (q % n ? [8, -8][q % 2] : 0), [6, 2, 12, 0][q % 4]]);
        for (var i = 0; i < n; i++) {
            var a = p[i], b = p[i + 1], mx = (a[0] + b[0]) / 2, my = Math.max(a[1], b[1]) + 58;
            wire += 'M' + a[0] + ' ' + a[1] + 'Q' + mx + ' ' + my + ' ' + b[0] + ' ' + b[1];
            for (var j = 0; j < 6; j++) {
                var t = (j + .5) / 6, u = 1 - t, x = u * u * a[0] + 2 * u * t * mx + t * t * b[0], y = u * u * a[1] + 2 * u * t * my + t * t * b[1];
                bulbs += '<g class="xm-tw" style="animation-delay:-' + n1(rnd() * 3.2) + 's;animation-duration:' + n1(2.4 + rnd() * 2) + 's"><circle cx="' + n1(x) + '" cy="' + n1(y + 6) + '" r="13" fill="url(#xmGlow)"/><path d="M' + n1(x) + ' ' + n1(y + 1) + 'c3.2 3 3.2 8 0 10.4c-3.2 -2.4 -3.2 -7.4 0 -10.4z" fill="#ffe9b8"/></g>';
            }
        }
        return '<svg class="xm-lights" viewBox="0 0 ' + W + ' 80" aria-hidden="true"><defs><radialGradient id="xmGlow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs><path d="' + wire + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/>' + bulbs + '</svg>';
    }

    /* ---- snow over the film; it stops while the film is off the screen ---- */
    function snow(cv) {
        var c = cv.getContext('2d'), w = 0, h = 0, dpr = 1, fl = [], raf = 0, last = 0, seen = true;
        function size() {
            dpr = Math.min(window.devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
            var n = Math.min(150, Math.round(w * h / 3400));
            while (fl.length < n) { var z = Math.pow(Math.random(), 1.8); fl.push({ x: Math.random(), y: Math.random(), z: z, p: Math.random() * 6.3, s: .4 + Math.random() * .7 }); }
            fl.length = n; if (calm) paint(0);
        }
        function paint(dt) {
            c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = '#fff';
            fl.forEach(function (f) {
                f.p += dt * f.s; f.y += dt * (18 + f.z * 46) / h;
                if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
                c.globalAlpha = .35 + f.z * .55;
                c.beginPath(); c.arc(((f.x * w + Math.sin(f.p) * (6 + f.z * 12)) % w + w) % w, f.y * h, .7 + f.z * 2.1, 0, 6.3); c.fill();
            });
        }
        function step(now) { raf = 0; if (!seen || document.hidden) { last = 0; return; } paint(last ? Math.min(.05, (now - last) / 1000) : 0); last = now; raf = requestAnimationFrame(step); }
        function go() { if (!raf && !calm) raf = requestAnimationFrame(step); }
        size();
        if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv);
        new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen) go(); }).observe(cv);
        document.addEventListener('visibilitychange', go); go();
    }

    function reveal(node, at) {
        var io = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { node.classList.add('xm-in'); io.disconnect(); } }, { threshold: at });
        io.observe(node);
    }

    function dress() {
        var hero = document.getElementById('hmHeroCap');
        if (hero) {
            var lay = el('<div class="xm-hero" aria-hidden="true">' + lights(hero.clientWidth || 390) + '<canvas></canvas><svg class="xm-drift" viewBox="0 0 390 44" preserveAspectRatio="none"><path d="M0 44V25C28 15 58 17 92 26C128 35 158 35 196 27C238 18 262 20 296 11C330 3 362 5 390 14V44Z" fill-opacity=".45"/><path d="M0 44V31C34 23 66 25 104 33C142 40 176 39 214 34C256 28 286 27 316 20C346 13 370 15 390 22V44Z"/></svg></div>');
            hero.appendChild(lay); snow(lay.querySelector('canvas'));
        }
        var rail = document.getElementById('hmHeroRail');
        if (rail) {
            var edit = el('<section class="xm-edit" aria-labelledby="xmT">' + fir() + '<div class="xm-words"><p class="xm-e">25 December</p><h2 class="xm-t" id="xmT">The Christmas edit</h2><p class="xm-p">Pieces worth wrapping.</p><a class="xm-a" href="category.html?cat=art-new">Shop gifts &rarr;</a></div></section>');
            rail.parentNode.insertBefore(edit, rail.nextSibling); reveal(edit, .25);
            edit.querySelector('.xm-a').addEventListener('click', function () { this.href = 'category.html?cat=' + (document.body.getAttribute('data-mode') === 'fashion' ? 'new' : 'art-new'); });
        }
        var just = document.getElementById('hmNewH');
        if (just) {
            var row = [[52, 58, 13, 'line'], [118, 104, 17, 'red'], [182, 34, 10, 'gold'], [246, 82, 15, 'line'], [306, 46, 12, 'red'], [350, 112, 9, 'gold']];
            var hang = el('<svg class="xm-hang" viewBox="0 0 390 160" aria-hidden="true" style="overflow:hidden">' + row.map(function (b, i) { return '<g class="xm-drop" style="transition-delay:' + (i * .09).toFixed(2) + 's">' + bauble(b[0], 0, b[1], b[2], b[3], i * .9) + '</g>'; }).join('') + '</svg>');
            just.parentNode.insertBefore(hang, just); reveal(hang, .2);
        }
        var card = document.querySelector('.hm-np-btn');
        if (card) card.appendChild(el('<svg class="xm-bow" viewBox="0 0 58 34" aria-hidden="true"><g fill="none" stroke="#d9b877" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M29 14C22 3 8 0 5 6C2 13 14 20 29 14C44 20 56 13 53 6C50 0 36 3 29 14Z"/><path d="M27 16C25 21 22 25 18 28M31 16C33 21 36 25 40 28M29 14C22 10 14 8 9 9M29 14C36 10 44 8 49 9"/></g><circle cx="29" cy="14" r="3.4" fill="#d9b877"/></svg>'));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dress); else dress();
})();
