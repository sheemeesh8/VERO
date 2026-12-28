/* ------------------------------------------------------------------
   moravchick — the search in the home page's bar. A tap on Search:
     1. the bar's icons give way to a search row, in the bar itself;
     2. the row slides up, to almost half the screen's height;
     3. and then the keyboard opens, under it.
   Before anything is typed the page stays in view behind a white veil, with a line
   of words to start from over the row. The results (header.js, the search page's own)
   fill the screen over the row as one types; once the keyboard is gone the row goes
   back down to the bar's place. Styles: assets/home-bar.css.

     veroBarSearch.open()   veroBarSearch.close()
------------------------------------------------------------------ */
(function () {
    'use strict';
    var bar = document.getElementById('feedSubnav');
    if (!bar || !window.veroOpenSearchPage) return;
    var OPEN = 380, RISE = 460, UP = .46;                       // the two stages (ms), and how high the row goes (of the screen)
    // With no touch there is no keyboard to make room for: the row stays in the bar.
    if (!navigator.maxTouchPoints) UP = 0;
    var root = document.documentElement, tab = bar.querySelector('[data-act="search"]');
    var calm = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

    var veil = document.createElement('div'), sheet = document.createElement('form');
    veil.className = 'bs-veil';
    sheet.className = 'bs'; sheet.setAttribute('role', 'search'); sheet.setAttribute('data-own-lift', '');
    sheet.innerHTML = '<div class="bs-words"></div><div class="bs-row">' +
        '<svg class="bs-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m20.2 20.2-4.6-4.6"/></svg>' +
        '<input class="bs-in" type="text" inputmode="search" enterkeyhint="search" data-usearch="done" placeholder="Pieces, brands, people" aria-label="Search pieces, brands, people" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="bs-clear">Clear</button>' +
        '<button type="button" class="bs-x" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
    document.body.appendChild(veil); document.body.appendChild(sheet);
    var field = sheet.querySelector('.bs-in'), words = sheet.querySelector('.bs-words'), ico = sheet.querySelector('.bs-ico');
    var on = false, up = false, results = false, keys = false, timers = [], H = 0, rest = 0, flight = null;
    var later = function (f, ms) { timers.push(setTimeout(f, calm() ? 0 : ms)); };
    var stop = function () { timers.forEach(clearTimeout); timers = []; };

    // ---- The keyboard: how much of the screen it takes (the page is in the app's frame, so the frame's window knows) ----
    var win = window; try { if (window.top.visualViewport) win = window.top; } catch (e) {}
    var vv = win.visualViewport;
    function covered() { return vv ? Math.max(0, win.innerHeight - vv.height - vv.offsetTop) : 0; }
    function place() {
        // The row's foot: at its height, or right over the keyboard where that is taller; the page may itself have shrunk for the keyboard.
        var lift = up ? Math.max(Math.round(H * UP) - (H - innerHeight), covered() - rest - (bar.offsetHeight - 62)) : 0;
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
        var list = window.veroSearchWords ? window.veroSearchWords() : [];
        words.innerHTML = list.map(function (w) { return '<button type="button">' + esc(w) + '</button>'; }).join(''); words.scrollLeft = 0;
        place(); lock(true); root.classList.add('bs-on');
        // 1. The row opens: the bar's own magnifier goes over to the row's start, and the line is drawn behind it.
        if (flight) flight.cancel();
        if (!calm() && ico.animate) { flight = ico.animate([{ transform: from() }, { transform: 'none' }], { duration: OPEN, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); }
        later(function () { root.classList.add('bs-up'); rise(); }, OPEN);                              // 2. up
        later(function () { field.focus({ preventScroll: true }); }, OPEN + RISE);                      // 3. the keyboard
    }
    function from() {
        var a = tab.querySelector('svg').getBoundingClientRect(), b = ico.getBoundingClientRect(), s = sheet.querySelector('.bs-row').getBoundingClientRect(), n = bar.getBoundingClientRect();
        return 'translate(' + (a.left - b.left) + 'px,' + ((a.top - n.top) - (b.top - s.top)) + 'px)';
    }
    function close() {
        if (!on) return;
        stop(); on = false; keys = false;
        var high = up; up = false;
        if (results) { results = false; window.veroCloseSearchPage(); }
        field.blur(); place(); root.classList.remove('bs-up');
        later(function () {                                                                              // down first, then the icons again
            root.classList.remove('bs-on'); lock(false); sheet.classList.remove('has-q');
            if (flight) flight.cancel();
            if (!calm() && ico.animate) flight = ico.animate([{ transform: 'none' }, { transform: from() }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' });
        }, high ? RISE - 60 : 0);
    }

    field.addEventListener('input', function () { show(field.value.trim() ? field.value : ''); });
    field.addEventListener('focus', function () { if (on && !up) rise(); });
    field.addEventListener('blur', function () {
        // the field was left for something else on the page (a result scrolled, a filter): same as putting the keyboard away
        setTimeout(function () { if (on && up && document.activeElement !== field && document.hasFocus()) { keys = false; settle(); } }, 120);
    });
    sheet.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!field.value.trim()) return;
        var input = document.getElementById('vspInput');
        if (input) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));               // kept among the recent searches
        settle();
    });
    words.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        field.value = b.textContent; show(field.value); settle();
    });
    sheet.querySelector('.bs-clear').addEventListener('click', function () { field.value = ''; show(''); field.focus({ preventScroll: true }); if (!up) rise(); });
    sheet.querySelector('.bs-x').addEventListener('click', close);
    veil.addEventListener('click', close);
    // A word picked in the results (Nothing found — try…) is written in the row too.
    document.addEventListener('vero:searchtext', function (e) { if (on && results && field.value !== e.detail) { field.value = e.detail; show(e.detail); } });
    document.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

    window.veroBarSearch = { open: open, close: close };
})();
