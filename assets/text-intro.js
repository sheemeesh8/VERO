/* ==========================================================================
   Text intro — a black screen in front of the home page (feed.html).

   Fifteen lines of captions come in one after another, top to bottom, each
   rising in from a little below; the last one (the name) holds, then the
   black layer fades away onto the page.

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

    var LINES = [
        'Pre-loved.',
        'Hand-picked.',
        'Straight fashion.',
        'Pieces with a past.',
        'Looking for their next story.',
        'Canvases. Sculptures. Objects.',
        'Made by hand, made for home.',
        'Every piece checked.',
        'Every seller known.',
        'No noise. No fast fashion.',
        'Just the good things,',
        'passed on.',
        'From one wardrobe',
        'to the next.',
        'moravchick'
    ];

    var STEP = 190;      // ms between one line and the next
    var HOLD = 1100;     // ms the full screen holds after the last line
    var FADE = 700;      // ms for the black layer to fade out (matches the CSS)

    var list = el.querySelector('.ti-lines');
    LINES.forEach(function (text, i) {
        var li = document.createElement('li');
        li.className = 'ti-line' + (i === LINES.length - 1 ? ' ti-name' : '');
        li.textContent = text;
        li.style.transitionDelay = (i * STEP) + 'ms';
        list.appendChild(li);
    });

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

    // Start on the next frame, so the lines' first state is painted first.
    requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.classList.add('ti-run'); });
    });
    later(end, LINES.length * STEP + 700 + HOLD);

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
})();
