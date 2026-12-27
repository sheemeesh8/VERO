/* moravchick — quiet reveal: the section headings rise into place once as they enter the screen. */
(function () {
    'use strict';
    if (!('IntersectionObserver' in window)) return;
    if (window.__veroReturn) return;      // Back on the home page: it was all seen a moment ago, so it is simply there
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var SEL = '.hm-wo-head, .hm-rail, .hm-cats, .hm-four, .hm-sec-head, main h2';
    function tag() {
        [].forEach.call(document.querySelectorAll(SEL), function (el) {
            if (el.__nr || el.closest('#hmWoX')) return;      // the pinned calendar has its own entrance
            el.__nr = 1; el.classList.add('nr'); io.observe(el);
        });
    }
    var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('nr-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
    tag(); setTimeout(tag, 800); setTimeout(tag, 2200);
})();
