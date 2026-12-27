/* ==========================================================================
   Visible height for the installed app (fullscreen / standalone).

   On some phones the app opens with the system buttons hidden and the page is
   laid out as tall as the screen plus the area under those buttons, so the
   hero is too tall and the bottom switch sits half off-screen until the
   buttons come up and the window resizes. Here, while the page is taller than
   the screen, --app-h is the screen's height and --vh-gap is the difference
   (<= 0); once the window is the right size the variables are removed and the
   CSS falls back to 100svh. Normal browser tabs are never touched.

   ?vh=1 forces the check anywhere and shows the numbers on the screen.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.documentElement, last = null;
    var debug = /[?&]vh=1\b/.test(location.search), box = null;

    function mq(q) { try { return window.matchMedia(q).matches; } catch (e) { return false; } }
    var isApp = debug || mq('(display-mode: fullscreen)') || mq('(display-mode: standalone)') || window.navigator.standalone === true;

    function measure() {
        var ih = window.innerHeight || root.clientHeight, iw = window.innerWidth || root.clientWidth;
        var sh = Math.max(window.screen && screen.height || 0, window.screen && screen.width || 0);
        var vv = window.visualViewport, vvh = vv ? vv.height : ih, top = 0, bot = 0, h = 0;
        if (isApp && ih > iw) {
            if (vv && ih - vvh >= 8) {
                // The layout is taller than what is visible: the visible part may sit at the top, the
                // bottom, or anywhere between — vv.offsetTop says where; the header, hero and bottom
                // switch are placed inside it.
                top = Math.max(0, Math.round(vv.offsetTop)); bot = Math.max(0, Math.round(ih - vvh - top)); h = Math.round(vvh);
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
