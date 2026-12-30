/* moravchick — flow: staggered rises, scroll progress. */
(function () {
    'use strict';
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var root = document.documentElement;

    // ---- cards rise in turn ----
    var CARD = '.hm-rcard, .product-card, .tr-card';
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fl-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .08 }) : null;
    function tag() {
        if (!io) return;
        [].forEach.call(document.querySelectorAll(CARD), function (el) {
            if (el.__fl) return; el.__fl = 1;
            if (window.__veroReturn && performance.now() < 4000) return;      // Back on this page: they are already in place
            var sibs = el.parentNode ? [].filter.call(el.parentNode.children, function (c) { return c.matches(CARD); }) : [el];
            el.style.setProperty('--fd', Math.min(sibs.indexOf(el), 5) * 90 + 'ms');
            el.classList.add('fl'); io.observe(el);
        });
    }
    tag(); setTimeout(tag, 700); setTimeout(tag, 1800); setTimeout(tag, 3500);
    if ('MutationObserver' in window) {
        var t = 0;
        new MutationObserver(function () { clearTimeout(t); t = setTimeout(tag, 120); }).observe(document.body, { childList: true, subtree: true });
    }

    // ---- progress ----
    var bar = document.createElement('div'); bar.id = 'flProgress'; document.body.appendChild(bar);
    var ticking = false;
    function frame() {
        ticking = false;
        var y = window.pageYOffset || root.scrollTop || 0, max = (root.scrollHeight - window.innerHeight) || 1;
        root.style.setProperty('--p', Math.max(0, Math.min(1, y / max)).toFixed(4));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    window.addEventListener('resize', frame);
    frame();
})();
