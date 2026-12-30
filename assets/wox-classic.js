/* moravchick — home, What's on (styles: assets/wox-classic.css):
   marks the page while the panel (or the slider's four rows) is on screen, keeps the events just
   below the first screen, and brings the event into view after "Go to the next event". */
(function () {
    'use strict';
    var sec = document.getElementById('hmWoX'), root = document.documentElement, pages = document.getElementById('hmPages');
    if (!sec) return;
    var raf = 0;
    function shown(el) { var r = el.getBoundingClientRect(), h = window.innerHeight; return r.height > 0 && r.top < h * .42 && r.bottom > h * .6; }
    // How far the header's wordmark has to go to stand in the middle (measured by layout, so a slide in progress does not count).
    function toMiddle() {
        var logo = document.querySelector('#siteHeader .logo'), x = 0;
        if (!logo) return;
        for (var e = logo; e; e = e.offsetParent) x += e.offsetLeft;
        root.style.setProperty('--wm-dx', Math.round(window.innerWidth / 2 - x - logo.offsetWidth / 2) + 'px');
    }
    function check() {
        raf = 0;
        root.classList.toggle('wox-view', shown(sec));
        var rows = !!pages && pages.classList.contains('at-bars') && shown(pages);      // the slider's four rows
        if (rows) toMiddle();
        root.classList.toggle('rows-view', rows);
    }
    // How much stands above the events in the panel: the CSS fills the rest of the screen with white.
    function measure() {
        var st = sec.querySelector('.ecal-stage');
        if (st && st.offsetParent) sec.style.setProperty('--wx-above', Math.round(st.getBoundingClientRect().top - sec.getBoundingClientRect().top) + 'px');
        check();
    }
    function later() { if (!raf) raf = requestAnimationFrame(check); }
    window.addEventListener('scroll', later, { passive: true });
    if (pages && window.MutationObserver) new MutationObserver(later).observe(pages, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', measure);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(sec);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();

    // A day with nothing on: if the bottom bar covers its two lines, the page moves up just enough to show them
    // (never so far that the countdown's label goes under the header). Only after the calendar was touched.
    var settle = 0, touched = false;
    function peek() {
        clearTimeout(settle);
        if (!touched) return;
        settle = setTimeout(function () {
            var go = sec.querySelector('.ecal.is-empty .ecal-nd-go'), lbl = sec.querySelector('.wc-lbl'), head = document.getElementById('siteHeader'), nav = document.getElementById('feedSubnav');
            if (!go || !go.offsetParent || !lbl || !head || !nav || !root.classList.contains('wox-view')) return;
            var over = go.getBoundingClientRect().bottom + 8 - nav.getBoundingClientRect().top;
            var by = Math.min(over, lbl.getBoundingClientRect().top - head.getBoundingClientRect().bottom - 6);
            if (by > 0) window.scrollBy({ top: by, behavior: 'smooth' });
            touched = false;
        }, 600);
    }
    function touch(e) { if (e.target.closest && e.target.closest('.ecal')) { touched = true; peek(); } }
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (t) { sec.addEventListener(t, touch, { passive: true }); });
    sec.addEventListener('scroll', peek, { capture: true, passive: true });      // the wheel of days still turning

    sec.addEventListener('click', function (e) {
        if (!e.target.closest('.ecal-nd-go')) return;
        setTimeout(function () {                              // once the calendar has turned to that day
            var head = document.getElementById('siteHeader'), nav = document.getElementById('feedSubnav'), best = null;
            [].forEach.call(sec.querySelectorAll('.ecal-card'), function (c) { var r = c.getBoundingClientRect(); if (!best || r.height > best.height) best = r; });
            if (!best) return;                                // the event's card (the largest), in the middle of the screen
            var mid = ((head ? head.offsetHeight : 70) + window.innerHeight - (nav ? nav.offsetHeight : 62)) / 2;
            window.scrollBy({ top: best.top + best.height / 2 - mid, behavior: 'smooth' });
        }, 700);
    });
})();
