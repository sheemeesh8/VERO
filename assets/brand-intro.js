/* ==========================================================================
   Brand intro — in front of the home page (feed.html).

   1. frame    A framed picture on a dark wall: a dark moulding, a white mat,
               and inside it the hero's own light grey ground. In front of it a
               clothes rack, parted in the middle: two rows of garments on hangers.
               "Swipe up".
   2. zoom     Only a swipe up (or the wheel, or the arrow keys) moves it: the
               zoom follows the finger into the frame, passing between the
               garments (the near row grows fastest and leaves first). Let go past a third of
               the way and it carries on by itself; short of that it settles
               back. At the end the grey fills the screen: the zoom lands
               straight on the hero.
   3. hero     The layer goes see-through over the real (bare) hero.
   4. logo     The logo surfaces on the hero, with "Straight fashion" under it.
   5. out      The logo lifts away.
   6. done     Hand-over (html.hm-hero-in + the 'vero:hero-in' event): the
               part of the home page under the hero slides up, the band rises,
               the header and the switch fade in, and the captions and the
               garments come in.

   Once per visit (per tab); ?intro=1 plays it again. "Skip" (or Esc) goes
   straight to the hand-over. Scrolling is held while it runs. Skipped for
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

    var frame = document.getElementById('biFrame'), pic = document.getElementById('biPic');
    var hintT = el.querySelector('.bi-hint-t');
    if (hintT && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) hintT.textContent = 'Scroll to enter';

    root.classList.add('bi-on');                    // holds the page's scroll

    var timers = [], ended = false, landed = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function stage(s) { el.setAttribute('data-stage', s); }
    stage('frame');

    // ----- The zoom: p runs 0 → 1; the scale grows evenly in depth (S^p) ------
    // S is how far the picture must grow to cover the screen.
    var p = 0, S = 1;
    // The clothes rack in front of the frame: the rows grow faster than the frame
    // (the near one fastest), so the camera seems to pass between the garments.
    var far = document.getElementById('biFar'), near = document.getElementById('biNear');
    function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    function draw() {
        var f = Math.pow(S, p);
        frame.style.transform = 'scale(' + f.toFixed(4) + ')';
        if (far) {
            far.style.transform = 'scale(' + (Math.pow(f, 1.25) * (1 + p * 0.4)).toFixed(4) + ')';
            far.style.opacity = (1 - smooth(0.5, 0.78, p)).toFixed(3);
        }
        if (near) {
            near.style.transform = 'scale(' + (Math.pow(f, 1.6) * (1 + p * 1.0)).toFixed(4) + ')';
            near.style.opacity = (1 - smooth(0.4, 0.68, p)).toFixed(3);
        }
        el.classList.toggle('bi-moving', p > 0.02);
    }
    // The frame hangs low, so it grows about its own centre (not the screen's): S is
    // enough for the picture to cover the screen from there; the rack rows grow about
    // the same point, so they rise and part as the picture comes forward.
    function measure() {
        frame.style.transform = 'none';
        var r = pic.getBoundingClientRect(), fr = frame.getBoundingClientRect();
        var cx = fr.left + fr.width / 2, cy = fr.top + fr.height / 2;
        frame.style.transformOrigin = '50% 50%';
        var origin = cx + 'px ' + cy + 'px';
        if (far) far.style.transformOrigin = origin;
        if (near) near.style.transformOrigin = origin;
        S = r.width && r.height ? Math.max(
            cx / (r.width / 2), (innerWidth - cx) / (r.width / 2),
            cy / (r.height / 2), (innerHeight - cy) / (r.height / 2)) * 1.04 : 4;
        draw();
    }
    measure();
    addEventListener('resize', function () { if (!landed) measure(); });

    var anim = 0;
    function animateTo(to, ms) {
        cancelAnimationFrame(anim);
        var from = p, t0 = performance.now();
        ms = Math.max(160, ms);
        anim = requestAnimationFrame(function step(now) {
            var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);   // ease-out
            p = from + (to - from) * e; draw();
            if (k < 1) anim = requestAnimationFrame(step);
            else if (to === 1) land();
        });
    }
    function settle() {
        if (landed) return;
        if (p >= 0.33) animateTo(1, (1 - p) * 1100);
        else animateTo(0, p * 900);
    }
    function nudge(dp) {
        if (landed) return;
        cancelAnimationFrame(anim);
        p = Math.min(1, Math.max(0, p + dp)); draw();
        if (p >= 1) land();
    }

    // Touch: a swipe up of about half the screen takes it all the way.
    var y0 = null, p0 = 0;
    el.addEventListener('touchstart', function (e) {
        if (landed || e.target.closest('.bi-skip')) return;
        cancelAnimationFrame(anim);
        y0 = e.touches[0].clientY; p0 = p;
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
        if (y0 === null || landed) return;
        e.preventDefault();
        var dy = y0 - e.touches[0].clientY;
        p = Math.min(1, Math.max(0, p0 + dy / (innerHeight * 0.5))); draw();
        if (p >= 1) { y0 = null; land(); }
    }, { passive: false });
    function release() { if (y0 === null) return; y0 = null; settle(); }
    el.addEventListener('touchend', release);
    el.addEventListener('touchcancel', release);

    // Wheel / trackpad: scrolling down zooms in; a pause settles it.
    var wheelT = 0;
    el.addEventListener('wheel', function (e) {
        e.preventDefault();
        if (landed) return;
        nudge(e.deltaY / (innerHeight * 1.1));
        clearTimeout(wheelT); wheelT = setTimeout(settle, 160);
    }, { passive: false });

    addEventListener('keydown', function (e) {
        if (landed) return;
        if (e.key === 'Escape') { end(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') {
            e.preventDefault(); animateTo(1, (1 - p) * 1100);
        }
    });
    document.getElementById('biSkip').addEventListener('click', function () { end(); });

    // ----- After the zoom: the logo, then the hand-over ------------------------
    function land() {
        if (landed) return;
        landed = true;
        clearTimeout(wheelT);
        stage('logo');
        later(function () { stage('out'); }, 1000);     // the logo has surfaced (0.7s) and held
        later(end, 1000 + 400);
    }

    function end() {
        if (ended) return;
        ended = true; landed = true;
        cancelAnimationFrame(anim);
        timers.forEach(clearTimeout);
        stage('done');
        root.classList.remove('bi-on');
        root.classList.add('bi-handover', 'hm-hero-in');
        try { window.dispatchEvent(new Event('vero:hero-in')); } catch (e) {}
        try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
    }
})();
