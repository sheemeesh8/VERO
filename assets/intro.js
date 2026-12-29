/* ------------------------------------------------------------------
   moravchick — the app's intro. The icon's two letters, m and o, fade in;
   the o rises, comes to stand over the m's right arch, a head on its
   shoulders, and a red tie rolls down inside the arch. Then the home page,
   which has been loading underneath, comes up.
   Once each time the app is opened (not on a refresh, nor when a link opens
   another page); a tap skips it. ?intro in the address shows it again.
   Stands in the app's frame (phone-frame.html) and, for the site opened
   without the frame, in feed.html. All its movement is transform / opacity,
   so it stays smooth while the page loads.

     veroIntro.after(fn)   run fn now, or once the intro is over
------------------------------------------------------------------ */
(function () {
    'use strict';
    var KEY = 'vero_intro', root = document.documentElement, shell = !!document.getElementById('pfStack');
    var over = true, waiting = [], t0 = 0;
    window.veroIntro = { after: function (fn) { if (over || Date.now() - t0 < 900) fn(); else waiting.push(fn); } };      // (barely begun: it starts anew)

    var again = /[?&]intro\b/.test(location.search), seen = false;
    try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}
    var page = decodeURIComponent((location.hash.match(/[#&]page=([^&]+)/) || [])[1] || '');
    if (!again && (seen || window.__veroReturn || (page && !/^(index|feed)(\.html)?(\?|$)/.test(page)))) return;
    if (!shell && window.self !== window.top) return;            // inside the frame the frame shows it

    // The letters as on the app's icon, in the mark's own units: the m 825 wide and 565 high, its strokes 113.
    var M = 'M0 564.7H113.3V276.3Q113.3 187.7 142.8 145.8Q172.3 104 235 104Q296 104 325.8 141.3Q355.7 178.7 355.7 255.7V564.7H469V277Q469 189.3 499.8 146.7Q530.7 104 593.7 104Q652.7 104 682 141.8Q711.3 179.7 711.3 256.3V564.7H824.7V243Q824.7 123.7 768.2 61.8Q711.7 0 602.7 0Q542 0 498.8 22Q455.7 44 421.7 92.3Q391.7 43 352.3 21.5Q313 0 253.3 0Q203.3 0 169.8 15.7Q136.3 31.3 106 68.7V13H0Z';
    var O = 'M912.7 289.7Q912.7 350 935.3 402.5Q958 455 998 494.2Q1038 533.3 1091.5 555.5Q1145 577.7 1206.7 577.7Q1267.3 577.7 1320.2 555.2Q1373 532.7 1412 494Q1451 455.3 1473.3 403Q1495.7 350.7 1495.7 290Q1495.7 229.3 1473.2 176.5Q1450.7 123.7 1411.8 84.5Q1373 45.3 1320.2 22.7Q1267.3 0 1207.3 0Q1145 0 1091.3 22.2Q1037.7 44.3 997.7 83.3Q957.7 122.3 935.2 175.3Q912.7 228.3 912.7 289.7ZM1205.3 473.7Q1168 473.7 1135.5 459.5Q1103 445.3 1078.7 420.3Q1054.3 395.3 1040.7 361.8Q1027 328.3 1027 289.3Q1027 251 1040.7 217.2Q1054.3 183.3 1078 158.2Q1101.7 133 1133.7 118.5Q1165.7 104 1202 104Q1240 104 1273 118.2Q1306 132.3 1330.2 157.3Q1354.3 182.3 1367.8 216.3Q1381.3 250.3 1381.3 290.3Q1381.3 329.3 1367.8 362.7Q1354.3 396 1330.7 420.8Q1307 445.7 1274.7 459.7Q1242.3 473.7 1205.3 473.7Z';
    var ARCH = 590, HEAD = .68, GAP = 36, R = 288.85;            // the right arch's middle; the head's size, and how far over the arch it stands
    var RED = '#c8141e';
    var headY = -GAP - R * HEAD;

    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:' + (shell ? 'absolute' : 'fixed') + ' !important;inset:0 !important;z-index:' + (shell ? 49 : 2147483000) + ' !important;display:block !important;margin:0 !important;visibility:visible !important;touch-action:none;';
    var box = shell ? document.querySelector('.screen') : root;
    box.appendChild(host);
    var W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
    // Laid out as it ends (u: px to a unit), and shown smaller at first, the two letters whole in the middle.
    var u = Math.min(W * .56, 330, H * .32) / 824.7, u0 = Math.min(W * .5, 300) / 1495.7, r = u0 / u;
    var cx = 440, cy = 68;                                       // the finished figure's middle
    function at(x, y, w, h) { return 'left:' + (x - cx) * u + 'px;top:' + (y - cy) * u + 'px;width:' + w * u + 'px;height:' + h * u + 'px;'; }
    function svg(vb, d, fill) { return '<svg viewBox="' + vb + '" width="100%" height="100%"><path fill="' + (fill || '#000') + '" d="' + d + '"/></svg>'; }

    // The tie, behind the m: its knot under the arch's top, its blade as wide as the letters' strokes. 160 x 440 units.
    var TIE = 'M38 0H122L108 66H52Z M54 80H106L136.6 356L80 436L23.4 356Z';
    var sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = '<style>' +
        ':host{all:initial}' +
        '.v{position:absolute;inset:0;background:#fff;overflow:hidden;transition:opacity .5s ease}.v.off{opacity:0}' +
        '.c,.c *{position:absolute;box-sizing:border-box}.c{left:50%;top:50%;width:0;height:0;transform-origin:0 0}svg{display:block;inset:0;overflow:visible}' +
        '.c,.m,.o,.ox,.oy,.os,.t,.tw,.ti{will-change:transform,opacity;animation:0s both}' +
        '.ox,.oy,.os{inset:0}.os{transform-origin:50% 50%}' +
        '.m{animation:in .8s ease .15s both}.o{animation:in .8s ease .45s both}' +
        '.c{animation:cam 1.25s cubic-bezier(.65,0,.2,1) 1.45s both}' +
        '.ox{animation:ox .8s cubic-bezier(.6,0,.25,1) 1.75s both}' +
        '.oy{animation:oy 1.45s linear 1.4s both}' +
        '.os{animation:os .95s cubic-bezier(.6,0,.25,1) 1.6s both}' +
        '.t{transform-origin:50% 0;animation:sway .9s ease-out 2.95s both}' +
        '.tw{inset:0;overflow:hidden;animation:down .55s cubic-bezier(.3,0,.2,1) 2.7s both}.ti{inset:0;animation:up .55s cubic-bezier(.3,0,.2,1) 2.7s both}' +
        '@keyframes in{from{opacity:0}to{opacity:1}}' +
        '@keyframes cam{from{transform:translate(' + (cx - 747.85) * u0 + 'px,' + (cy - R) * u0 + 'px) scale(' + r + ')}to{transform:none}}' +
        '@keyframes ox{from{transform:translateX(' + (1204.2 - ARCH) * u + 'px)}to{transform:none}}' +
        '@keyframes oy{0%{transform:translateY(' + (R - headY) * u + 'px);animation-timing-function:cubic-bezier(.5,0,.2,1)}52%{transform:translateY(' + -96 * u + 'px);animation-timing-function:cubic-bezier(.5,0,.8,.6)}' +
            '80%{transform:translateY(' + 20 * u + 'px);animation-timing-function:ease-out}90%{transform:translateY(' + -9 * u + 'px);animation-timing-function:ease-in-out}100%{transform:none}}' +
        '@keyframes os{from{transform:scale(' + 1 / HEAD + ')}to{transform:none}}' +
        '@keyframes down{from{transform:translateY(-102%)}to{transform:none}}@keyframes up{from{transform:translateY(102%)}to{transform:none}}' +
        '@keyframes sway{0%{transform:rotate(0)}30%{transform:rotate(4.5deg)}62%{transform:rotate(-2.4deg)}84%{transform:rotate(.9deg)}100%{transform:rotate(0)}}' +
        '@media (prefers-reduced-motion:reduce){.c,.ox,.oy,.os,.t,.tw,.ti{animation:none}}' +
        '</style><div class="v"><div class="c">' +
        '<div class="t" style="' + at(ARCH - 80, 100, 160, 440) + '"><div class="tw"><div class="ti">' + svg('0 0 160 440', TIE, RED) + '</div></div></div>' +
        '<div class="m" style="' + at(0, 0, 824.7, 564.7) + '">' + svg('0 0 824.7 564.7', M) + '</div>' +
        '<div class="o" style="' + at(ARCH - 291.5 * HEAD, headY - R * HEAD, 583 * HEAD, 577.7 * HEAD) + '"><div class="ox"><div class="oy"><div class="os">' + svg('912.7 0 583 577.7', O) + '</div></div></div></div>' +
        '</div></div>';
    var veil = sh.querySelector('.v'), calm = false;
    try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    // Is the home page, underneath, there to be seen?
    function ready() {
        try {
            var f = shell && document.getElementById('siteFrame'), d = shell ? f && f.contentDocument : document;
            return !!d && /\.html/.test(d.URL) && !/index\.html/.test(d.URL.split('?')[0]) && d.readyState !== 'loading' && !d.documentElement.classList.contains('hm-coming');
        } catch (e) { return true; }
    }
    var END = calm ? 1500 : 4150, MOST = 7500, tick;             // ms: the intro's length; the longest it waits for a slow page
    over = false; t0 = Date.now();
    setTimeout(function () { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }, 900);
    function done() {
        if (over) return;
        over = true; clearInterval(tick); veil.classList.add('off'); host.style.pointerEvents = 'none';
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
        setTimeout(function () { host.remove(); waiting.splice(0).forEach(function (fn) { fn(); }); }, 520);
    }
    tick = setInterval(function () { var t = Date.now() - t0; if (t >= MOST || (t >= END && ready())) done(); }, 60);
    host.addEventListener('click', done);
})();
