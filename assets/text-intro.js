/* ==========================================================================
   Logo intro — a black screen in front of the home page (feed.html).

   Fifteen rows of the logo (the moravchick script wordmark, repeated) run
   across the screen, each row the other way from the one above it. The rows
   come in one after another, top to bottom; then they all fade away except
   the logo in the middle, which grows a little and holds, and the black
   layer fades onto the page.

   A tap / key / wheel skips it. Scrolling is held while it runs.
   Skipped for prefers-reduced-motion, or when the page opens on a #hash.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.documentElement;
    var el = document.getElementById('textIntro');
    if (!el) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || location.hash) { el.parentNode.removeChild(el); return; }

    var ROWS = 15;
    var WORD = 'moravchick';
    var PER_HALF = 6;    // logos in each half of a row (the row is two equal halves, so it loops)
    var STEP = 120;      // ms between one row coming in and the next
    var RUN = 1300;      // ms all the rows run together before they go
    var SOLO = 1500;     // ms the single centred logo holds
    var FADE = 700;      // ms for the black layer to fade out (matches the CSS)

    var rows = el.querySelector('.ti-rows');
    function half() {
        var s = document.createElement('span');
        s.className = 'ti-half';
        for (var k = 0; k < PER_HALF; k++) {
            var w = document.createElement('span');
            w.className = 'ti-word';
            w.textContent = WORD;
            s.appendChild(w);
        }
        return s;
    }
    for (var i = 0; i < ROWS; i++) {
        var row = document.createElement('div');
        row.className = 'ti-row' + (i % 2 ? ' ti-rev' : '');
        row.style.transitionDelay = (i * STEP) + 'ms';
        var track = document.createElement('div');
        track.className = 'ti-track';
        track.style.animationDuration = (16 + (i * 7) % 9) + 's';   // each row its own pace
        track.style.animationDelay = (-(i * 1.7) % 9) + 's';         // and its own starting point
        track.appendChild(half());
        track.appendChild(half());
        row.appendChild(track);
        rows.appendChild(row);
    }

    root.classList.add('ti-on');                    // holds the page's scroll

    var timers = [], ended = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function end() {
        if (ended) return;
        ended = true;
        timers.forEach(clearTimeout);
        el.classList.add('ti-out');
        root.classList.remove('ti-on');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, FADE + 50);
        ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, end, true); });
    }

    // Start on the next frame, so the rows' first state is painted first.
    requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.classList.add('ti-run'); });
    });
    var allIn = ROWS * STEP + 600;
    later(function () { el.classList.add('ti-solo'); }, allIn + RUN);
    later(end, allIn + RUN + 900 + SOLO);

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
})();
