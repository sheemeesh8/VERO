/* moravchick — every slider moves one slide at a time.

   A slider here is a sideways scroller that always comes to rest on a slide (scroll-snap-type: x mandatory)
   and whose slides are stops (scroll-snap-stop: always). The browser stops at each of them on a flick, but a
   finger that travels further than a slide is wide still carries it past. So from the moment a finger is
   down, only the slide in front and the ones on its two sides are places to rest; the others are again once
   it rests. Rows of words and the wheel of days are no stops, and go on running freely. */
(function () {
    'use strict';
    if (window.__oneSlide) return; window.__oneSlide = true;
    var held = [], down = false, timer = 0, ENDS = 'onscrollend' in window;

    // The slides of a scroller, each with the scroll position it rests at; null if it is no slider.
    function slides(r) {
        var s = getComputedStyle(r), out = [];
        if (!/^(x|both|inline) mandatory/.test(s.scrollSnapType) || !/auto|scroll/.test(s.overflowX)) return null;
        var pad = parseFloat(s.scrollPaddingLeft) || 0, max = r.scrollWidth - r.clientWidth;
        [].forEach.call(r.children, function (k) {
            var c = getComputedStyle(k), al = c.scrollSnapAlign;
            if (c.scrollSnapStop !== 'always' || !k.offsetWidth || /^none/.test(al)) return;
            var x = k.offsetLeft - (k.offsetParent === r ? 0 : r.offsetLeft + r.clientLeft);
            x = /center/.test(al) ? x + k.offsetWidth / 2 - r.clientWidth / 2 : x - pad;
            out.push({ el: k, x: s.direction === 'rtl' ? Math.max(-max, Math.min(0, x)) : Math.max(0, Math.min(max, x)) });
        });
        return out.length > 2 ? out.sort(function (a, b) { return a.x - b.x; }) : null;
    }
    function free(h) { h.off.forEach(function (k) { k.style.removeProperty('scroll-snap-align'); }); }
    function freeAll() { clearTimeout(timer); held.forEach(free); held = []; }

    function hold(r, was) {
        var l = slides(r); if (!l) return;
        // The slide in front; caught on its way to one, that one.
        var x = r.scrollLeft, at = l[0], dir = was && was.going ? was.dir : 0;
        l.forEach(function (s) { if (Math.abs(s.x - x) < Math.abs(at.x - x)) at = s; });
        if (dir > 0 && at.x < x - 2) at = l.filter(function (s) { return s.x >= x - 2; })[0] || at;
        if (dir < 0 && at.x > x + 2) at = l.filter(function (s) { return s.x <= x + 2; }).pop() || at;
        var before = l.filter(function (s) { return s.x < at.x - 2; }).pop(), after = l.filter(function (s) { return s.x > at.x + 2; })[0];
        var from = before ? before.x - 1 : at.x - 2, to = after ? after.x + 1 : at.x + 2;
        var h = { r: r, last: x, dir: 0, going: false, off: l.filter(function (s) { return s.x < from || s.x > to; }).map(function (s) { return s.el; }) };
        h.off.forEach(function (k) { k.style.setProperty('scroll-snap-align', 'none', 'important'); });
        held.push(h);
    }
    addEventListener('touchstart', function (e) {
        if (e.touches.length > 1) return;
        var was = held.slice(); freeAll(); down = true;
        for (var n = e.target; n && n.nodeType === 1 && n !== document.body; n = n.parentElement)
            if (n.scrollWidth > n.clientWidth + 4) hold(n, was.filter(function (h) { return h.r === n; })[0]);
    }, { passive: true, capture: true });
    function up(e) { if (e.touches && e.touches.length) return; down = false; rest(); }
    addEventListener('touchend', up, { passive: true, capture: true });
    addEventListener('touchcancel', up, { passive: true, capture: true });
    // At rest: no movement for a moment (a finger that only tapped), or the browser's own word for it.
    function rest() { clearTimeout(timer); if (held.length) timer = setTimeout(function () { if (!down) freeAll(); }, ENDS ? 400 : 120); }
    addEventListener('scroll', function (e) {
        held.forEach(function (h) {
            if (e.target !== h.r) return;
            var x = h.r.scrollLeft; if (x !== h.last) { h.dir = x > h.last ? 1 : -1; h.going = true; h.last = x; }
            if (!down) rest();
        });
    }, { passive: true, capture: true });
    if (ENDS) addEventListener('scrollend', function (e) { if (!down && held.some(function (h) { return h.r === e.target; })) freeAll(); }, true);     // (first of all: a slider's own script may move it now)
})();
