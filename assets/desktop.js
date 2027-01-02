/* ------------------------------------------------------------------
   moravchick — the computer's sliders: an arrow at each side, for a mouse has nothing to swipe with.
   Works only on a wide screen with a mouse (the same condition as assets/desktop.css); on a phone
   it does nothing at all.

   A slider gets one line before it, of no height, that holds its two arrows. An arrow moves the
   products by the five that are on the screen.
   (The pages slider has arrows of its own: assets/page-slider.js.)
------------------------------------------------------------------ */
(function () {
    'use strict';
    var wide = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var RAILS = '.hm-rail, .tr-rail, .pfx-duo, .sfe-rail, #hmFour', on = false;

    function arrow(rail, dir) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', dir < 0 ? 'Previous' : 'Next');
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (dir < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8') + '"/></svg>';
        b.addEventListener('click', function () {
            var by = rail.clientWidth;
            rail.scrollBy({ left: dir * by, behavior: still.matches ? 'instant' : 'smooth' });
        });
        return b;
    }
    function dress(rail) {
        if (rail.__ar) return;
        var line = document.createElement('div'), prev = arrow(rail, -1), next = arrow(rail, 1), raf = 0;
        line.className = 'dsk-ar'; line.append(prev, next);
        rail.__ar = line; rail.parentNode.insertBefore(line, rail);
        // Beside the pictures: outside the row where the screen has room for it, else over its edge.
        function place() {
            raf = 0;
            var r = rail.getBoundingClientRect(), pic = rail.querySelector('.hm-rcard-img, .tr-img, .pfx-duo-img, .hm-card-img, .product-image, .sfe');
            line.hidden = !r.width || !pic || rail.scrollWidth <= rail.clientWidth + 4;
            if (line.hidden) return;
            var out = -48, p = pic.getBoundingClientRect(), l = line.getBoundingClientRect();   // (measured once it is shown)
            prev.style.top = next.style.top = Math.round(p.top - l.top + p.height / 2) + 'px';
            prev.style.left = Math.round(Math.max(8, r.left + out) - l.left) + 'px';
            next.style.left = Math.round(Math.min(document.documentElement.clientWidth - 56, r.right - out - 48) - l.left) + 'px';
            prev.disabled = rail.scrollLeft < 4;
            next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4;
        }
        function ask() { if (!raf) raf = requestAnimationFrame(place); }
        rail.addEventListener('scroll', ask, { passive: true });
        new ResizeObserver(ask).observe(rail);
        new MutationObserver(ask).observe(rail, { childList: true });
        place();
    }
    function all() {
        [].forEach.call(document.querySelectorAll(RAILS), dress);
        // a slider that was built anew leaves its old arrows behind
        [].forEach.call(document.querySelectorAll('.dsk-ar'), function (l) { var n = l.nextElementSibling; if (!n || n.__ar !== l) l.remove(); });
    }
    function start() {
        if (on || !wide.matches) return;
        on = true; all();
        var raf = 0;
        new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; all(); }); }).observe(document.body, { childList: true, subtree: true });
    }
    wide.addEventListener('change', start);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
