/* ------------------------------------------------------------------
   moravchick — the search in the home page's bar. A tap on Search:
     1. the bar's icons give way to a search row, in the bar itself;
     2. the row slides up, to half the screen's height, and is then a sheet dressed
        like the filter page: its question, a capsule, and Back and Search under it;
     3. and then the keyboard opens, under it.
   Before anything is typed the page stays in view behind, out of focus. The results
   (header.js, the search page's own) fill the screen over the row as one types; once
   the keyboard is gone the row goes back down to the bar's place. Styles: assets/home-bar.css.

     veroBarSearch.open()   veroBarSearch.close()
------------------------------------------------------------------ */
(function () {
    'use strict';
    var bar = document.getElementById('feedSubnav');
    if (!bar || !window.veroOpenSearchPage) return;
    var OPEN = 380, RISE = 460, UP = .5, FOOT = 69;             // the two stages (ms), how high the row goes (of the screen), and the room its two buttons take
    // With no touch there is no keyboard to make room for: the sheet stands at the screen's foot.
    if (!navigator.maxTouchPoints) UP = 0;
    var root = document.documentElement, tab = bar.querySelector('[data-act="search"]');
    var calm = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    var veil = document.createElement('div'), sheet = document.createElement('form');
    veil.className = 'bs-veil';
    sheet.className = 'bs'; sheet.setAttribute('role', 'search'); sheet.setAttribute('data-own-lift', '');
    sheet.innerHTML = '<div class="bs-head" aria-hidden="true"><i></i><b>What are you looking for?</b></div><div class="bs-row">' +
        '<svg class="bs-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m20.2 20.2-4.6-4.6"/></svg>' +
        '<input class="bs-in" type="text" inputmode="search" enterkeyhint="search" data-usearch="done" placeholder="Pieces, brands, people" aria-label="Search pieces, brands, people" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="bs-clear">Clear</button>' +
        '<button type="button" class="bs-x" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
        '<div class="bs-foot"><button type="button" class="bs-back vs-nav">‹ Back</button><button type="button" class="bs-go vs-nav">Search ›</button></div>';
    document.body.appendChild(veil); document.body.appendChild(sheet);
    var field = sheet.querySelector('.bs-in'), row = sheet.querySelector('.bs-row'), ico = sheet.querySelector('.bs-ico');
    var on = false, up = false, results = false, keys = false, timers = [], H = 0, rest = 0;
    var later = function (f, ms) { timers.push(setTimeout(f, calm() ? 0 : ms)); };
    var stop = function () { timers.forEach(clearTimeout); timers = []; };

    // ---- The keyboard: how much of the screen it takes (the page is in the app's frame, so the frame's window knows) ----
    var win = window; try { if (window.top.visualViewport) win = window.top; } catch (e) {}
    var vv = win.visualViewport;
    function covered() { return vv ? Math.max(0, win.innerHeight - vv.height - vv.offsetTop) : 0; }
    function place() {
        // The row's foot: at its height, or, with the two buttons under it, right over the keyboard where that is taller; the page may itself have shrunk for the keyboard.
        var lift = up ? Math.max(Math.round(H * UP) - (H - innerHeight), covered() - rest - (bar.offsetHeight - 62) + FOOT) : 0;
        sheet.classList.toggle('is-up', up);
        sheet.style.setProperty('--up', Math.max(0, lift) + 'px');
        root.style.setProperty('--bs', Math.max(0, lift) + bar.offsetHeight + 'px');
    }
    function onKeys() {
        if (!on) return;
        var open = covered() - rest > 120 || H - innerHeight > 120;
        if (keys && !open) { keys = false; settle(); return; }     // put away (the phone's Back does not take the focus from the field)
        keys = open; place();
    }
    if (vv) { vv.addEventListener('resize', onKeys); vv.addEventListener('scroll', onKeys); }
    window.addEventListener('resize', onKeys);
    window.addEventListener('orientationchange', close);

    // ---- What is typed ----
    function show(q) {
        sheet.classList.toggle('has-q', !!q);
        var input = document.getElementById('vspInput');
        if (q && !results) { results = true; window.veroOpenSearchPage({ q: q, dock: true }); return; }
        if (!q && results) { results = false; window.veroCloseSearchPage(); lock(true); return; }
        if (q && input && input.value !== q) { input.value = q; input.dispatchEvent(new Event('input')); }
    }
    function lock(yes) { document.body.style.overflow = yes ? 'hidden' : ''; }
    // The row back in the bar's place, the results over it; with nothing typed the search is over.
    function settle() {
        if (!field.value.trim()) { close(); return; }
        up = false; place(); field.blur();
    }
    function rise() { up = true; place(); }

    function open() {
        if (on) return;
        stop(); on = true; up = results = keys = false; H = innerHeight; rest = covered();
        field.value = ''; sheet.classList.remove('has-q');
        place(); lock(true);
        // 1. The row opens: the bar's own magnifier goes over to the row's start, and the capsule stretches from it to both sides.
        start(); root.classList.add('bs-on');
        later(function () { root.classList.add('bs-up'); rise(); }, OPEN);                              // 2. up
        later(function () { field.focus({ preventScroll: true }); }, OPEN + RISE);                      // 3. the keyboard
    }
    // Where the row starts from: the magnifier and the capsule around the bar's own Search icon.
    function start() {
        sheet.classList.add('is-set');
        var a = tab.querySelector('svg').getBoundingClientRect(), n = bar.getBoundingClientRect(), r = row.getBoundingClientRect();
        var put = { '--l': a.left - r.left - 12, '--r': r.right - a.right - 12, '--il': a.left - r.left - parseFloat(getComputedStyle(row).paddingLeft), '--it': a.top - n.top - 1 - (r.height - a.height) / 2 };
        for (var k in put) row.style.setProperty(k, put[k] + 'px');
        void row.offsetWidth; sheet.classList.remove('is-set');
    }
    function close() {
        if (!on) return;
        stop(); on = false; keys = false;
        var high = up; up = false;
        if (results) { results = false; window.veroCloseSearchPage(); }
        field.blur(); place(); root.classList.remove('bs-up');
        later(function () {                                                                              // down first, then the icons again
            root.classList.remove('bs-on'); lock(false); sheet.classList.remove('has-q');
        }, high ? RISE - 60 : 0);
    }

    field.addEventListener('input', function () { show(field.value.trim() ? field.value : ''); });
    field.addEventListener('focus', function () { if (on && !up) rise(); });
    field.addEventListener('blur', function () {
        // the field was left for something else on the page (a result scrolled, a filter): same as putting the keyboard away
        setTimeout(function () { if (on && up && document.activeElement !== field && document.hasFocus()) { keys = false; settle(); } }, 120);
    });
    function go() {
        if (!field.value.trim()) return;
        var input = document.getElementById('vspInput');
        if (input) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));               // kept among the recent searches
        settle();
    }
    sheet.addEventListener('submit', function (e) { e.preventDefault(); go(); });
    sheet.querySelector('.bs-go').addEventListener('click', go);
    sheet.querySelector('.bs-clear').addEventListener('click', function () { field.value = ''; show(''); field.focus({ preventScroll: true }); if (!up) rise(); });
    sheet.querySelector('.bs-x').addEventListener('click', close);
    sheet.querySelector('.bs-back').addEventListener('click', close);
    sheet.querySelector('.bs-foot').addEventListener('mousedown', function (e) { e.preventDefault(); });      // a press on the buttons leaves the keyboard as it is
    veil.addEventListener('click', close);
    // A word picked in the results (Nothing found — try…) is written in the row too.
    document.addEventListener('vero:searchtext', function (e) { if (on && results && field.value !== e.detail) { field.value = e.detail; show(e.detail); } });
    document.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

    window.veroBarSearch = { open: open, close: close };
})();
