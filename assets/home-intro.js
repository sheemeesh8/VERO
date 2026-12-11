/* ==========================================================================
   Home intro — the opening of the home page (feed.html).

   Full screen, over the hero's own video:
   1. one   "Welcome"
   2. two   "to Moravchick" — it takes the place of the first word
   3. out   the words go; the video stays as the hero's ground and, over it,
            the home page and the hero's captions rise up (the same hand-over
            the peacock intro used: html.hm-hero-in + the 'vero:hero-in' event,
            which also sets the garments rising).

   Once per visit (per tab, counted when it ends); ?intro=1 plays it again.
   A tap, a key or a wheel flick skips to the hand-over. Skipped for
   prefers-reduced-motion, or when the page opens on a #hash.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.documentElement;
    var el = document.getElementById('homeIntro');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var force = /[?&]intro=1\b/.test(location.search), seen = false;
    try { seen = sessionStorage.getItem('vero_intro_seen') === '1'; } catch (e) {}

    // No intro (already seen, reduced motion, a #hash): the hero's parts are simply there.
    if (!el || reduce || location.hash || (seen && !force)) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
        root.classList.add('hm-hero-in');
        return;
    }

    var ONE = 1900, TWO = 2500, FADE = 900;          // ms: "Welcome", "to Moravchick", the words going
    var timers = [], done = false, started = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function stage(n) { el.setAttribute('data-stage', n); }

    root.classList.add('bi-on');                     // holds the scroll, keeps the hero's parts and the header back
    stage('wait');

    // The hand-over: the home page and the hero's captions come in over the video.
    function handOver() {
        root.classList.remove('bi-on');
        root.style.background = '';                  // the launch black (set in feed.html's head) goes
        root.classList.add('bi-handover', 'hm-hero-in');
        try { window.dispatchEvent(new Event('vero:hero-in')); } catch (e) {}
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
    }

    function finish() {
        if (done) return;
        done = true;
        timers.forEach(clearTimeout); timers = [];
        try { sessionStorage.setItem('vero_intro_seen', '1'); } catch (e) {}
        stage('out');
        handOver();
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, FADE + 100);
    }

    function run() {
        if (started || done) return;
        started = true;
        stage('one');
        later(function () { stage('two'); }, ONE);
        later(finish, ONE + TWO);
    }

    // Start the hero's video, and wait (briefly) for its first frame so the words never sit on black.
    function begin() {
        var v = document.getElementById('hmHeroVideo');
        if (!v) { run(); return; }
        try { v.preload = 'auto'; v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
        if (v.readyState >= 2) { run(); return; }
        v.addEventListener('loadeddata', run, { once: true });
        later(run, 2500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();

    // Skip ahead.
    var lastSkip = 0;
    function skip(e) {
        if (e && e.type === 'keydown' && ['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].indexOf(e.key) < 0) return;
        var now = Date.now();
        if (now - lastSkip < 500) return;
        lastSkip = now;
        finish();
    }
    el.addEventListener('click', skip);
    el.addEventListener('wheel', function (e) { e.preventDefault(); if (Math.abs(e.deltaY) > 8) skip(); }, { passive: false });
    el.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', function k(e) { if (done) { window.removeEventListener('keydown', k); return; } skip(e); });
})();
