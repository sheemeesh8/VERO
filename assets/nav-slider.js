/* ------------------------------------------------------------------
   moravchick — the bar at the foot of a personal area (the buyer's
   profile and the store area) as a slider: four tabs at a time. An
   arrow on each side shows that there is more that way; a tap on it
   moves on by a whole view, a swipe moves freely and always rests on whole tabs.

     var show = veroNavSlider(bar)   wraps the bar's tabs
     show(tab, smooth)               brings a tab to the middle
------------------------------------------------------------------ */
(function () {
    'use strict';

    function calm() {
        try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
    }

    window.veroNavSlider = function (bar) {
        var view = document.createElement('div'), width = 0;
        view.className = 'ns-view';
        while (bar.firstChild) view.appendChild(bar.firstChild);
        var tabs = Array.prototype.slice.call(view.querySelectorAll('button'));

        function arrow(dir) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'ns-arrow';
            b.setAttribute('aria-label', dir < 0 ? 'Previous sections' : 'More sections');
            b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6') + '"/></svg>';
            b.addEventListener('click', function () {
                view.scrollBy({ left: dir * view.clientWidth, behavior: calm() ? 'instant' : 'smooth' });
            });
            return b;
        }
        var prev = arrow(-1), next = arrow(1);
        bar.appendChild(prev); bar.appendChild(view); bar.appendChild(next);
        bar.classList.add('ns');

        // An arrow shows only while there is more on its side, with a dot when a tab hidden there has news.
        function update() {
            var from = view.scrollLeft, to = from + view.clientWidth;
            prev.classList.toggle('on', from > 2);
            next.classList.toggle('on', to < view.scrollWidth - 2);
            var news = function (side) {
                return tabs.some(function (t) {
                    var mid = t.offsetLeft - view.offsetLeft + t.offsetWidth / 2;
                    return t.classList.contains('has-dot') && (side < 0 ? mid < from : mid > to);
                });
            };
            prev.classList.toggle('has-dot', news(-1));
            next.classList.toggle('has-dot', news(1));
        }
        function show(tab, smooth) {
            if (!tab) return;
            view.scrollTo({ left: tab.offsetLeft - view.offsetLeft - (view.clientWidth - tab.offsetWidth) / 2,
                            behavior: smooth && !calm() ? 'smooth' : 'instant' });
            update();
        }

        view.addEventListener('scroll', update, { passive: true });
        new MutationObserver(update).observe(view, { attributes: true, attributeFilter: ['class'], subtree: true });
        // A new width (the phone turned, or the bar back after a chat): the open tab stays in sight.
        new ResizeObserver(function () {
            if (view.clientWidth === width) return;
            width = view.clientWidth;
            if (width) show(view.querySelector('.is-active'));
        }).observe(view);
        update();
        return show;
    };
})();
