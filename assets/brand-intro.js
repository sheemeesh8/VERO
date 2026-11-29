/* ==========================================================================
   Brand intro — in front of the home page (feed.html), option 5 of
   intro-options.html ("Zoom + smoke").

   1. collage  Nine of the house's pictures, in black and white, cover the
               screen and run past its edges with narrow gaps; the home
               page's video sits in the centre.
   2. zoom     Zoom parallax: every picture grows at its own rate, the outer
               ones flying out past the edges, until the centre one (the
               video) fills the screen; the colour comes up as it goes.
   3. logo     Over the darkened video, smoke drifts and the logo surfaces
               out of a blur, with "Straight fashion" under it.
   4. done     The layer fades away onto the hero, which is the same video,
               picked up at the same frame.

   Once per visit (per tab); ?intro=1 plays it again. A tap / key / wheel
   skips it. Scrolling is held while it runs. Skipped for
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
    // [the scale it zooms to, picture]; the centre (first) goes ×2.35, just past the screen.
    var TILES = [
        [2.35, 'video'], [3.0, 'women-editorial.jpg'], [3.3, 'art-sculpture.jpg'],
        [3.6, 'men-slide.jpg'], [3.2, 'art-canvas.jpg'], [3.9, 'unisex-slide.jpg'],
        [3.7, 'art-home-glass.jpg'], [3.4, 'kids-slide.jpg'], [4.0, 'women-slide.jpg']
    ];
    var zp = el.querySelector('.bi-zp');
    TILES.forEach(function (t, i) {
        var media = t[1] === 'video'
            ? '<video src="' + H + 'intro.mp4?v=1" poster="' + H + 'intro-poster.jpg" muted loop playsinline autoplay preload="auto"></video>'
            : '<img src="' + H + t[1] + '" alt="" decoding="async">';
        zp.insertAdjacentHTML('beforeend', '<div class="bi-zt" style="--s:' + t[0] + '"><div class="bi-zi bi-zi' + i +
            '" style="transition-delay:' + (i * 0.07).toFixed(2) + 's">' + media + '</div></div>');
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
        // The hero runs the same video: pick it up at the frame the intro reached.
        try {
            var a = el.querySelector('.bi-zi0 video'), b = document.getElementById('hmHeroVideo');
            if (a && b && a.currentTime) { b.currentTime = a.currentTime; var p = b.play(); if (p && p.catch) p.catch(function () {}); }
        } catch (e) {}
        root.classList.remove('bi-on');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
        ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, end, true); });
    }

    later(function () { stage('collage'); }, 60);
    later(function () { stage('zoom'); }, 1500);
    later(function () { stage('logo'); }, 4000);
    later(end, 4000 + 5200);

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
})();
