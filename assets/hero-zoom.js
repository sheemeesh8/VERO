/* ------------------------------------------------------------------
   moravchick — zoom parallax on every hero (assets/hero-caption.css, .hx).
   As the page scrolls, the photo or film comes nearer and stays behind,
   the words follow a little later, and the page rises over them: three
   depths. It runs on the scroll itself (ViewTimeline) where the browser
   has it, so nothing trails behind the finger; elsewhere it follows the
   scroll event. Off under reduced motion.

     In a frame (.hx-wall) the film moves inside it, and the words go with the page.

     The photo:  .hx-zoom (a frame around the page's photos), .hm-pic
                 (home), .lh-film (cart, wishlist). A shop's cover is the
                 hero's own background: it gets a frame here.
     <script src="assets/hero-zoom.js"></script>   (end of body, after the hero is built)
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [].forEach.call(document.querySelectorAll('.hx'), function (hx) {
        // How near it comes; how far it stays behind (of its own height; in a frame, never more than the zoom covers), and the words.
        var wall = hx.classList.contains('hx-wall'), NEAR = 1.34, BACK = wall ? .13 : .3, WORDS = .13;
        var pics = [].slice.call(hx.querySelectorAll('.hx-zoom, .hm-pic, .lh-film')), cap = wall ? null : hx.querySelector('.hx-cap');
        if (!pics.length) {
            var z = document.createElement('div'); z.className = 'hx-zoom is-cover'; z.setAttribute('aria-hidden', 'true');
            hx.insertBefore(z, hx.firstChild); pics = [z];
        }
        // In the seller area's preview the hero lies in a frame that does not scroll: a box around the frame does.
        var fr = null;
        try { if (document.documentElement.classList.contains('pfx-embed')) fr = window.frameElement; } catch (e) {}
        if (!fr && 'ViewTimeline' in window) {
            var opt = { timeline: new ViewTimeline({ subject: hx, axis: 'block' }), rangeStart: 'exit 0%', rangeEnd: 'exit 100%', fill: 'both', easing: 'linear' };
            pics.forEach(function (p) { p.animate({ scale: ['1', String(NEAR)], translate: ['0 0', '0 ' + BACK * 100 + '%'] }, opt); });
            if (cap) cap.animate({ translate: ['0 0', '0 ' + WORDS * 100 + 'svh'] }, opt);
            return;
        }
        var wait = 0;
        function move() {
            wait = 0;
            var h = hx.offsetHeight || 1, t = Math.max(0, Math.min(1, (fr ? -fr.getBoundingClientRect().top : window.scrollY) / h));
            pics.forEach(function (p) { p.style.scale = (1 + (NEAR - 1) * t).toFixed(4); p.style.translate = '0 ' + (BACK * p.offsetHeight * t).toFixed(1) + 'px'; });
            if (cap) cap.style.translate = '0 ' + (WORDS * h * t).toFixed(1) + 'px';
        }
        (fr ? fr.ownerDocument : window).addEventListener('scroll', function () { if (!wait) wait = requestAnimationFrame(move); }, { passive: true, capture: !!fr });
        move();
    });
})();
