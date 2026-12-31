/* ------------------------------------------------------------------
   moravchick — parallax on every hero (assets/hero-caption.css, .hx).
   As the page scrolls, the photo or film stays a little behind, the words
   follow, and the page rises over them: three depths. The photo keeps its
   size all the way (no zoom). It runs on the scroll itself (ViewTimeline) where the browser
   has it, so nothing trails behind the finger; elsewhere it follows the
   scroll event. Off under reduced motion.

     The photo:  .hx-zoom (a frame around the page's photos), .hx-photo
                 (home, cart, wishlist). A shop's cover is the
                 hero's own background: it gets a frame here.
     <script src="assets/hero-zoom.js"></script>   (end of body, after the hero is built)
------------------------------------------------------------------ */
(function () {
    'use strict';
    // A link in the hero to the page itself (#…): the page comes up until the photo is passed.
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('.hx-go a[href^="#"]'), hx = a && a.closest('.hx'); if (!hx) return;
        e.preventDefault();
        var head = document.querySelector('.page-header'), still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: Math.max(0, hx.getBoundingClientRect().bottom + window.scrollY - (head ? head.offsetHeight : 0)), behavior: still ? 'auto' : 'smooth' });
    });
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var BACK = .3, WORDS = .13;            // how far the photo stays behind, and the words (of the hero's height)
    [].forEach.call(document.querySelectorAll('.hx'), function (hx) {
        var pics = [].slice.call(hx.querySelectorAll('.hx-zoom, .hx-photo')), caps = [].slice.call(hx.querySelectorAll('.hx-cap'));
        if (!pics.length) {
            var z = document.createElement('div'); z.className = 'hx-zoom is-cover'; z.setAttribute('aria-hidden', 'true');
            hx.insertBefore(z, hx.firstChild); pics = [z];
        }
        // In the seller area's preview the hero lies in a frame that does not scroll: a box around the frame does.
        var fr = null;
        try { if (document.documentElement.classList.contains('pfx-embed')) fr = window.frameElement; } catch (e) {}
        if (!fr && 'ViewTimeline' in window) {
            var opt = { timeline: new ViewTimeline({ subject: hx, axis: 'block' }), rangeStart: 'exit 0%', rangeEnd: 'exit 100%', fill: 'both', easing: 'linear' };
            pics.forEach(function (p) { p.animate({ translate: ['0 0', '0 ' + BACK * 100 + '%'] }, opt); });
            caps.forEach(function (c) { c.animate({ translate: ['0 0', '0 ' + WORDS * 100 + 'svh'] }, opt); });
            return;
        }
        var wait = 0;
        function move() {
            wait = 0;
            var h = hx.offsetHeight || 1, t = Math.max(0, Math.min(1, (fr ? -fr.getBoundingClientRect().top : window.scrollY) / h));
            pics.forEach(function (p) { p.style.translate = '0 ' + (BACK * h * t).toFixed(1) + 'px'; });
            caps.forEach(function (c) { c.style.translate = '0 ' + (WORDS * h * t).toFixed(1) + 'px'; });
        }
        (fr ? fr.ownerDocument : window).addEventListener('scroll', function () { if (!wait) wait = requestAnimationFrame(move); }, { passive: true, capture: !!fr });
        move();
    });
})();
