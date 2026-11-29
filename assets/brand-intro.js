/* ==========================================================================
   Brand intro — in front of the home page (feed.html).

   1. collage  Nine tiles cover the screen and run past its edges with narrow
               gaps: eight of the house's pictures in black and white, and in
               the centre the hero's own light grey ground.
   2. zoom     Zoom parallax: every tile grows at its own rate, the outer ones
               flying out past the edges, until the centre one fills the
               screen: the zoom lands straight on the hero.
   3. hero     The layer goes see-through over the real hero (bare for now).
   4. logo     The logo surfaces out of a blur on the hero, with "Straight
               fashion" under it, over a faint drifting smoke.
   5. out      The logo lifts away.
   6. done     Hand-over (html.hm-hero-in + the 'vero:hero-in' event): the
               part of the home page under the hero slides up into the last
               of the screen, the band rises, the header and the switch fade
               in, and the captions and the garments come in.

   All in five seconds, from opening to the finished hero.
   Once per visit (per tab); ?intro=1 plays it again. A tap / key / wheel
   skips to the hand-over. Scrolling is held while it runs. Skipped for
   prefers-reduced-motion, or when the page opens on a #hash.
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
    try { sessionStorage.setItem('vero_intro_seen', '1'); } catch (e) {}

    var H = 'assets/hero/';
    // [the scale it zooms to, picture]; the centre (first, the hero's ground) goes ×2.35, just past the screen.
    var TILES = [
        [2.35, 'ground'], [3.0, 'women-editorial.jpg'], [3.3, 'art-sculpture.jpg'],
        [3.6, 'men-slide.jpg'], [3.2, 'art-canvas.jpg'], [3.9, 'unisex-slide.jpg'],
        [3.7, 'art-home-glass.jpg'], [3.4, 'kids-slide.jpg'], [4.0, 'women-slide.jpg']
    ];
    var zp = el.querySelector('.bi-zp');
    TILES.forEach(function (t, i) {
        var media = t[1] === 'ground'
            ? '<div class="bi-ground"></div>'
            : '<img src="' + H + t[1] + '" alt="" decoding="async">';
        zp.insertAdjacentHTML('beforeend', '<div class="bi-zt" style="--s:' + t[0] + '"><div class="bi-zi bi-zi' + i +
            '" style="transition-delay:' + (i * 0.04).toFixed(2) + 's">' + media + '</div></div>');
    });

    root.classList.add('bi-on');                    // holds the page's scroll

    var timers = [], ended = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function stage(s) { el.setAttribute('data-stage', s); }

    function end() {
        if (ended) return;
        ended = true;
        timers.forEach(clearTimeout);
        stage('done');
        root.classList.remove('bi-on');
        root.classList.add('bi-handover', 'hm-hero-in');
        try { window.dispatchEvent(new Event('vero:hero-in')); } catch (e) {}
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
        ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, end, true); });
    }

    // All of it in five seconds, from opening to the finished hero:
    // pictures 0.05 · zoom 0.6–2.25 · logo 2.25–3.5 · logo away 3.5–4.0 · hand-over 4.0–5.0.
    later(function () { stage('collage'); }, 50);
    later(function () { stage('zoom'); }, 600);
    later(function () { stage('hero'); }, 600 + 1650);       // the zoom (1.6s) has filled the screen
    later(function () { stage('logo'); }, 2250);
    later(function () { stage('out'); }, 2250 + 1250);       // the logo has surfaced (0.8s) and held
    later(end, 2250 + 1250 + 500);

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
})();
