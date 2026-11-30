/* ==========================================================================
   Peacock Hunt — a first-person shooting game behind the home page's peacock
   (feed.html).

   Tap the big peacock on the hero and a full-screen view opens onto a sky of
   drifting clouds (assets/cloud-shader.js), wider than the screen. The sight
   stays in the middle; you turn the view with the left joystick, zoom with the
   right one (push up to aim down the sight, let go to zoom back out), and fire
   with the FIRE button (or a tap anywhere else). The sight is four short
   strokes with a gap that opens while you move and fire, and a hit marker
   flashes on a hit. Peacocks rise out of the hedge in pairs and zigzag across
   the sky; arrows at the screen's edge point to the ones out of view. Three
   shots per pair, ten birds a round, six hits to go on. On a keyboard: arrows
   or WASD to aim, Q / E (or the wheel) to zoom, Space to fire. Esc or ✕ closes.

   Self-contained: injects its own overlay and styles. Opened by a tap on any
   [data-peacock-game] element, or window.openPeacockGame().
   ========================================================================== */
(function () {
    'use strict';

    var SPRITE_SRC = 'assets/brand/peacock-mark-intro.png?v=1';
    var BEST_KEY = 'vero_peacock_hunt_best';
    var INK = '#111111', PAPER = '#f6f3ec', BRASS = '#a8834a', MUTED = '#8a857c', RED = '#c23b2e';
    var PER_ROUND = 10, PER_WAVE = 2, SHOTS = 3, TO_PASS = 6, MAX_ZOOM = 3;

    var CSS = '' +
        '.pg-root{position:fixed;inset:0;z-index:2147483200;background:' + PAPER + ';display:none;touch-action:none;overflow:hidden;' +
        '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
        '.pg-root.open{display:block;animation:pgIn .35s ease both}' +
        '@keyframes pgIn{from{opacity:0}to{opacity:1}}' +
        '.pg-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
        // The sky is larger than the screen so it can turn and zoom with the view (mirrored: clouds drift left).
        '.pg-root canvas.pg-sky{inset:-22%;width:144%;height:144%;transform-origin:50% 50%;will-change:transform}' +
        '.pg-root.no-gl{background:linear-gradient(180deg,#3876ba,#8cbfe8)}' +
        '.pg-x{position:absolute;z-index:3;top:calc(env(safe-area-inset-top,0px) + 14px);right:calc(env(safe-area-inset-right,0px) + 14px);' +
        'width:40px;height:40px;border:1px solid ' + INK + ';background:' + PAPER + ';color:' + INK + ';cursor:pointer;' +
        'display:flex;align-items:center;justify-content:center;padding:0}' +
        '.pg-root .pg-x:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5){border-radius:50% !important}' +
        '.pg-x svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.6}' +
        '.pg-x:focus-visible{outline:2px solid ' + BRASS + ';outline-offset:2px}' +
        // The two joysticks and the fire button.
        '.pg-ctl{position:absolute;inset:auto 0 0 0;height:0;z-index:2}' +
        '.pg-ctl[hidden]{display:none}' +
        '.pg-stick{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 26px);width:128px;height:128px;border-radius:50% !important;' +
        'background:rgba(246,243,236,.28);border:1.5px solid rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(17,17,17,.25) inset;' +
        '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);touch-action:none}' +
        '.pg-stick-l{left:calc(env(safe-area-inset-left,0px) + 22px)}' +
        '.pg-stick-r{right:calc(env(safe-area-inset-right,0px) + 22px)}' +
        '.pg-knob{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50% !important;' +
        'background:' + PAPER + ';border:1.5px solid ' + INK + ';box-shadow:0 4px 12px rgba(0,0,0,.22);pointer-events:none}' +
        '.pg-stick em{position:absolute;left:0;right:0;top:-20px;text-align:center;font:500 9.5px/1 Raleway,Arial,sans-serif;' +
        'letter-spacing:2.5px;color:#fff;font-style:normal;text-shadow:0 1px 6px rgba(20,40,70,.5);pointer-events:none}' +
        '.pg-stick-r::before,.pg-stick-r::after{position:absolute;left:0;right:0;text-align:center;font:500 13px/1 Raleway,Arial,sans-serif;color:#fff;' +
        'text-shadow:0 1px 6px rgba(20,40,70,.5);pointer-events:none}' +
        '.pg-stick-r::before{content:"+";top:10px}.pg-stick-r::after{content:"\\2212";bottom:10px}' +
        '.pg-fire{position:absolute;right:calc(env(safe-area-inset-right,0px) + 160px);bottom:calc(env(safe-area-inset-bottom,0px) + 92px);' +
        'width:74px;height:74px;border-radius:50% !important;border:1.5px solid #fff;background:rgba(194,59,46,.88);color:#fff;' +
        'font:600 11px/1 Raleway,Arial,sans-serif;letter-spacing:2px;box-shadow:0 6px 18px rgba(0,0,0,.25);touch-action:none;cursor:pointer;padding:0}' +
        '.pg-fire:active{transform:scale(.94)}' +
        '.pg-root .pg-stick:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5),' +
        '.pg-root .pg-knob:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5),' +
        '.pg-root .pg-fire:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5){border-radius:50% !important}' +
        '@media (max-width:360px){.pg-stick{width:112px;height:112px}.pg-fire{right:calc(env(safe-area-inset-right,0px) + 142px);width:66px;height:66px}}';

    var root, canvas, ctx, skyEl, ctl, sprite, spriteReady = false, sky = null;
    var W = 0, H = 0, DPR = 1, raf = 0, last = 0;
    var S;   // game state
    var sticks = { l: { id: null, x: 0, y: 0 }, r: { id: null, x: 0, y: 0 } };
    var keys = {}, keyZoom = 0;

    function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
    function saveBest(n) { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) {} }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

    function build() {
        if (root) return;
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        root = document.createElement('div');
        root.className = 'pg-root';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Peacock Hunt. Aim with the left stick, zoom with the right, and fire.');
        root.innerHTML = '<canvas class="pg-sky" aria-hidden="true"></canvas><canvas class="pg-play"></canvas>' +
            '<div class="pg-ctl" hidden>' +
                '<div class="pg-stick pg-stick-l" data-stick="l" aria-label="Aim"><span class="pg-knob"></span><em>AIM</em></div>' +
                '<button type="button" class="pg-fire" aria-label="Fire">FIRE</button>' +
                '<div class="pg-stick pg-stick-r" data-stick="r" aria-label="Zoom"><span class="pg-knob"></span><em>ZOOM</em></div>' +
            '</div>' +
            '<button type="button" class="pg-x" aria-label="Close the game">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
        document.body.appendChild(root);
        canvas = root.querySelector('.pg-play');
        ctx = canvas.getContext('2d');
        skyEl = root.querySelector('.pg-sky');
        ctl = root.querySelector('.pg-ctl');
        try {
            sky = window.VeroCloudShader ? window.VeroCloudShader(skyEl,
                { speed: 1, count: 6, cloudColor: '#fbf8f2', skyTopColor: '#3876ba', skyBottomColor: '#8cbfe8' }) : null;
        } catch (e) { sky = null; }
        if (!sky) root.classList.add('no-gl');

        root.querySelector('.pg-x').addEventListener('click', function (e) { e.stopPropagation(); close(); });
        root.querySelector('.pg-fire').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); fire(); });
        root.querySelectorAll('.pg-stick').forEach(bindStick);
        // A tap outside the controls starts the game, or fires during play.
        root.addEventListener('pointerdown', function (e) {
            if (e.target.closest('.pg-x, .pg-ctl')) return;
            e.preventDefault();
            if (!S) return;
            if (S.paused) { S.paused = false; last = performance.now(); return; }
            if (S.mode === 'play') fire(); else advance();
        });
        root.addEventListener('wheel', function (e) { if (!S || S.mode !== 'play') return; e.preventDefault(); S.zoomT = clamp(S.zoomT - e.deltaY * 0.004, 1, MAX_ZOOM); }, { passive: false });
        sprite = new Image();
        sprite.onload = function () { spriteReady = true; };
        sprite.src = SPRITE_SRC;
        window.addEventListener('resize', function () { if (root.classList.contains('open')) size(); });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.mode === 'play') S.paused = true; });
    }

    // A joystick: the knob follows the thumb inside the ring and springs back to the middle.
    function bindStick(el) {
        var st = sticks[el.getAttribute('data-stick')], knob = el.querySelector('.pg-knob');
        function move(e) {
            var r = el.getBoundingClientRect(), R = r.width / 2 - 14;
            var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
            if (d > R) { dx *= R / d; dy *= R / d; }
            st.x = dx / R; st.y = dy / R;
            knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        }
        function end(e) {
            if (e.pointerId !== st.id) return;
            st.id = null; st.x = 0; st.y = 0; knob.style.transform = '';
        }
        el.addEventListener('pointerdown', function (e) {
            e.preventDefault(); e.stopPropagation();
            st.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x) {}
            move(e);
        });
        el.addEventListener('pointermove', function (e) { if (e.pointerId === st.id) move(e); });
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
    }

    function size() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = root.clientWidth; H = root.clientHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        if (S) {
            S.worldW = Math.max(W * 2.2, 900); S.worldH = H * 1.3;
            S.ground = S.worldH - Math.max(90, H * 0.14);           // the hedge line the birds rise from
            S.bh = Math.max(44, Math.min(80, H * 0.075));            // a peacock's height in the world
            S.bw = S.bh * 790 / 983;
            clampCam();
        }
    }
    function clampCam() {
        var hw = W / 2 / S.zoom, hh = H / 2 / S.zoom;
        S.cam.x = clamp(S.cam.x, hw, S.worldW - hw);
        S.cam.y = clamp(S.cam.y, hh, S.worldH - hh);
    }

    // ---- Game flow ------------------------------------------------------------
    function reset() {
        S = { mode: 'ready', t: 0, round: 1, score: 0, best: best(), birds: [], feathers: [], marks: [],
              released: 0, shots: SHOTS, banner: 0, kick: 0, flash: 0, spread: 0, hitT: 0, paused: false, newBest: false, pop: null,
              cam: { x: 0, y: 0 }, zoom: 1, zoomT: 1 };
        size();
        S.cam.x = S.worldW / 2; S.cam.y = S.worldH - H / 2; clampCam();
        ctl.hidden = true;
    }
    function advance() {
        if (S.mode === 'ready') startRound();
        else if (S.mode === 'over' && S.t > 0.6) { reset(); startRound(); }
    }
    function startRound() {
        S.mode = 'banner'; S.t = 0; S.banner = 1.4;
        S.birds = []; S.released = 0; S.marks = [];
        for (var i = 0; i < PER_ROUND; i++) S.marks.push(0);     // 0 waiting, 1 hit, -1 got away
        ctl.hidden = false;
    }
    function releaseWave() {
        S.shots = SHOTS;
        var n = Math.min(PER_WAVE, PER_ROUND - S.released);
        for (var i = 0; i < n; i++) {
            var sp = (H * 0.24 + Math.min(W, 900) * 0.1) * (1 + (S.round - 1) * 0.15);
            var ang = rnd(-Math.PI * 0.8, -Math.PI * 0.2);
            // The first bird of a wave rises within the view; the other can be anywhere along the hedge.
            var x = i === 0 ? clamp(S.cam.x + rnd(-W * 0.35, W * 0.35), S.bw, S.worldW - S.bw) : rnd(S.bw, S.worldW - S.bw);
            S.birds.push({
                i: S.released, x: x, y: S.ground + S.bh * 0.3, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, sp: sp,
                turn: rnd(0.9, 1.8), state: 'fly', life: 0, maxLife: Math.max(5.5, 9.5 - S.round * 0.5), rot: 0, flap: rnd(0, 6)
            });
            S.released++;
        }
    }

    function fire() {
        if (!S || S.mode !== 'play' || S.shots <= 0 || S.paused) return;
        S.shots--; S.kick = 1; S.flash = 1; S.spread = Math.min(1.6, S.spread + 1);
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
        // The shot goes where the sight is: the middle of the view, in the world. A little
        // forgiveness when zoomed out, none needed when zoomed in.
        var px = S.cam.x, py = S.cam.y, give = 1 + 0.25 / S.zoom;
        var hit = null, bestD = 1e9;
        S.birds.forEach(function (b) {
            if (b.state !== 'fly') return;
            var dx = (px - b.x) / (S.bw * 0.6 * give), dy = (py - b.y) / (S.bh * 0.56 * give), d = dx * dx + dy * dy;
            if (d <= 1 && d < bestD) { bestD = d; hit = b; }
        });
        if (!hit) return;
        var pts = 500 * S.round + Math.round(Math.max(0, hit.maxLife - hit.life) * 40) + Math.round((S.zoom - 1) * 100);
        hit.state = 'hit'; hit.life = 0; hit.vx *= 0.1; hit.vy = 0;
        S.marks[hit.i] = 1; S.score += pts; S.hitT = 0.32;
        S.pop = { x: hit.x, y: hit.y - S.bh * 0.7, n: pts, t: 0 };
        for (var k = 0; k < 18; k++) {
            S.feathers.push({ x: hit.x + rnd(-8, 8), y: hit.y + rnd(-12, 12), vx: rnd(-150, 150), vy: rnd(-220, 30),
                              r: rnd(0, Math.PI * 2), vr: rnd(-6, 6), len: rnd(9, 19), life: 0, max: rnd(1.1, 1.9), eye: Math.random() < 0.35 });
        }
    }

    function step(dt) {
        S.t += dt;
        S.kick = Math.max(0, S.kick - dt * 7);
        S.flash = Math.max(0, S.flash - dt * 9);
        S.hitT = Math.max(0, S.hitT - dt);
        if (S.pop) { S.pop.t += dt; if (S.pop.t > 1) S.pop = null; }
        S.feathers.forEach(function (f) { f.life += dt; f.vy += 240 * dt; f.vx *= 0.985; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; });
        S.feathers = S.feathers.filter(function (f) { return f.life < f.max; });

        // The view: the left stick (or the arrow keys) turns it, the right stick (or Q / E, the wheel) zooms.
        var ax = sticks.l.x + ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0);
        var ay = sticks.l.y + ((keys.ArrowDown || keys.s) ? 1 : 0) - ((keys.ArrowUp || keys.w) ? 1 : 0);
        ax = clamp(ax, -1, 1); ay = clamp(ay, -1, 1);
        var curve = function (v) { return Math.sign(v) * Math.pow(Math.abs(v), 1.6); };   // fine near the middle, fast at the rim
        var pan = (W * 1.25) / S.zoom;
        S.cam.x += curve(ax) * pan * dt; S.cam.y += curve(ay) * pan * dt;
        // The zoom stick works like aiming down the sight: pushed up it zooms in, let go it
        // springs back out. Q / E and the wheel step the zoom and leave it where it is.
        if (sticks.r.id !== null) S.zoomT = 1 + Math.max(0, -sticks.r.y) * (MAX_ZOOM - 1);
        else if (S.stickZoomed) S.zoomT = 1;
        S.stickZoomed = sticks.r.id !== null;
        if (keyZoom) S.zoomT = clamp(S.zoomT + keyZoom * dt * 2.5, 1, MAX_ZOOM);
        S.zoom += (S.zoomT - S.zoom) * Math.min(1, dt * 12);
        clampCam();
        var moving = Math.min(1, Math.abs(ax) + Math.abs(ay));
        S.spread += ((moving * 0.9) - S.spread) * Math.min(1, dt * 6);

        if (S.mode === 'banner') { S.banner -= dt; if (S.banner <= 0) { S.mode = 'play'; S.t = 0; releaseWave(); } return; }
        if (S.mode !== 'play') return;

        var top = 50, minX = S.bw * 0.5, maxX = S.worldW - S.bw * 0.5;
        S.birds.forEach(function (b) {
            b.life += dt; b.flap += dt * 12;
            if (b.state === 'fly') {
                b.turn -= dt;
                if (b.turn <= 0) {
                    // A new heading: up when low, down when high, either in between.
                    var band = (b.y - top) / Math.max(1, S.ground - top);
                    var down = Math.random() < (1 - band) * 0.85;
                    var ang = down ? rnd(Math.PI * 0.12, Math.PI * 0.88) : rnd(-Math.PI * 0.88, -Math.PI * 0.12);
                    b.vx = Math.cos(ang) * b.sp; b.vy = Math.sin(ang) * b.sp * 0.8; b.turn = rnd(0.6, 1.4);
                }
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx); }
                if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx); }
                if (b.y < top + S.bh * 0.5) { b.y = top + S.bh * 0.5; b.vy = Math.abs(b.vy) * 0.6; }
                if (b.y > S.ground - S.bh * 0.55 && b.life > 0.8) b.vy = -Math.abs(b.vy);
                if (b.life >= b.maxLife || S.shots <= 0) { b.state = 'away'; b.vx *= 0.4; b.vy = -b.sp * 1.4; S.marks[b.i] = -1; }
            } else if (b.state === 'away') {
                b.x += b.vx * dt; b.y += b.vy * dt;
            } else if (b.state === 'hit') {
                if (b.life > 0.35) { b.state = 'fall'; b.vy = 40; }
            } else if (b.state === 'fall') {
                b.vy += 1300 * dt; b.y += b.vy * dt; b.rot += dt * 7;
            }
        });
        S.birds = S.birds.filter(function (b) {
            if (b.state === 'away') return b.y > -S.bh * 3;
            if (b.state === 'fall') return b.y < S.ground + S.bh;
            return true;
        });
        if (!S.birds.length) {
            if (S.released < PER_ROUND) releaseWave();
            else endRound();
        }
    }
    function endRound() {
        var hits = S.marks.filter(function (m) { return m === 1; }).length;
        if (hits >= TO_PASS) {
            if (hits === PER_ROUND) S.score += 2000 * S.round;          // a clean round
            S.round++; startRound();
        } else {
            S.mode = 'over'; S.t = 0; ctl.hidden = true; S.zoomT = 1;
            if (S.score > S.best) { S.best = S.score; saveBest(S.best); S.newBest = true; } else S.newBest = false;
        }
    }

    // ---- Drawing ----------------------------------------------------------------
    var SERIF = "'Bodoni Moda','Didot',Georgia,serif", SANS = "'Raleway','Helvetica Neue',Arial,sans-serif";

    function sx(x) { return (x - S.cam.x) * S.zoom + W / 2; }
    function sy(y) { return (y - S.cam.y) * S.zoom + H / 2; }

    function spaced(text, x, y, sp) {
        var widths = text.split('').map(function (c) { return ctx.measureText(c).width; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + sp * (text.length - 1);
        var cx = x - total / 2, align = ctx.textAlign; ctx.textAlign = 'left';
        text.split('').forEach(function (c, i) { ctx.fillText(c, cx, y); cx += widths[i] + sp; });
        ctx.textAlign = align;
    }
    function bird(b) {
        var flip = b.vx > 0 ? -1 : 1;
        var flapS = b.state === 'fly' || b.state === 'away' ? 1 + Math.sin(b.flap) * 0.06 : 1;
        var w = S.bw * S.zoom, h = S.bh * S.zoom;
        ctx.save(); ctx.translate(sx(b.x), sy(b.y));
        if (b.state === 'fall') ctx.rotate(b.rot);
        ctx.scale(flip, flapS);
        if (b.state === 'hit') ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(b.life * 40));
        if (spriteReady) ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
        else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, h * 0.4, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }
    function feather(f) {
        var a = 1 - f.life / f.max, z = S.zoom, len = f.len * z;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(sx(f.x), sy(f.y)); ctx.rotate(f.r);
        ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -len / 2); ctx.lineTo(0, len / 2); ctx.stroke();
        for (var k = -len / 2 + 3; k < len / 2; k += 2.4) {
            var w = Math.sin((k + len / 2) / len * Math.PI) * len * 0.22;
            ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(-w, k - 2); ctx.moveTo(0, k); ctx.lineTo(w, k - 2); ctx.stroke();
        }
        if (f.eye) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, -len * 0.28, 2.4 * z, 3.2 * z, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }
    // The hedge along the bottom of the world: ivory shrubs, an ink outline, engraved hatching.
    function hedge() {
        var g = sy(S.ground + 6), r = Math.max(30, W / 10) * S.zoom, step = r * 1.15;
        if (g > H + 4) return;
        var startW = Math.floor((S.cam.x - W / 2 / S.zoom) / (step / S.zoom)) * (step / S.zoom) - step / S.zoom;
        ctx.save();
        ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-10, H + 10); ctx.lineTo(-10, g);
        for (var wx = startW; sx(wx) < W + step; wx += step / S.zoom) {
            var x = sx(wx), rr = r * (0.52 + 0.1 * Math.sin(wx * 0.05 + 1.3));
            ctx.lineTo(x + r * 0.58 - rr, g); ctx.arc(x + r * 0.58, g, rr, Math.PI, 0);
        }
        ctx.lineTo(W + 10, g); ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.clip();
        ctx.strokeStyle = 'rgba(17,17,17,.2)'; ctx.lineWidth = 1;
        var off = ((S.cam.x * S.zoom) % 9 + 9) % 9;
        for (var i = -H - off; i < W + H; i += 9) { ctx.beginPath(); ctx.moveTo(i, H + 10); ctx.lineTo(i + (H - g + r + 20) * 1.1, g - r - 10); ctx.stroke(); }
        ctx.restore();
    }
    // The sight: four short strokes around a gap that opens with movement and recoil, a
    // small dot, and a hit marker (four diagonal ticks) that flashes on a hit.
    function sight() {
        var cx = W / 2, cy = H / 2, gap = 7 + S.spread * 9 + S.kick * 8, len = 11;
        function strokes(col, wdt) {
            ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(cx - gap - len, cy); ctx.lineTo(cx - gap, cy);
            ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + gap + len, cy);
            ctx.moveTo(cx, cy - gap - len); ctx.lineTo(cx, cy - gap);
            ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + gap + len);
            ctx.stroke();
        }
        strokes('rgba(17,17,17,.55)', 4); strokes('#ffffff', 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 1, cy - 1, 2, 2);
        if (S.hitT > 0) {
            var a = S.hitT / 0.32, i1 = 6, i2 = 15;
            ctx.save(); ctx.globalAlpha = a;
            [['rgba(17,17,17,.6)', 4], ['#ffffff', 2]].forEach(function (p) {
                ctx.strokeStyle = p[0]; ctx.lineWidth = p[1]; ctx.beginPath();
                [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) { ctx.moveTo(cx + d[0] * i1, cy + d[1] * i1); ctx.lineTo(cx + d[0] * i2, cy + d[1] * i2); });
                ctx.stroke();
            });
            ctx.restore();
        }
        // Zoomed in: the edges darken, as through a sight.
        if (S.zoom > 1.15) {
            var k = Math.min(1, (S.zoom - 1.15) / 1.2);
            var g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.32, cx, cy, Math.max(W, H) * 0.75);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.55 * k) + ')');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.font = '500 10px ' + SANS; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
            ctx.fillText(S.zoom.toFixed(1) + '×', cx, cy + gap + len + 18);
        }
    }
    // Arrows at the edge of the view for the peacocks outside it.
    function pointers() {
        S.birds.forEach(function (b) {
            if (b.state !== 'fly') return;
            var x = sx(b.x), y = sy(b.y), m = 26;
            if (x > -10 && x < W + 10 && y > -10 && y < H + 10) return;
            var dx = x - W / 2, dy = y - H / 2, ang = Math.atan2(dy, dx);
            var t = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), (H / 2 - m - 60) / Math.max(1, Math.abs(dy)));
            var px = W / 2 + dx * t, py = H / 2 + dy * t;
            ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(17,17,17,.6)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        });
    }
    function hud() {
        var top = 24 + 40, pad = 20;
        ctx.save(); ctx.shadowColor = 'rgba(20,40,70,.45)'; ctx.shadowBlur = 8;
        // Score and round, top left.
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = '500 9.5px ' + SANS;
        ctx.fillText('ROUND ' + S.round, pad, top - 26);
        ctx.font = '500 24px ' + SERIF; ctx.fillText(S.score.toLocaleString('en-US'), pad, top);
        // Shots left: three brass shells under the score.
        for (var s = 0; s < SHOTS; s++) {
            var on = S.mode === 'play' ? s < S.shots : true, x = pad + s * 14;
            ctx.fillStyle = on ? BRASS : 'rgba(255,255,255,.35)'; ctx.fillRect(x, top + 12, 8, 13);
            ctx.fillStyle = on ? RED : 'rgba(255,255,255,.25)'; ctx.fillRect(x, top + 25, 8, 6);
        }
        ctx.restore();
        // The round's ten birds, top centre: filled when hit, struck through when they got away.
        var n = PER_ROUND, gap = Math.min(18, (W - 200) / n), x0 = W / 2 - (n - 1) * gap / 2, cy = top - 8;
        for (var i = 0; i < n; i++) {
            var m = S.marks[i] || 0, cx = x0 + i * gap;
            ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            if (m === 1) { ctx.fillStyle = '#ffffff'; ctx.fill(); }
            else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke(); }
            if (m === -1) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 6, cy + 6); ctx.lineTo(cx + 6, cy - 6); ctx.stroke(); }
        }
        ctx.textAlign = 'center';
    }
    function card(title, rows, foot) {
        var cw = Math.min(310, W - 48), ch = 178, cx = (W - cw) / 2, cy = H * 0.3;
        ctx.fillStyle = PAPER; ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
        ctx.strokeStyle = BRASS; ctx.strokeRect(cx + 5.5, cy + 5.5, cw - 11, ch - 11);
        ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '500 26px ' + SERIF; ctx.fillText(title, W / 2, cy + 48);
        rows.forEach(function (r, i) {
            var x = W / 2 + (i - (rows.length - 1) / 2) * cw * 0.32;
            ctx.font = '500 10px ' + SANS; ctx.fillStyle = MUTED; spaced(r[0], x, cy + 84, 2.5);
            ctx.fillStyle = INK; ctx.font = '500 24px ' + SERIF; ctx.fillText(r[1], x, cy + 122);
        });
        if (foot) {
            ctx.font = '500 11px ' + SANS; ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(20,40,70,.4)'; ctx.shadowBlur = 10;
            spaced(foot, W / 2, cy + ch + 32, 3); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
    }
    function moveSky() {
        // The sky turns with the view (more slowly: it is far away) and swells a little with the zoom.
        var tx = (S.cam.x - S.worldW / 2) * 0.22, ty = -(S.cam.y - S.worldH / 2) * 0.22;
        var maxX = W * 0.2, maxY = H * 0.2;
        skyEl.style.transform = 'scaleX(-1) translate(' + clamp(tx, -maxX, maxX).toFixed(1) + 'px,' + clamp(ty, -maxY, maxY).toFixed(1) + 'px) scale(' + (1 + (S.zoom - 1) * 0.3).toFixed(3) + ')';
    }
    function draw() {
        ctx.clearRect(0, 0, W, H);
        if (sky) sky.set({ speed: S.mode === 'play' ? 1.6 : 1 });
        moveSky();
        var k = S.kick ? (Math.random() - 0.5) * 7 * S.kick : 0;   // the gun's kick
        ctx.save(); ctx.translate(k, k * 0.6 - S.kick * 4);
        S.birds.forEach(bird);
        S.feathers.forEach(feather);
        hedge();
        if (S.pop) {
            ctx.textAlign = 'center'; ctx.font = '500 18px ' + SERIF; ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(20,40,70,.4)'; ctx.shadowBlur = 8;
            ctx.globalAlpha = Math.max(0, 1 - S.pop.t); ctx.fillText('+' + S.pop.n, sx(S.pop.x), sy(S.pop.y) - S.pop.t * 30);
            ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
        ctx.restore();
        if (S.flash) { ctx.fillStyle = 'rgba(255,255,255,' + (S.flash * 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
        if (S.mode === 'play' || S.mode === 'banner') { pointers(); sight(); hud(); }

        ctx.textAlign = 'center';
        if (S.mode === 'ready' || S.mode === 'banner') { ctx.shadowColor = 'rgba(20,40,70,.35)'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffffff'; }
        if (S.mode === 'ready') {
            var y0 = H * 0.24;
            ctx.font = '500 ' + Math.round(Math.min(48, W * 0.11)) + 'px ' + SERIF;
            ctx.fillText('Peacock Hunt', W / 2, y0);
            ctx.font = '500 12px ' + SANS; spaced('TAP TO START', W / 2, y0 + 32, 3);
            ctx.font = '400 12.5px ' + SANS;
            ctx.fillText('Left stick to aim, right stick to zoom, FIRE to shoot.', W / 2, y0 + 66);
            ctx.fillText('Three shots for every pair of peacocks.', W / 2, y0 + 85);
            ctx.fillText('Hit ' + TO_PASS + ' of ' + PER_ROUND + ' to reach the next round.', W / 2, y0 + 104);
            if (S.best) { ctx.font = '500 11px ' + SANS; spaced('BEST  ' + S.best.toLocaleString('en-US'), W / 2, y0 + 136, 3); }
        }
        if (S.mode === 'banner') {
            ctx.globalAlpha = Math.min(1, S.banner * 2);
            ctx.font = '500 ' + Math.round(Math.min(52, W * 0.12)) + 'px ' + SERIF;
            ctx.fillText('Round ' + S.round, W / 2, H * 0.3);
            ctx.font = '500 11px ' + SANS; spaced('HIT ' + TO_PASS + ' OF ' + PER_ROUND, W / 2, H * 0.3 + 30, 3);
            ctx.globalAlpha = 1;
        }
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        if (S.mode === 'over') {
            card(S.newBest ? 'A new best' : 'They got away',
                 [['SCORE', S.score.toLocaleString('en-US')], ['ROUND', String(S.round)], ['BEST', S.best.toLocaleString('en-US')]],
                 S.t > 0.6 ? 'TAP TO HUNT AGAIN' : '');
        }
        if (S.paused) {
            ctx.fillStyle = 'rgba(246,243,236,.82)'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = INK; ctx.font = '500 30px ' + SERIF; ctx.fillText('Paused', W / 2, H * 0.45);
            ctx.font = '500 11px ' + SANS; ctx.fillStyle = MUTED; spaced('TAP TO GO ON', W / 2, H * 0.45 + 28, 3);
        }
    }

    function loop(now) {
        raf = requestAnimationFrame(loop);
        var dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
        if (!S.paused) step(dt);
        draw();
    }

    function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (e.type === 'keydown') {
            if (k === ' ' || k === 'Enter') { e.preventDefault(); if (S.mode === 'play') fire(); else advance(); return; }
            if (k === 'q' || k === 'e') { keyZoom = k === 'e' ? 1 : -1; return; }
            if (/^(Arrow(Up|Down|Left|Right)|[wasd])$/.test(k)) { e.preventDefault(); keys[k] = true; }
        } else {
            if (k === 'q' || k === 'e') keyZoom = 0;
            keys[k] = false;
        }
    }

    function open() {
        build();
        root.classList.add('open');
        reset();
        document.documentElement.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        document.addEventListener('keyup', onKey);
        if (sky) sky.start();
        last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
        try { root.querySelector('.pg-x').focus({ preventScroll: true }); } catch (e) {}
    }
    function close() {
        if (!root) return;
        root.classList.remove('open');
        cancelAnimationFrame(raf);
        if (sky) sky.stop();
        keys = {}; keyZoom = 0;
        document.documentElement.style.overflow = '';
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('keyup', onKey);
        var mark = document.querySelector('[data-peacock-game]'); if (mark) try { mark.focus({ preventScroll: true }); } catch (e) {}
    }

    // Opened by a tap on the home page's peacock (or Enter / Space on it).
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-peacock-game]');
        if (t) { e.preventDefault(); e.stopPropagation(); open(); }
    }, true);
    document.addEventListener('keydown', function (e) {
        var t = e.target.closest && e.target.closest('[data-peacock-game]');
        if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); }
    });

    // Read-only peek at the birds on screen, for testing (CSS px from the sight).
    window.peacockGameBirds = function () {
        return S ? S.birds.filter(function (b) { return b.state === 'fly'; }).map(function (b) { return { dx: sx(b.x) - W / 2, dy: sy(b.y) - H / 2 }; }) : [];
    };
    window.openPeacockGame = open;
    window.closePeacockGame = close;
})();
