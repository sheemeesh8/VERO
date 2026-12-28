/* ------------------------------------------------------------------
   moravchick — the search in the home page's header. A tap on the
   magnifier: a search row opens from it across the header, and then the
   keyboard comes up. Before anything is typed the page stays in view behind,
   out of focus; as one types, the results (header.js, the search page's own)
   fill the screen under the row. The cross, the page behind or Escape close it.
   Styles: assets/header-search.css.

     veroHeaderSearch.open()   veroHeaderSearch.close()
------------------------------------------------------------------ */
(function () {
    'use strict';
    var tab = document.querySelector('#siteHeader [data-icon="search"]');
    if (!tab || !window.veroOpenSearchPage) return;
    var OPEN = 380;                                              // the row's opening (ms); the keyboard comes after it
    var root = document.documentElement, on = false, results = false, timer = 0;
    var calm = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    var veil = document.createElement('div'), form = document.createElement('form');
    veil.className = 'hq-veil';
    form.className = 'hq'; form.setAttribute('role', 'search'); form.setAttribute('data-own-lift', '');
    form.innerHTML = '<div class="hq-row">' +
        '<svg class="hq-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>' +
        '<input class="hq-in" type="text" inputmode="search" enterkeyhint="search" data-usearch="done" placeholder="Pieces, brands, people" aria-label="Search pieces, brands, people" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="hq-clear">Clear</button>' +
        '<button type="button" class="hq-x" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
    document.body.appendChild(veil); document.body.appendChild(form);
    var field = form.querySelector('.hq-in'), row = form.querySelector('.hq-row');

    function show(q) {
        form.classList.toggle('has-q', !!q);
        var input = document.getElementById('vspInput');
        if (q && !results) { results = true; window.veroOpenSearchPage({ q: q, dock: true }); return; }
        if (!q && results) { results = false; window.veroCloseSearchPage(); lock(true); return; }
        if (q && input && input.value !== q) { input.value = q; input.dispatchEvent(new Event('input')); }
    }
    function lock(yes) { document.body.style.overflow = yes ? 'hidden' : ''; }

    // Where the row starts from: on the line of the header's icons, its magnifier and capsule around the header's own.
    function start() {
        var a = tab.querySelector('svg').getBoundingClientRect(), y = a.top + a.height / 2 - (parseFloat(getComputedStyle(root).getPropertyValue('--vv-top')) || 0);
        root.style.setProperty('--hq-y', y + 'px');
        root.style.setProperty('--hq-h', y + 33 + 'px');
        form.classList.add('is-set');
        var r = row.getBoundingClientRect();
        row.style.setProperty('--l', a.left - r.left - 12 + 'px');
        row.style.setProperty('--r', r.right - a.right - 12 + 'px');
        row.style.setProperty('--il', a.left - r.left - parseFloat(getComputedStyle(row).paddingLeft) + 'px');
        void row.offsetWidth; form.classList.remove('is-set');
    }
    function open() {
        if (on) return;
        on = true; field.value = ''; form.classList.remove('has-q');
        start(); lock(true); root.classList.add('hq-on');
        clearTimeout(timer); timer = setTimeout(function () { field.focus({ preventScroll: true }); }, calm() ? 0 : OPEN);
    }
    function close() {
        if (!on) return;
        on = false; clearTimeout(timer); field.blur();
        if (results) { results = false; window.veroCloseSearchPage(); }
        lock(false); root.classList.remove('hq-on');
    }

    tab.onclick = open;                                          // in place of the header's own full search page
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
    // A word picked in the results (Nothing found — try…) is written in the row too.
    document.addEventListener('vero:searchtext', function (e) { if (on && results && field.value !== e.detail) { field.value = e.detail; show(e.detail); } });
    document.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

    window.veroHeaderSearch = { open: open, close: close };
})();
