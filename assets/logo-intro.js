/* ==========================================================================
   Peacock intro — in front of the home page (feed.html).

   The engraved peacock is drawn in, top to bottom, over a faint under-drawing;
   it holds, lifts away, and the hero's own parts come in (html.hm-hero-in + the
   'vero:hero-in' event): the header and the switch fade in, and the garments rise.

   Once per visit (per tab), counted when it ends; ?intro=1 plays it again. A tap or a key skips it.
   Skipped for prefers-reduced-motion, or when the page opens on a #hash.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.documentElement;
    var el = document.getElementById('brandIntro');
    if (!el) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var force = /[?&]intro=1\b/.test(location.search), seen = false;
    try { seen = sessionStorage.getItem('vero_intro_seen') === '1'; } catch (e) {}
    if (reduce || location.hash || (seen && !force)) { el.parentNode.removeChild(el); return; }

    root.classList.add('bi-on');                    // holds the page, hides the hero's parts
    el.setAttribute('data-stage', 'logo');

    var timers = [], ended = false;
    timers.push(setTimeout(function () { el.setAttribute('data-stage', 'out'); }, 2100));   // drawn in (1.5s), then held
    timers.push(setTimeout(end, 2100 + 550));

    function end() {
        if (ended) return;
        ended = true;
        // Seen once it has played (or been tapped away), not as it starts: a reload part-way
        // through plays it again from the top instead of skipping it.
        try { sessionStorage.setItem('vero_intro_seen', '1'); } catch (e) {}
        timers.forEach(clearTimeout);
        el.setAttribute('data-stage', 'done');
        root.classList.remove('bi-on');
        root.style.background = '';                 // the launch grey (set in feed.html's head) goes
        root.classList.add('bi-handover', 'hm-hero-in');
        try { window.dispatchEvent(new Event('vero:hero-in')); } catch (e) {}
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
    }
    el.addEventListener('click', end);
    addEventListener('keydown', function (e) { if (!ended && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) end(); });
})();
