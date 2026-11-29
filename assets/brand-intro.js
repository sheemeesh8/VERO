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

    var H = 'assets/hero/intro-tiles/';              // small black-and-white copies, quick to load
    // [the scale it zooms to, picture]; the centre (first, the hero's ground) goes ×2.35, just past the screen.
    // Every picture grows nearly as fast as the centre, so they stay round it all the way
    // and leave the screen only as the centre fills it (a touch faster each, for the depth).
    var TILES = [
        [2.35, 'ground'], [2.5, 'women-editorial.jpg'], [2.6, 'art-sculpture.jpg'],
        [2.55, 'men-slide.jpg'], [2.45, 'art-canvas.jpg'], [2.65, 'unisex-slide.jpg'],
        [2.6, 'art-home-glass.jpg'], [2.5, 'kids-slide.jpg'], [2.7, 'women-slide.jpg']
    ];
    var zp = el.querySelector('.bi-zp');
    TILES.forEach(function (t, i) {
        var media = t[1] === 'ground'
            ? '<div class="bi-ground"></div>'
            : '<img src="' + H + t[1] + '" alt="" decoding="async">';
        zp.insertAdjacentHTML('beforeend', '<div class="bi-zt" style="--s:' + t[0] + '"><div class="bi-zi bi-zi' + i +
            '">' + media + '</div></div>');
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

    // The clock starts once the pictures are in (at most 1s of waiting, on a slow line), so
    // they are seen before the zoom takes them away. Then, in under five seconds in all:
    // pictures 0–0.9 · zoom 0.9–2.35 · logo 2.35–3.35 · logo away 3.35–3.75 · hand-over 3.75–4.75.
    function run() {
        stage('collage');
        later(function () { stage('zoom'); }, 900);
        later(function () { stage('hero'); }, 900 + 1450);   // the zoom (1.4s) has filled the screen
        later(function () { stage('logo'); }, 2350);
        later(function () { stage('out'); }, 2350 + 1000);   // the logo has surfaced (0.7s) and held
        later(end, 2350 + 1000 + 400);
    }
    var imgs = [].slice.call(el.querySelectorAll('.bi-zp img')), left = imgs.length, started = false;
    function start() {
        if (started || ended) return; started = true;
        requestAnimationFrame(function () { requestAnimationFrame(run); });
    }
    imgs.forEach(function (im) {
        if (im.complete) { if (--left === 0) start(); return; }
        im.addEventListener('load', function () { if (--left === 0) start(); });
        im.addEventListener('error', function () { if (--left === 0) start(); });
    });
    if (!imgs.length) start();
    later(start, 1000);

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
})();
