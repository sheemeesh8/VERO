/* ------------------------------------------------------------------
   moravchick — the search in the headers (home, the collections' pages).
   A tap on the magnifier: a search row opens from it across the header,
   then the full search page (assets/search-page.js) rises under the row,
   and then the keyboard comes up. As one types, the page turns to the
   results; scrolling it puts the keyboard away. The cross or Escape close it.
   Styles: assets/header-search.css.

     veroHeaderSearch.open()   veroHeaderSearch.close()
------------------------------------------------------------------ */
(function () {
    'use strict';
    var tab = document.querySelector('#siteHeader [data-icon="search"], .page-header [data-search]');
    if (!tab || !window.veroOpenSearchPage) return;
    var ROW = 240, PAGE = 620;                                   // ms: the row's opening, then the page's rise; the keyboard comes after it
    var root = document.documentElement, on = false, up = false, timer = 0;
    var calm = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    var veil = document.createElement('div'), form = document.createElement('form');
    tab.classList.add('hq-tab'); veil.className = 'hq-veil';
    form.className = 'hq'; form.setAttribute('role', 'search'); form.setAttribute('data-own-lift', '');
    form.innerHTML = '<div class="hq-row">' +
        '<svg class="hq-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>' +
        '<input class="hq-in" type="text" inputmode="search" enterkeyhint="search" data-usearch="done" placeholder="Pieces, brands, people" aria-label="Search pieces, brands, people" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="hq-clear">Clear</button>' +
        '<button type="button" class="hq-x" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
    document.body.appendChild(veil); document.body.appendChild(form);
    var field = form.querySelector('.hq-in'), row = form.querySelector('.hq-row');

    // What the row says is what the page looks for (nothing: its starting point).
    function show(q) {
        form.classList.toggle('has-q', !!q);
        var input = up && document.getElementById('vspInput');
        if (input && input.value !== q) { input.value = q; input.dispatchEvent(new Event('input')); }
    }
    function lock(yes) { document.body.style.overflow = yes ? 'hidden' : ''; }

    // Where the row starts from: on the line of the header's icons, its magnifier and capsule around the header's own.
    function start() {
        var a = tab.querySelector('svg').getBoundingClientRect(), y = a.top + a.height / 2 - (parseFloat(getComputedStyle(root).getPropertyValue('--vv-top')) || 0);
        root.style.setProperty('--hq-y', y + 'px');
        root.style.setProperty('--hq-h', y + 33 + 'px');
        form.classList.add('is-set');
        var r = row.getBoundingClientRect(), mid = a.left + a.width / 2, iw = row.querySelector('.hq-ico').getBoundingClientRect().width;
        row.style.setProperty('--l', mid - r.left - r.height / 2 + 'px');       // a circle around the magnifier
        row.style.setProperty('--r', r.right - mid - r.height / 2 + 'px');
        row.style.setProperty('--il', mid - iw / 2 - r.left - parseFloat(getComputedStyle(row).paddingLeft) + 'px');
        void row.offsetWidth; form.classList.remove('is-set');
    }
    function open() {
        if (on) return;
        on = true; field.value = ''; form.classList.remove('has-q');
        start(); lock(true); root.classList.add('hq-on');
        clearTimeout(timer); timer = setTimeout(rise, calm() ? 0 : ROW);
    }
    function rise() {
        up = true; window.veroOpenSearchPage({ dock: true, q: field.value.trim() ? field.value : '' });
        timer = setTimeout(function () { field.focus({ preventScroll: true }); }, calm() ? 0 : PAGE);
    }
    function close() {
        if (!on) return;
        on = false; clearTimeout(timer); field.blur();
        if (up) { up = false; window.veroCloseSearchPage(); }
        lock(false); root.classList.remove('hq-on');
    }

    tab.onclick = open;
    field.addEventListener('input', function () { show(field.value.trim() ? field.value : ''); });
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!field.value.trim()) return;
        var input = document.getElementById('vspInput');
        if (input) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));      // kept among the recent searches
        field.blur();                                            // the keyboard goes, the results stay
    });
    form.querySelector('.hq-clear').addEventListener('click', function () { field.value = ''; show(''); field.focus({ preventScroll: true }); });
    form.querySelector('.hq-x').addEventListener('click', close);
    veil.addEventListener('click', close);
    document.addEventListener('touchmove', function (e) {        // scrolling the page: the keyboard makes room for it
        if (on && document.activeElement === field && e.target.closest && e.target.closest('#veroSearchPage')) field.blur();
    }, { passive: true });
    // A word picked in the results (Nothing found — try…) is written in the row too.
    document.addEventListener('vero:searchtext', function (e) { if (on && up && field.value !== e.detail) { field.value = e.detail; show(e.detail); } });
    document.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

    window.veroHeaderSearch = { open: open, close: close };
})();
