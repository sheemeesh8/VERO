/* moravchick — home, What's on (styles: assets/wox-classic.css):
   marks the page while the panel is on screen, keeps its events just below the first screen,
   and brings the event into view after "Go to the next event". */
(function () {
    'use strict';
    var sec = document.getElementById('hmWoX'), root = document.documentElement;
    if (!sec) return;
    var on = false, raf = 0;
    function check() {
        raf = 0;
        var r = sec.getBoundingClientRect(), h = window.innerHeight, v = r.height > 0 && r.top < h * .42 && r.bottom > h * .6;
        if (v !== on) { on = v; root.classList.toggle('wox-view', v); }
    }
    // How much stands above the events in the panel: the CSS fills the rest of the screen with white.
    function measure() {
        var st = sec.querySelector('.ecal-stage');
        if (st && st.offsetParent) sec.style.setProperty('--wx-above', Math.round(st.getBoundingClientRect().top - sec.getBoundingClientRect().top) + 'px');
        check();
    }
    function later() { if (!raf) raf = requestAnimationFrame(check); }
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', measure);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(sec);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();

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
