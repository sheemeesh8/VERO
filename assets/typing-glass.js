/* ------------------------------------------------------------------
   moravchick — typing glass.
   While a text field has focus (a search bar, the message bar, any input), the
   rest of the page goes behind frosted glass and only the field's bar stays clear.
   A bar fixed low on the screen rides up above the on-screen keyboard.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var NO = /^(checkbox|radio|range|file|hidden|button|submit|reset|image|color)$/i;
    var veil = null, field = null, bar = null, fixedEl = null, raf = 0;
    var vv = window.visualViewport;

    function isField(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.tagName === 'TEXTAREA') return true;
        if (el.tagName === 'INPUT') return !NO.test(el.type || 'text');
        return el.isContentEditable === true;
    }
    function fixedAncestor(el) {
        for (var n = el; n && n !== document.documentElement; n = n.parentElement) {
            var p = getComputedStyle(n).position;
            if (p === 'fixed') return n;
        }
        return null;
    }
    function barOf(el) {
        // a compact bar fixed on the screen (the home pill, the message bar): the whole bar stays clear, not just its input
        var fx = fixedAncestor(el);
        if (fx) { var q = fx.getBoundingClientRect(); if (q.height <= 120 && q.width >= 120 && q.width <= innerWidth) return fx; }
        var b = el.closest('.action-bar, [role=search], .hm-search, .list-controls, .search, .search-wrap, .searchbar, form, label') || el;
        var r = b.getBoundingClientRect();
        if (r.height > innerHeight * .6 || r.width < 8) b = el;
        return b;
    }
    function ensureVeil() {
        if (veil) return veil;
        veil = document.createElement('div');
        veil.id = 'tgVeil'; veil.setAttribute('aria-hidden', 'true');
        veil.addEventListener('pointerdown', function () { if (field && field.blur) field.blur(); });
        document.body.appendChild(veil);
        return veil;
    }
    function holePath(r, w, h) {
        var pad = 6, x = Math.max(0, r.left - pad), y = Math.max(0, r.top - pad),
            X = Math.min(w, r.right + pad), Y = Math.min(h, r.bottom + pad), q = Math.min((Y - y) / 2, (Y - y) < 70 ? 999 : 16);
        return 'M0 0H' + w + 'V' + h + 'H0Z M' + (x + q) + ' ' + y + 'H' + (X - q) + 'A' + q + ' ' + q + ' 0 0 1 ' + X + ' ' + (y + q) +
            'V' + (Y - q) + 'A' + q + ' ' + q + ' 0 0 1 ' + (X - q) + ' ' + Y + 'H' + (x + q) + 'A' + q + ' ' + q + ' 0 0 1 ' + x + ' ' + (Y - q) +
            'V' + (y + q) + 'A' + q + ' ' + q + ' 0 0 1 ' + (x + q) + ' ' + y + 'Z';
    }
    function lift() {
        if (!fixedEl || !vv) return;
        var r = fixedEl.getBoundingClientRect(), cur = parseFloat((fixedEl.style.translate || '0 0').split(' ')[1]) || 0;
        var base = r.bottom - cur, view = vv.offsetTop + vv.height - 10;
        var up = Math.max(0, base - view);
        fixedEl.style.translate = '0 ' + (-up) + 'px';
    }
    function tick() {
        raf = 0;
        if (!field) return;
        lift();
        var r = bar.getBoundingClientRect(), w = innerWidth, h = innerHeight;
        var p = holePath(r, w, h);
        veil.style.clipPath = veil.style.webkitClipPath = "path(evenodd, '" + p + "')";
        raf = requestAnimationFrame(tick);
    }
    function on(el) {
        field = el; bar = barOf(el); fixedEl = fixedAncestor(el);
        if (fixedEl) fixedEl.style.transition = (fixedEl.style.transition ? fixedEl.style.transition + ',' : '') + 'translate .25s ease';
        ensureVeil(); veil.classList.add('on');
        document.documentElement.classList.add('typing');
        if (!raf) raf = requestAnimationFrame(tick);
    }
    function off() {
        if (fixedEl) fixedEl.style.translate = '';
        field = bar = fixedEl = null;
        if (veil) veil.classList.remove('on');
        document.documentElement.classList.remove('typing');
    }
    document.addEventListener('focusin', function (e) { if (isField(e.target)) { if (field) off(); on(e.target); } });
    document.addEventListener('focusout', function (e) {
        if (!isField(e.target)) return;
        setTimeout(function () { if (!isField(document.activeElement)) off(); }, 60);
    });
})();
