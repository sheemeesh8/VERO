/* ==========================================================================
   Visible height for the installed app (fullscreen / standalone).

   On some phones the app opens with the system buttons hidden and the page is
   laid out as tall as the screen plus the area under those buttons, so the
   hero is too tall and the bottom switch sits half off-screen until the
   buttons come up and the window resizes. Here, while the page is taller than
   the screen, --app-h is the screen's height and --vh-gap is the difference
   (<= 0); once the window is the right size the variables are removed and the
   CSS falls back to 100svh. Normal browser tabs are never touched.

   On every page with a hero, and on the app's frame (phone-frame.html), which
   is as tall as --app-h says: the pages inside it then have the right height
   of themselves.

   ?vh=1 forces the check anywhere and shows the numbers on the screen.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.documentElement, last = null;
    var debug = /[?&]vh=1\b/.test(location.search), box = null;

    function mq(q) { try { return window.matchMedia(q).matches; } catch (e) { return false; } }
    var isApp = debug || mq('(display-mode: fullscreen)') || mq('(display-mode: standalone)') || window.navigator.standalone === true;

    var framed = false, BARS = 130;
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    // The screen with every bar on it (100svh), in px.
    var probe = null;
    function svh() {
        if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none'; }
        if (!probe.parentNode) root.appendChild(probe);
        return probe.offsetHeight;
    }

    // No number may tell of it: then the phone itself does, once. When the window comes back to its size, 56px (the
    // browser's bar) shorter, that size is kept, and the next time the page opens those 56px too tall it is taken at once.
    var KEY = 'vero_app_h', before = null;
    function toolbar(d) { return d >= 54 && d <= 58; }
    function known(iw, sh, ih) {
        var k = iw + 'x' + sh, m = null;
        try { m = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
        if (before && before.k === k && toolbar(before.h - ih)) { m = { k: k, h: ih }; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
        before = { k: k, h: ih };
        return m && m.k === k && toolbar(ih - m.h) && m.h > sh * .86 ? m.h : ih;      // (a size far under the screen's was something else, not the bars)
    }

    // A browser tab, and this page in the app's frame that fills it: the frame is as tall as the screen with the browser's
    // bar on it. The heroes are measured by the screen without the bar (assets/hero-caption.css): only the tab knows it.
    function whole() {
        if (!framed || isApp) return;
        try {
            var P = window.parent, d = P.document.createElement('div'), s, l;
            d.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none'; P.document.documentElement.appendChild(d); s = d.offsetHeight;
            d.style.height = '100lvh'; l = d.offsetHeight; d.remove();
            if (l > s && Math.abs(window.innerWidth - P.innerWidth) < 2 && Math.abs(window.innerHeight - s) < 4) root.style.setProperty('--hx-lvh', l + 'px'); else root.style.removeProperty('--hx-lvh');
        } catch (e) {}
    }
    function measure() {
        whole();
        var ih = window.innerHeight || root.clientHeight, iw = window.innerWidth || root.clientWidth;
        var sh = Math.max(window.screen && screen.height || 0, window.screen && screen.width || 0);
        var vv = window.visualViewport, vvh = vv && Math.abs(vv.scale - 1) < .01 ? vv.height : ih, top = 0, bot = 0, h = 0;
        var small = isApp && !framed ? Math.min(svh() || ih, window.outerHeight > 300 ? window.outerHeight : ih) : ih;
        // (a difference of more than BARS is the keyboard, not the system's bars)
        if (isApp && !framed && ih > iw) small = Math.min(small, known(iw, sh, ih));
        if (isApp && ih > iw) {
            if (ih - vvh >= 8 && ih - vvh <= BARS) {
                // The layout is taller than what is visible: the visible part may sit at the top, the
                // bottom, or anywhere between — vv.offsetTop says where; the header, hero and bottom
                // switch are placed inside it.
                top = Math.max(0, Math.round(vv.offsetTop)); bot = Math.max(0, Math.round(ih - vvh - top)); h = Math.round(vvh);
            } else if (ih - vvh < 8 && ih - small >= 8 && ih - small <= BARS) {
                bot = Math.round(ih - small); h = Math.round(small);      // laid out as if the browser's own bar had gone, where there is none
            } else if (sh && ih - sh >= 8) {
                bot = ih - sh; h = sh;                                    // taller than the whole screen: assume the foot is hidden
            }
        }
        var key = h + '|' + top + '|' + bot + '|' + ih;
        if (key !== last) {
            last = key;
            if (h) {
                root.style.setProperty('--app-h', h + 'px'); root.style.setProperty('--vv-top', top + 'px');
                root.style.setProperty('--vh-gap', (-bot) + 'px');
            } else { root.style.removeProperty('--app-h'); root.style.removeProperty('--vv-top'); root.style.removeProperty('--vh-gap'); }
        }
        if (debug) show(ih, sh, -bot, top);
    }

    function show(ih, sh, gap, top) {
        if (!box) {
            box = document.createElement('div');
            box.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;background:#000;color:#0f0;font:11.5px/1.3 monospace;padding:3px 6px;pointer-events:none;white-space:pre';
            (document.body || root).appendChild(box);
        }
        var vv = window.visualViewport;
        box.textContent = 'inner ' + ih + '  screen ' + sh + '  vv ' + (vv ? Math.round(vv.height) : '-') + '  dpr ' + window.devicePixelRatio + '  gap ' + gap + '  top ' + top +
            '\napp ' + isApp + '  fs ' + mq('(display-mode: fullscreen)') + '  sa ' + mq('(display-mode: standalone)');
    }

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', function () { setTimeout(measure, 150); });
    window.addEventListener('pageshow', measure);
    document.addEventListener('visibilitychange', measure);
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', measure); window.visualViewport.addEventListener('scroll', measure); }
    [150, 400, 900, 1800, 3500].forEach(function (t) { setTimeout(measure, t); });   // the buttons can come up a moment after load
})();
