/* ==========================================================================
   Peacock intro — in front of the home page (feed.html).

   The engraved peacock is pressed in like a letterpress stamp, holds, then flies
   up, turning black, onto the home page's own logo (.hm-w-mark) and becomes it,
   while the ground clears and the hero's parts come in (html.hm-hero-in + the
   'vero:hero-in' event): the header and the switch fade in, the garments rise.

   Once per visit (per tab), counted when it ends; ?intro=1 plays it again.
   A tap or a key sends the peacock on its way at once.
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
    el.setAttribute('data-stage', 'stamp');

    var bird = el.querySelector('.bi-bird');
    var FLY = 900, SETTLE = 450;                    // the flight, then the hero's words finish fading in under it
    var timer = setTimeout(fly, 1500), flying = false;

    function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

    function fly() {
        if (flying) return;
        flying = true;
        clearTimeout(timer);
        try { sessionStorage.setItem('vero_intro_seen', '1'); } catch (e) {}
        var mark = document.querySelector('#hmHeroWords .hm-w-mark');
        el.setAttribute('data-stage', 'fly');
        // The hero comes in around the flight; the home logo waits under the peacock.
        root.classList.add('bi-landing');
        handOver();
        if (!mark || !bird) { finish(); return; }
        // Where the bird stands now (stamp done, no transform of its own).
        var from = bird.getBoundingClientRect();
        var t0 = performance.now();
        (function step(now) {
            var k = Math.min(1, (now - t0) / FLY), e = ease(k);
            // The logo can still be moving (the hero settles to its height): aim at it each frame.
            var to = mark.getBoundingClientRect();
            var s = to.height && from.height ? to.height / from.height : 0.3;
            var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
            var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
            bird.style.transform = 'translate(' + (dx * e).toFixed(2) + 'px,' + (dy * e).toFixed(2) + 'px) scale(' + (1 + (s - 1) * e).toFixed(4) + ')';
            bird.style.filter = 'brightness(' + Math.max(0, 1 - Math.min(1, k * 1.4)).toFixed(3) + ')';   // black before it lands, as the logo is
            if (now - t0 < FLY + SETTLE) requestAnimationFrame(step); else finish();
        })(t0);
    }

    function handOver() {
        root.classList.remove('bi-on');
        root.style.background = '';                 // the launch grey (set in feed.html's head) goes
        root.classList.add('bi-handover', 'hm-hero-in');
        try { window.dispatchEvent(new Event('vero:hero-in')); } catch (e) {}
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
    }

    // The peacock is now exactly where the logo is: swap them in the same frame.
    function finish() {
        el.setAttribute('data-stage', 'done');
        root.classList.remove('bi-landing');
        if (el.parentNode) el.parentNode.removeChild(el);
    }

    el.addEventListener('click', fly);
    addEventListener('keydown', function (e) { if (!flying && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) fly(); });
})();
