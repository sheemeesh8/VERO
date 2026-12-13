/* ------------------------------------------------------------------
   moravchick — typing.
   No glass, no blur: while a text field has focus the page stays as it is.
   Only when it's needed, the field moves up so it can be seen:
     • a field in the page that the keyboard (or the sticky header) covers
       scrolls up to sit in the upper part of what's left of the screen;
     • a bar fixed low on the screen (the home pill, a message bar) rides up
       above the on-screen keyboard and goes back down when typing ends;
     • a field inside a full-screen layer (a sheet) is left to that layer.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var NO = /^(checkbox|radio|range|file|hidden|button|submit|reset|image|color)$/i;
    var vv = window.visualViewport;
    var field = null, fixedEl = null, timers = [];

    function isField(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.tagName === 'TEXTAREA') return true;
        if (el.tagName === 'INPUT') return !NO.test(el.type || 'text');
        return el.isContentEditable === true;
    }
    function fixedAncestor(el) {
        for (var n = el; n && n !== document.documentElement; n = n.parentElement) {
            if (getComputedStyle(n).position === 'fixed') return n;
        }
        return null;
    }
    // The bar a field sits in (search row, form row), so the whole row comes into view, not just the input.
    function rowOf(el) {
        var b = el.closest('[role=search], .hm-search, .search, .search-wrap, .searchbar, .list-controls, label') || el;
        var r = b.getBoundingClientRect();
        return (r.height > innerHeight * .4 || r.width < 8) ? el : b;
    }
    // What the keyboard leaves of the screen, under any header fixed / stuck to the top.
    function room() {
        var top = vv ? vv.offsetTop : 0, bottom = vv ? vv.offsetTop + vv.height : innerHeight;
        var hd = document.querySelector('.page-header, #siteHeader');
        if (hd) {
            var cs = getComputedStyle(hd), r = hd.getBoundingClientRect();
            if ((cs.position === 'fixed' || cs.position === 'sticky') && cs.display !== 'none' && cs.visibility !== 'hidden' && r.top <= top + 2 && r.bottom > top) top = r.bottom;
        }
        return { top: top + 12, bottom: bottom - 12 };
    }
    function scrollerOf(el) {
        for (var n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
            var cs = getComputedStyle(n);
            if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) return n;
        }
        return null;
    }
    // A field in the page: if it's covered, scroll it up to a quarter of the free space.
    function reveal() {
        if (!field || fixedEl || document.activeElement !== field) return;
        var row = rowOf(field), r = row.getBoundingClientRect(), R = room();
        if (r.top >= R.top && r.bottom <= R.bottom) return;   // already in view: nothing moves
        var d = r.top - (R.top + Math.max(0, (R.bottom - R.top - r.height) * .25));
        var sc = scrollerOf(row);
        if (sc) sc.scrollBy({ top: d, behavior: 'smooth' });
        else window.scrollBy({ top: d, behavior: 'smooth' });
    }
    // A bar fixed on the screen: lift it above the keyboard.
    function lift() {
        if (!fixedEl || !vv) return;
        var r = fixedEl.getBoundingClientRect(), cur = parseFloat((fixedEl.style.translate || '0 0').split(' ')[1]) || 0;
        var base = r.bottom - cur, view = vv.offsetTop + vv.height - 10;
        fixedEl.style.translate = '0 ' + (-Math.max(0, base - view)) + 'px';
    }
    function check() { if (!field) return; if (fixedEl) lift(); else reveal(); }
    function later() {
        timers.forEach(clearTimeout);
        // the keyboard takes a moment to come up: look again as it settles
        timers = [80, 320, 650].map(function (t) { return setTimeout(check, t); });
    }
    function on(el) {
        field = el; fixedEl = fixedAncestor(el);
        // a field inside a full-screen layer (a sheet, an overlay): that layer places its own field
        if (fixedEl && fixedEl.getBoundingClientRect().height > 160) { field = fixedEl = null; return; }
        if (fixedEl && !/translate/.test(fixedEl.style.transition)) fixedEl.style.transition = (fixedEl.style.transition ? fixedEl.style.transition + ',' : '') + 'translate .25s ease';
        later();
    }
    function off() {
        timers.forEach(clearTimeout); timers = [];
        if (fixedEl) fixedEl.style.translate = '';
        field = fixedEl = null;
    }
    document.addEventListener('focusin', function (e) { if (isField(e.target)) { if (field && field !== e.target) off(); on(e.target); } });
    document.addEventListener('focusout', function (e) {
        if (!isField(e.target)) return;
        setTimeout(function () { if (!isField(document.activeElement)) off(); }, 60);
    });
    if (vv) vv.addEventListener('resize', function () { if (field) later(); });
})();
