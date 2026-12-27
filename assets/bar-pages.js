/* ------------------------------------------------------------------
   moravchick — a bar at the foot of the screen with more than four places
   (personal area, store, chats): four to a view. A swipe, or a tap on the
   small arrow at the side, brings the next ones; an arrow stands only where
   there is more, and nudges that way.
   Styles: assets/look.css, "Four places to a view".
------------------------------------------------------------------ */
(function () {
    'use strict';
    var PER = 4, BAR = '.area-tabs, .sa-nav, html:not(.in-area) .chat-tabs', TAB = '.area-tab, .sa-tab, .chat-tab';
    var phone = matchMedia('(max-width: 720px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');

    function setup(bar) {
        if (bar.__pages) return; bar.__pages = 1;
        var next = arrow(1), prev = arrow(-1), was = null, queued = 0;
        bar.after(prev, next);

        function tabs() { return [].filter.call(bar.querySelectorAll(TAB), function (t) { return t.offsetWidth; }); }
        function max() { return bar.scrollWidth - bar.clientWidth; }
        function viewOf(i) { var t = tabs(), a = t[i - i % PER]; return a ? Math.min(max(), a.offsetLeft - t[0].offsetLeft) : 0; }
        function go(x, now) { bar.scrollTo({ left: x, behavior: now || calm.matches ? 'instant' : 'smooth' }); }
        function arrow(d) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'bar-go ' + (d > 0 ? 'is-next' : 'is-prev');
            b.setAttribute('aria-label', d > 0 ? 'More' : 'Back');
            b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d > 0 ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7') + '"/></svg>';
            b.addEventListener('click', function () {
                var t = tabs(), w = t[0] ? t[0].offsetWidth : 1, i = Math.round(bar.scrollLeft / w);
                go(viewOf(Math.max(0, Math.min(t.length - 1, d > 0 ? i - i % PER + PER : Math.ceil(i / PER) * PER - PER))));
            });
            return b;
        }
        function sync() {
            queued = 0;
            var t = tabs(), on = phone.matches && t.length > PER, x = bar.scrollLeft;
            bar.classList.toggle('is-pages', on);
            t.forEach(function (b, i) { b.classList.toggle('bar-first', on && i % PER === 0); });
            prev.classList.toggle('on', on && x > 4);
            next.classList.toggle('on', on && x < max() - 4);
            // something new in a place that is out of sight: its dot stands by the arrow
            var a = bar.getBoundingClientRect(), L = false, R = false;
            if (on) t.forEach(function (b) {
                if (!b.classList.contains('has-dot')) return;
                var r = b.getBoundingClientRect(), m = (r.left + r.right) / 2;
                if (m < a.left) L = true; else if (m > a.right) R = true;
            });
            prev.classList.toggle('has-dot', L); next.classList.toggle('has-dot', R);
        }
        function soon() { if (!queued) queued = requestAnimationFrame(sync); }
        // the chosen place is always in view
        function follow() {
            var t = tabs(), i = t.findIndex(function (b) { return b.matches('.is-active, .active, .on'); });
            sync();
            if (i < 0 || t[i] === was) return;
            var first = !was; was = t[i];
            if (bar.classList.contains('is-pages')) go(viewOf(i), first);
        }
        bar.addEventListener('scroll', soon, { passive: true });
        // A short or slow swipe turns the view as well: which way the finger went decides, not how far.
        var x0 = 0, x1 = 0, s0 = 0;
        bar.addEventListener('touchstart', function (e) { x0 = x1 = e.touches[0].clientX; s0 = bar.scrollLeft; }, { passive: true });
        bar.addEventListener('touchmove', function (e) { x1 = e.touches[0].clientX; }, { passive: true });
        bar.addEventListener('touchend', function () {
            var d = x0 - x1, t = tabs();
            if (Math.abs(d) < 28 || !bar.classList.contains('is-pages')) return;
            var i = Math.round(s0 / t[0].offsetWidth), to = viewOf(Math.max(0, Math.min(t.length - 1, d > 0 ? i - i % PER + PER : Math.ceil(i / PER) * PER - PER)));
            requestAnimationFrame(function () { go(to); });
        }, { passive: true });
        addEventListener('resize', function () { was = null; follow(); });
        new MutationObserver(function (list) {
            if (list.some(function (m) { return m.type === 'childList' || m.target !== bar; })) follow();
        }).observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        if (window.ResizeObserver) new ResizeObserver(soon).observe(bar);
        follow();
    }
    function all() { document.querySelectorAll(BAR).forEach(setup); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
