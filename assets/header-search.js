/* ------------------------------------------------------------------
   moravchick — the search in the headers (home, the collections' pages).
   A tap on the magnifier: a search row opens from it across the header,
   then the full search page (assets/search-page.js) rises under the row,
   and then the keyboard comes up. As one types, the page turns to the
   results; scrolling it puts the keyboard away. The cross or Escape close it.
   Styles: assets/header-search.css.

   A page that holds pieces of its own (a collection, the donations, a store, the cart…)
   says so before this script, and its row looks only among them, in the page's own list:
     window.veroPageSearch = { hint: 'Search in Interiors', at: where the list begins,
                               find: function (words) {},
                               room: what holds the list, if not `at`, gap: px over it, enter: function () {} }

     veroHeaderSearch.open()   .close()   .everywhere(): from a page's own search on to the whole site's
     veroWords(words, [name, seller…])   does every word typed stand somewhere in these?
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.veroWords = function (q, texts) {
        var hay = texts.join(' ').toLowerCase();
        return String(q || '').toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    };
    var tab = document.querySelector('#siteHeader [data-icon="search"], .page-header [data-search]');
    var own = window.veroPageSearch || null, HINT = 'Pieces, brands, people';
    if (!tab || !(own || window.veroOpenSearchPage)) return;
    var ROW = 240, PAGE = 620;                                   // ms: the row's opening, then the page's rise; the keyboard comes after it
    var root = document.documentElement, on = false, up = false, here = null, timer = 0;      // here: the page's own search is on
    var calm = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    var veil = document.createElement('div'), form = document.createElement('form');
    tab.classList.add('hq-tab'); veil.className = 'hq-veil';
    form.className = 'hq'; form.setAttribute('role', 'search'); form.setAttribute('data-own-lift', '');
    form.innerHTML = '<div class="hq-row">' +
        '<svg class="hq-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>' +
        '<input class="hq-in" type="text" inputmode="search" enterkeyhint="search" data-usearch="done" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="hq-clear">Clear</button>' +
        '<button type="button" class="hq-x" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
    document.body.appendChild(veil); document.body.appendChild(form);
    var field = form.querySelector('.hq-in'), row = form.querySelector('.hq-row');
    function hint(t) { field.placeholder = t; field.setAttribute('aria-label', t === HINT ? 'Search pieces, brands, people' : t); }
    hint(own ? own.hint : HINT);

    // What the row says is what the page looks for (nothing: its starting point).
    function show(q) {
        form.classList.toggle('has-q', !!q);
        if (here) { here.find(q.trim()); seat(); return; }
        var input = up && document.getElementById('vspInput');
        if (input && input.value !== q) { input.value = q; input.dispatchEvent(new Event('input')); }
    }
    // The page's list right under the row, and room enough for it to stay there when only a piece or two are left.
    function seat(first) {
        var el = here.at, room = here.room || el, foot = parseFloat(root.style.getPropertyValue('--hq-h')) || 72;
        if (first) room.style.minHeight = innerHeight + (room === el ? 0 : el.getBoundingClientRect().top - room.getBoundingClientRect().top) + 'px';
        var top = Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - foot - (here.gap || 0)));
        if (first ? scrollY < top : Math.abs(scrollY - top) > 2) scrollTo({ top: top, behavior: calm() ? 'auto' : 'smooth' });
    }
    function unseat(el) {                                        // (the room is given back unless the page would jump for it)
        var y = scrollY, h = el.style.minHeight; el.style.minHeight = '';
        if (root.scrollHeight - innerHeight < y) el.style.minHeight = h;
    }
    function lock(yes) { document.body.style.overflow = yes ? 'hidden' : ''; }

    // Where the row starts from: on the line of the header's icons, its magnifier and capsule around the header's own.
    function start() {
        var a = tab.querySelector('svg').getBoundingClientRect(), y = a.top + a.height / 2 - (parseFloat(getComputedStyle(root).getPropertyValue('--vv-top')) || 0);
        root.style.setProperty('--hq-y', y + 'px');
        root.style.setProperty('--hq-h', y + (parseFloat(getComputedStyle(root).getPropertyValue('--hd-h')) < 72 ? 25 : 33) + 'px');   // the header's own foot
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
        here = own; hint(here ? here.hint : HINT);
        start(); root.classList.toggle('hq-page', !!here); if (!here) lock(true); root.classList.add('hq-on');
        clearTimeout(timer); timer = setTimeout(here ? settle : rise, calm() ? 0 : ROW);
    }
    function settle() {
        seat(true);
        timer = setTimeout(function () { field.focus({ preventScroll: true }); }, calm() ? 0 : 420);
    }
    function rise() {
        up = true; window.veroOpenSearchPage({ dock: true, q: field.value.trim() ? field.value : '' });
        timer = setTimeout(function () { field.focus({ preventScroll: true }); }, calm() ? 0 : PAGE);
    }
    function close() {
        if (!on) return;
        on = false; clearTimeout(timer); field.blur();
        if (own) { if (field.value.trim()) own.find(''); unseat(own.room || own.at); here = null; root.classList.remove('hq-page'); }
        if (up) { up = false; window.veroCloseSearchPage(); }
        lock(false); root.classList.remove('hq-on');
    }

    function everywhere() {
        if (!on || !here || !window.veroOpenSearchPage) return;
        here = null; root.classList.remove('hq-page'); hint(HINT); lock(true); up = true;
        window.veroOpenSearchPage({ dock: true, q: field.value });
    }

    tab.onclick = open;
    field.addEventListener('input', function () { show(field.value.trim() ? field.value : ''); });
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!field.value.trim()) return;
        if (here && here.enter) here.enter();
        var input = document.getElementById('vspInput');
        if (input) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));      // kept among the recent searches
        field.blur();                                            // the keyboard goes, the results stay
    });
    form.querySelector('.hq-clear').addEventListener('click', function () { field.value = ''; show(''); field.focus({ preventScroll: true }); });
    form.querySelector('.hq-x').addEventListener('click', close);
    veil.addEventListener('click', close);
    document.addEventListener('touchmove', function (e) {        // scrolling the page: the keyboard makes room for it
        if (on && document.activeElement === field && e.target.closest && (here ? !e.target.closest('.hq') : e.target.closest('#veroSearchPage'))) field.blur();
    }, { passive: true });
    // A word picked in the results (Nothing found — try…) is written in the row too.
    document.addEventListener('vero:searchtext', function (e) { if (on && up && field.value !== e.detail) { field.value = e.detail; show(e.detail); } });
    document.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

    window.veroHeaderSearch = { open: open, close: close, everywhere: everywhere };
})();
