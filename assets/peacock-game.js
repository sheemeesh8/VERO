/* ==========================================================================
   Peacock Sniper — a sniper game behind the home page's peacock (feed.html).

   Tap the big peacock on the hero and a full-screen view opens over an
   engraved estate garden under a sky of drifting clouds (assets/cloud-shader.js):
   distant hills, a line of trees, lawns and hedges at several depths, and
   peacocks strolling, pecking and fanning their tails on them, near and far.

   The left joystick aims; the right one sets the scope's zoom (up to 8x) and
   leaves it there, so the right thumb is free for FIRE. Through the scope: a
   duplex crosshair with range marks below the centre, and a rangefinder. Far
   shots drop (hold over with the marks) and take time to arrive (lead a
   walking bird); the scope sways with your breathing, and HOLD steadies it for
   a few seconds. A bolt action: a short pause after each shot. Shots from the
   hip go wide. A miss near a bird startles it and it flies off to land
   elsewhere. Each level: a set of birds, a few rounds more than birds, and a
   time limit. Keyboard: arrows / WASD to aim, Q / E (or the wheel) to zoom,
   Shift to hold your breath, Space to fire. Esc or ✕ closes.

   Self-contained: injects its own overlay and styles. Opened by a tap on any
   [data-peacock-game] element, or window.openPeacockGame().
   ========================================================================== */
(function () {
    'use strict';

    var SPRITE_SRC = 'assets/brand/peacock-mark-intro.png?v=1';
    var BEST_KEY = 'vero_peacock_sniper_best';
    var INK = '#111111', PAPER = '#f6f3ec', BRASS = '#a8834a', MUTED = '#8a857c', RED = '#c23b2e';
    var LAWN = '#e6e7d3', LAWN_FAR = '#dfe1cf', HILL = '#e9ebe0';
    var MAX_ZOOM = 8, BOLT = 1.15, BREATH = 3.2;

    var CSS = '' +
        '.pg-root{position:fixed;inset:0;z-index:2147483200;background:' + PAPER + ';display:none;touch-action:none;overflow:hidden;' +
        '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
        '.pg-root.open{display:block;animation:pgIn .35s ease both}' +
        '@keyframes pgIn{from{opacity:0}to{opacity:1}}' +
        '.pg-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
        '.pg-root canvas.pg-sky{inset:-22%;width:144%;height:144%;transform-origin:50% 50%;will-change:transform}' +
        '.pg-root.no-gl{background:linear-gradient(180deg,#3876ba,#8cbfe8)}' +
        '.pg-x{position:absolute;z-index:3;top:calc(env(safe-area-inset-top,0px) + 14px);right:calc(env(safe-area-inset-right,0px) + 14px);' +
        'width:40px;height:40px;border:1px solid ' + INK + ';background:' + PAPER + ';color:' + INK + ';cursor:pointer;' +
        'display:flex;align-items:center;justify-content:center;padding:0}' +
        '.pg-x svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.6}' +
        '.pg-x:focus-visible{outline:2px solid ' + BRASS + ';outline-offset:2px}' +
        '.pg-ctl{position:absolute;inset:auto 0 0 0;height:0;z-index:2}' +
        '.pg-ctl[hidden]{display:none}' +
        '.pg-stick{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 26px);width:128px;height:128px;' +
        'background:rgba(246,243,236,.28);border:1.5px solid rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(17,17,17,.25) inset;' +
        '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);touch-action:none}' +
        '.pg-stick-l{left:calc(env(safe-area-inset-left,0px) + 22px)}' +
        '.pg-stick-r{right:calc(env(safe-area-inset-right,0px) + 22px)}' +
        '.pg-knob{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;' +
        'background:' + PAPER + ';border:1.5px solid ' + INK + ';box-shadow:0 4px 12px rgba(0,0,0,.22);pointer-events:none}' +
        '.pg-stick em{position:absolute;left:0;right:0;top:-20px;text-align:center;font:500 9.5px/1 Raleway,Arial,sans-serif;' +
        'letter-spacing:2.5px;color:#fff;font-style:normal;text-shadow:0 1px 6px rgba(20,40,70,.6);pointer-events:none}' +
        '.pg-stick-r::before,.pg-stick-r::after{position:absolute;left:0;right:0;text-align:center;font:500 13px/1 Raleway,Arial,sans-serif;color:#fff;' +
        'text-shadow:0 1px 6px rgba(20,40,70,.6);pointer-events:none}' +
        '.pg-stick-r::before{content:"+";top:10px}.pg-stick-r::after{content:"\\2212";bottom:10px}' +
        '.pg-btn{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 176px);width:74px;height:74px;border:1.5px solid #fff;' +
        'font:600 11px/1 Raleway,Arial,sans-serif;letter-spacing:2px;box-shadow:0 6px 18px rgba(0,0,0,.25);touch-action:none;cursor:pointer;padding:0;color:#fff}' +
        '.pg-fire{right:calc(env(safe-area-inset-right,0px) + 49px);background:rgba(194,59,46,.9)}' +
        '.pg-fire.cycling{background:rgba(120,110,100,.75)}' +
        '.pg-hold{left:calc(env(safe-area-inset-left,0px) + 49px);background:rgba(17,17,17,.55);font-size:10px}' +
        '.pg-hold.on{background:rgba(168,131,74,.92)}' +
        '.pg-btn:active{transform:scale(.94)}' +
        '.pg-root .pg-x:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5),' +
        '.pg-root .pg-stick:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5),' +
        '.pg-root .pg-knob:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5),' +
        '.pg-root .pg-btn:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5){border-radius:50% !important}' +
        '@media (max-width:360px){.pg-stick{width:112px;height:112px}.pg-btn{bottom:calc(env(safe-area-inset-bottom,0px) + 158px);width:66px;height:66px}' +
        '.pg-fire{right:calc(env(safe-area-inset-right,0px) + 45px)}.pg-hold{left:calc(env(safe-area-inset-left,0px) + 45px)}}';

    var root, canvas, ctx, skyEl, ctl, fireBtn, holdBtn, sprite, spriteReady = false, sky = null;
    var W = 0, H = 0, DPR = 1, raf = 0, last = 0;
    var S;   // game state
    var sticks = { l: { id: null, x: 0, y: 0 }, r: { id: null, x: 0, y: 0 } };
    var keys = {}, keyZoom = 0, holding = false;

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
        root.setAttribute('aria-label', 'Peacock Sniper. Aim with the left stick, zoom with the right, hold your breath and fire.');
        root.innerHTML = '<canvas class="pg-sky" aria-hidden="true"></canvas><canvas class="pg-play"></canvas>' +
            '<div class="pg-ctl" hidden>' +
                '<button type="button" class="pg-btn pg-hold" aria-label="Hold your breath">HOLD</button>' +
                '<div class="pg-stick pg-stick-l" data-stick="l" aria-label="Aim"><span class="pg-knob"></span><em>AIM</em></div>' +
                '<button type="button" class="pg-btn pg-fire" aria-label="Fire">FIRE</button>' +
                '<div class="pg-stick pg-stick-r" data-stick="r" aria-label="Zoom"><span class="pg-knob"></span><em>ZOOM</em></div>' +
            '</div>' +
            '<button type="button" class="pg-x" aria-label="Close the game">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
        document.body.appendChild(root);
        canvas = root.querySelector('.pg-play');
        ctx = canvas.getContext('2d');
        skyEl = root.querySelector('.pg-sky');
        ctl = root.querySelector('.pg-ctl');
        fireBtn = root.querySelector('.pg-fire');
        holdBtn = root.querySelector('.pg-hold');
        try {
            sky = window.VeroCloudShader ? window.VeroCloudShader(skyEl,
                { speed: 1, count: 5, cloudColor: '#fbf8f2', skyTopColor: '#3876ba', skyBottomColor: '#a9cdea' }) : null;
        } catch (e) { sky = null; }
        if (!sky) root.classList.add('no-gl');

        root.querySelector('.pg-x').addEventListener('click', function (e) { e.stopPropagation(); close(); });
        fireBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); fire(); });
        holdBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); holding = true; try { holdBtn.setPointerCapture(e.pointerId); } catch (x) {} });
        ['pointerup', 'pointercancel'].forEach(function (t) { holdBtn.addEventListener(t, function () { holding = false; }); });
        root.querySelectorAll('.pg-stick').forEach(bindStick);
        root.addEventListener('pointerdown', function (e) {
            if (e.target.closest('.pg-x, .pg-ctl')) return;
            e.preventDefault();
            if (!S) return;
            if (S.paused) { S.paused = false; last = performance.now(); return; }
            if (S.mode === 'play') fire(); else advance();
        });
        root.addEventListener('wheel', function (e) { if (!S || S.mode !== 'play') return; e.preventDefault(); S.zoomT = clamp(S.zoomT - e.deltaY * 0.01, 1, MAX_ZOOM); }, { passive: false });
        sprite = new Image();
        sprite.onload = function () { spriteReady = true; };
        sprite.src = SPRITE_SRC;
        window.addEventListener('resize', function () { if (root.classList.contains('open')) size(); });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.mode === 'play') S.paused = true; });
    }

    function bindStick(el) {
        var st = sticks[el.getAttribute('data-stick')], knob = el.querySelector('.pg-knob');
        function move(e) {
            var r = el.getBoundingClientRect(), R = r.width / 2 - 14;
            var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
            if (d > R) { dx *= R / d; dy *= R / d; }
            st.x = dx / R; st.y = dy / R;
            knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        }
        function end(e) { if (e.pointerId !== st.id) return; st.id = null; st.x = 0; st.y = 0; knob.style.transform = ''; }
        el.addEventListener('pointerdown', function (e) {
            e.preventDefault(); e.stopPropagation();
            st.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x) {}
            move(e);
        });
        el.addEventListener('pointermove', function (e) { if (e.pointerId === st.id) move(e); });
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
    }

    // ---- The world: a garden seen in depth -------------------------------------------
    // Depth d runs from 0 (the horizon) to 1 (the near lawn). A thing at depth d stands on
    // groundY(d), is drawn at scaleAt(d) and is rangeAt(d) metres away.
    function groundY(d) { return S.horizon + (S.worldH * 0.98 - S.horizon) * Math.pow(d, 1.35); }
    function scaleAt(d) { return 0.12 + 0.88 * Math.pow(d, 1.25); }
    function rangeAt(d) { return Math.round(90 + (1 - d) * 610); }
    function depthAtY(y) { return clamp(Math.pow(clamp((y - S.horizon) / (S.worldH * 0.98 - S.horizon), 0, 1), 1 / 1.35), 0, 1); }
    // Bullet drop in world px over a range (none up close, real hold-over far off).
    function dropAt(m) { return Math.pow(Math.max(0, m - 100) / 100, 1.55) * H * 0.0085; }

    function size() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = root.clientWidth; H = root.clientHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        if (S) {
            S.worldW = Math.max(W * 2.4, 1100); S.worldH = H * 1.15;
            S.horizon = S.worldH * 0.4;
            S.bh = Math.min(H * 0.2, 190);                         // a peacock's height on the near lawn
            S.bw = S.bh * 790 / 983;
            buildScenery();
            clampCam();
        }
    }
    function clampCam() {
        var hw = W / 2 / S.zoom, hh = H / 2 / S.zoom;
        S.cam.x = clamp(S.cam.x, hw, S.worldW - hw);
        S.cam.y = clamp(S.cam.y, Math.min(hh, S.horizon), S.worldH - hh);
    }
    // Fixed scenery for the level: hills along the horizon, a line of round trees, and
    // hedges across the lawn at a few depths (they hide the birds behind them).
    function buildScenery() {
        var seed = (S.level || 1) * 97.3;
        function sr(i) { var x = Math.sin(seed + i * 12.9898) * 43758.5453; return x - Math.floor(x); }
        S.hills = [];
        for (var x = -200, i = 0; x < S.worldW + 400; x += 160 + sr(i) * 160, i++) S.hills.push({ x: x, h: 40 + sr(i + 50) * 90 });
        S.trees = [];
        for (var tx = 40, j = 0; tx < S.worldW; tx += 120 + sr(j + 100) * 220, j++) S.trees.push({ x: tx, d: 0.05 + sr(j + 200) * 0.06, r: 0.8 + sr(j + 300) * 0.5 });
        S.hedges = [0.3, 0.55, 0.8].map(function (d, k) {
            var segs = [];
            for (var hx = sr(k + 400) * 300; hx < S.worldW; hx += 260 + sr(hx) * 360) segs.push({ x: hx, w: 140 + sr(hx + 1) * 260 });
            return { d: d, segs: segs };
        });
    }

    // ---- Game flow ----------------------------------------------------------------
    function reset() {
        S = { mode: 'ready', t: 0, level: 1, score: 0, best: best(), birds: [], feathers: [], puffs: [], shots: [],
              ammo: 0, toHit: 0, hits: 0, time: 0, banner: 0, kick: 0, bolt: 0, flash: 0, hitT: 0, paused: false, newBest: false,
              pop: null, breath: BREATH, winded: 0, cam: { x: 0, y: 0 }, zoom: 1, zoomT: 1, sway: { x: 0, y: 0 } };
        size();
        S.cam.x = S.worldW / 2; S.cam.y = S.horizon + H * 0.18; clampCam();
        ctl.hidden = true;
    }
    function advance() {
        if (S.mode === 'ready') startLevel();
        else if (S.mode === 'over' && S.t > 0.6) { reset(); startLevel(); }
    }
    function startLevel() {
        S.mode = 'banner'; S.t = 0; S.banner = 1.6;
        S.toHit = 3 + S.level; S.hits = 0; S.ammo = S.toHit + 2; S.time = 55 + S.level * 8;
        buildScenery();
        S.birds = [];
        for (var i = 0; i < S.toHit; i++) S.birds.push(newBird());
        ctl.hidden = false;
    }
    var KINDS = [
        { name: 'stroller', pace: 1.0 },    // walks along, now and then turns
        { name: 'pecker',   pace: 0.5 },    // short steps, head down to peck
        { name: 'show-off', pace: 0.35 },   // stops to fan its tail
        { name: 'pacer',    pace: 1.5 }     // walks briskly back and forth
    ];
    function newBird() {
        var k = KINDS[Math.floor(Math.random() * KINDS.length)];
        var d = rnd(0.12, 0.95);
        return { kind: k.name, pace: k.pace * rnd(0.8, 1.2) * (1 + (S.level - 1) * 0.12), d: d, x: rnd(W * 0.2, S.worldW - W * 0.2),
                 dir: Math.random() < 0.5 ? -1 : 1, phase: 0, pt: rnd(0.5, 2), bob: rnd(0, 6), state: 'walk', life: 0, alpha: 1,
                 vx: 0, vy: 0, y: 0, rot: 0, fan: 1 };
    }
    function birdBox(b) {                                       // where a bird stands, and its size, in the world
        var s = scaleAt(b.d), h = S.bh * s * (b.kind === 'show-off' && b.phase ? 1.05 : 1), w = S.bw * s * b.fan;
        var y = b.state === 'flee' ? b.y : groundY(b.d) - h * 0.48 + (b.state === 'walk' && b.kind === 'pecker' && b.phase ? h * 0.06 : 0);
        return { x: b.x, y: y, w: w, h: h };
    }

    function scoped() { return clamp((S.zoom - 1.35) / 0.45, 0, 1); }
    function aimPoint() { return { x: S.cam.x + S.sway.x, y: S.cam.y + S.sway.y }; }

    function fire() {
        if (!S || S.mode !== 'play' || S.paused || S.bolt > 0 || S.ammo <= 0) return;
        S.ammo--; S.kick = 1; S.flash = 1; S.bolt = BOLT;
        if (navigator.vibrate) { try { navigator.vibrate(22); } catch (e) {} }
        var a = aimPoint(), sc = scoped();
        if (sc < 0.9) { a.x += rnd(-1, 1) * W * 0.08; a.y += rnd(-1, 1) * H * 0.06; }      // from the hip: anywhere near
        // The range is the distance to whatever the bullet's path meets, not to the point aimed
        // at: aiming above a far bird to allow for the drop must not lengthen the shot. So take
        // the nearest bird the dropping path would meet, else the ground it comes down on.
        var d = null, m = 900;
        S.birds.forEach(function (b) {
            if (b.state !== 'walk') return;
            var bx = birdBox(b), mb = rangeAt(b.d), y = a.y + dropAt(mb);
            if (Math.abs(a.x - bx.x) < bx.w * 0.6 && Math.abs(y - bx.y) < bx.h * 0.6 && (d === null || b.d > d)) { d = b.d; m = mb; }
        });
        if (d === null) {
            for (var t = 1; t >= 0; t -= 0.01) {            // walk out from the near lawn to where the path meets the ground
                if (a.y + dropAt(rangeAt(t)) <= groundY(t)) { d = t; m = rangeAt(t); }
                else break;
            }
            if (d === null) d = 0;
        }
        S.shots.push({ x: a.x, y: a.y + dropAt(m), m: m, t: m / 850, d: d });   // lands after its flight time, lower by its drop
    }
    function birdAt(x, y, pad) {
        var hit = null, bestD = 1e9; pad = pad || 1;
        S.birds.forEach(function (b) {
            if (b.state !== 'walk') return;
            var bx = birdBox(b), dx = (x - bx.x) / (bx.w * 0.5 * pad), dy = (y - bx.y) / (bx.h * 0.5 * pad), q = dx * dx + dy * dy;
            if (q <= 1 && (q < bestD || b.d > (hit ? hit.d : 0))) { bestD = q; hit = b; }
        });
        return hit;
    }
    function land(shot) {
        var b = birdAt(shot.x, shot.y, 0.92);
        if (b && hiddenByHedge(b, shot.y)) b = null;
        if (b) {
            b.state = 'down'; b.life = 0;
            S.hits++; S.hitT = 0.45;
            var pts = 600 + shot.m * 3 + Math.round(S.time * 4);
            S.score += pts;
            var bx = birdBox(b);
            S.pop = { x: bx.x, y: bx.y - bx.h * 0.6, text: '+' + pts + '  ·  ' + shot.m + ' m', t: 0 };
            for (var k = 0; k < 16; k++) S.feathers.push({ x: bx.x + rnd(-6, 6), y: bx.y + rnd(-10, 10), vx: rnd(-90, 90), vy: rnd(-160, 10),
                r: rnd(0, 6.28), vr: rnd(-5, 5), len: rnd(10, 20) * scaleAt(b.d) * 2, life: 0, max: rnd(1, 1.8), eye: Math.random() < 0.35 });
        } else {
            S.puffs.push({ x: shot.x, y: shot.y, d: shot.d, t: 0 });
        }
        // The crack startles the birds near where it landed: they fly up and settle elsewhere.
        S.birds.forEach(function (o) {
            if (o.state !== 'walk' || o === b) return;
            var bx = birdBox(o);
            if (Math.abs(bx.x - shot.x) < W * 0.32 && Math.abs(o.d - shot.d) < 0.3 && Math.random() < 0.7) {
                o.state = 'flee'; o.y = bx.y; o.vx = (bx.x < shot.x ? -1 : 1) * rnd(120, 220); o.vy = -rnd(160, 260); o.life = 0;
            }
        });
    }
    function hiddenByHedge(b, y) {
        // A shot low on a bird standing behind a hedge goes into the hedge.
        var bx = birdBox(b);
        return S.hedges.some(function (h) {
            if (h.d <= b.d || h.d - b.d > 0.25) return false;
            var top = groundY(h.d) - 26 * scaleAt(h.d) * (S.bh / 140);
            return y > top && h.segs.some(function (sg) { return bx.x > sg.x && bx.x < sg.x + sg.w; });
        });
    }

    function step(dt) {
        S.t += dt;
        S.kick = Math.max(0, S.kick - dt * 5);
        S.flash = Math.max(0, S.flash - dt * 9);
        S.hitT = Math.max(0, S.hitT - dt);
        if (S.pop) { S.pop.t += dt; if (S.pop.t > 1.4) S.pop = null; }
        S.feathers.forEach(function (f) { f.life += dt; f.vy += 200 * dt; f.vx *= 0.985; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; });
        S.feathers = S.feathers.filter(function (f) { return f.life < f.max; });
        S.puffs.forEach(function (p) { p.t += dt; });
        S.puffs = S.puffs.filter(function (p) { return p.t < 1; });

        // Aim and zoom. The zoom stick changes the zoom while pushed and leaves it there.
        var ax = sticks.l.x + ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0);
        var ay = sticks.l.y + ((keys.ArrowDown || keys.s) ? 1 : 0) - ((keys.ArrowUp || keys.w) ? 1 : 0);
        ax = clamp(ax, -1, 1); ay = clamp(ay, -1, 1);
        var curve = function (v) { return Math.sign(v) * Math.pow(Math.abs(v), 1.8); };
        var pan = (W * 1.1) / S.zoom;
        S.cam.x += curve(ax) * pan * dt; S.cam.y += curve(ay) * pan * dt;
        if (sticks.r.id !== null) S.zoomT = clamp(S.zoomT - sticks.r.y * dt * 5, 1, MAX_ZOOM);
        if (keyZoom) S.zoomT = clamp(S.zoomT + keyZoom * dt * 5, 1, MAX_ZOOM);
        S.zoom += (S.zoomT - S.zoom) * Math.min(1, dt * 10);
        clampCam();

        // Breathing: the scope sways; holding the breath steadies it until the air runs out.
        var hold = (holding || keys.Shift) && S.winded <= 0 && S.breath > 0;
        if (hold) S.breath = Math.max(0, S.breath - dt); else S.breath = Math.min(BREATH, S.breath + dt * 0.8);
        if (S.breath <= 0 && S.winded <= 0) S.winded = 2.2;
        S.winded = Math.max(0, S.winded - dt);
        if (holdBtn) holdBtn.classList.toggle('on', hold);
        var amp = (hold ? 0.12 : S.winded > 0 ? 2.2 : 1) * 3.4 * (0.4 + scoped() * 0.6);
        S.sway.x = (Math.sin(S.t * 0.9) * 1.0 + Math.sin(S.t * 2.3) * 0.25) * amp;
        S.sway.y = (Math.sin(S.t * 1.3 + 1) * 0.8 + Math.sin(S.t * 3.1) * 0.2) * amp;

        S.bolt = Math.max(0, S.bolt - dt);
        if (fireBtn) fireBtn.classList.toggle('cycling', S.bolt > 0 || S.ammo <= 0);

        if (S.mode === 'banner') { S.banner -= dt; if (S.banner <= 0) { S.mode = 'play'; S.t = 0; } return; }
        if (S.mode !== 'play') return;

        S.time = Math.max(0, S.time - dt);
        S.shots.forEach(function (s) { s.t -= dt; if (s.t <= 0) { s.done = true; land(s); } });
        S.shots = S.shots.filter(function (s) { return !s.done; });

        S.birds.forEach(function (b) {
            b.life += dt; b.bob += dt * 6;
            if (b.state === 'walk') walk(b, dt);
            else if (b.state === 'flee') {
                b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 40 * dt;
                if (b.life > 2.4) {                              // it settles somewhere else in the garden
                    var nb = newBird(); nb.kind = b.kind; nb.pace = b.pace; Object.assign(b, nb);
                }
            } else if (b.state === 'down') {
                b.rot = Math.min(Math.PI / 2, b.rot + dt * 6);
                if (b.life > 0.6) b.alpha = Math.max(0, 1 - (b.life - 0.6) * 1.5);
            }
        });
        S.birds = S.birds.filter(function (b) { return !(b.state === 'down' && b.alpha <= 0); });

        if (S.hits >= S.toHit && !S.shots.length) {
            S.score += Math.round(S.time * 20) + S.ammo * 300;       // time and rounds left over
            S.level++; startLevel(); return;
        }
        if ((S.ammo <= 0 && !S.shots.length) || S.time <= 0) {
            S.mode = 'over'; S.t = 0; ctl.hidden = true; S.zoomT = 1;
            S.reason = S.time <= 0 ? 'Out of time' : 'Out of rounds';
            if (S.score > S.best) { S.best = S.score; saveBest(S.best); S.newBest = true; } else S.newBest = false;
        }
    }
    function walk(b, dt) {
        b.pt -= dt;
        if (b.pt <= 0) {
            if (b.kind === 'pecker') { b.phase = b.phase ? 0 : 1; b.pt = b.phase ? rnd(0.5, 1.2) : rnd(0.5, 1.0); }
            else if (b.kind === 'show-off') { b.phase = b.phase ? 0 : 1; b.pt = b.phase ? rnd(1.5, 3) : rnd(1, 2.2); }
            else if (b.kind === 'pacer') { b.dir *= -1; b.pt = rnd(1.4, 2.6); }
            else { if (Math.random() < 0.45) b.dir *= -1; b.pt = rnd(1.2, 3); }
        }
        var moving = !(b.kind === 'pecker' && b.phase) && !(b.kind === 'show-off' && b.phase);
        b.fan += ((b.kind === 'show-off' && b.phase ? 1.25 : 1) - b.fan) * Math.min(1, dt * 4);
        var sp = S.bh * 0.55 * scaleAt(b.d) * b.pace;        // walking pace, in body lengths, by depth
        if (moving) b.x += b.dir * sp * dt;
        if (b.x < W * 0.1) { b.x = W * 0.1; b.dir = 1; }
        if (b.x > S.worldW - W * 0.1) { b.x = S.worldW - W * 0.1; b.dir = -1; }
    }

    // ---- Drawing --------------------------------------------------------------------
    var SERIF = "'Bodoni Moda','Didot',Georgia,serif", SANS = "'Raleway','Helvetica Neue',Arial,sans-serif";
    var V = { cx: 0, cy: 0, z: 1 };                             // the view being drawn (camera + sway)
    function sx(x) { return (x - V.cx) * V.z + W / 2; }
    function sy(y) { return (y - V.cy) * V.z + H / 2; }

    function spaced(text, x, y, sp) {
        var widths = text.split('').map(function (c) { return ctx.measureText(c).width; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + sp * (text.length - 1);
        var cx = x - total / 2, align = ctx.textAlign; ctx.textAlign = 'left';
        text.split('').forEach(function (c, i) { ctx.fillText(c, cx, y); cx += widths[i] + sp; });
        ctx.textAlign = align;
    }
    function hatchRect(x0, y0, x1, y1, gap, alpha) {
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
        ctx.strokeStyle = 'rgba(17,17,17,' + alpha + ')'; ctx.lineWidth = 1;
        var h = y1 - y0;
        for (var i = x0 - h; i < x1; i += gap) { ctx.beginPath(); ctx.moveTo(i, y1); ctx.lineTo(i + h, y0); ctx.stroke(); }
        ctx.restore();
    }
    function scenery() {
        var hy = sy(S.horizon);
        // Hills along the horizon (they turn more slowly: further away).
        ctx.save();
        var px = (S.cam.x - S.worldW / 2) * 0.45;
        ctx.fillStyle = HILL; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-10, hy + 2);
        S.hills.forEach(function (h, i) {
            var x = sx(h.x + px), nx = sx((S.hills[i + 1] || h).x + px);
            ctx.quadraticCurveTo((x + nx) / 2, hy - h.h * V.z * 0.6, nx, hy + 2);
        });
        ctx.lineTo(W + 10, hy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        // The lawn, paler toward the horizon, ruled with fine lines that close up with distance.
        var g = ctx.createLinearGradient(0, hy, 0, sy(S.worldH));
        g.addColorStop(0, LAWN_FAR); g.addColorStop(1, LAWN);
        ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy + 20);
        ctx.strokeStyle = 'rgba(17,17,17,.05)'; ctx.lineWidth = 1;
        for (var d = 0.06; d < 1; d += 0.11) { var yy = sy(groundY(d)); if (yy > H) break; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
        // The tree line: round, clipped trees on short trunks, hatched on their shade side.
        S.trees.forEach(function (t) {
            var x = sx(t.x), base = sy(groundY(t.d)), s = scaleAt(t.d) * V.z, r = 150 * t.r * s * (S.bh / 140);
            if (x < -r * 2 || x > W + r * 2) return;
            ctx.fillStyle = INK; ctx.fillRect(x - r * 0.08, base - r * 0.9, r * 0.16, r * 0.9);
            ctx.fillStyle = '#d9dcc8'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(x, base - r * 1.6, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.save(); ctx.beginPath(); ctx.arc(x, base - r * 1.6, r, 0, Math.PI * 2); ctx.clip();
            hatchRect(x, base - r * 2.7, x + r, base - r * 0.5, 4, 0.25); ctx.restore();
        });
    }
    function hedgeRow(h) {
        var base = sy(groundY(h.d)), s = scaleAt(h.d) * V.z * (S.bh / 140), hh = 26 * s;
        if (base - hh > H + 10) return;
        h.segs.forEach(function (sg) {
            var x0 = sx(sg.x), x1 = sx(sg.x + sg.w);
            if (x1 < -20 || x0 > W + 20) return;
            ctx.fillStyle = '#dfe2cd'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(x0, base);
            var n = Math.max(2, Math.round((x1 - x0) / (hh * 1.1)));
            for (var i = 0; i < n; i++) { var a = x0 + (x1 - x0) * i / n, b2 = x0 + (x1 - x0) * (i + 1) / n; ctx.quadraticCurveTo((a + b2) / 2, base - hh * 1.35, b2, base - hh * 0.55); }
            ctx.lineTo(x1, base); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.save(); ctx.clip(); hatchRect(x0, base - hh * 1.4, x1, base, Math.max(3, 5 * s), 0.22); ctx.restore();
        });
    }
    function birdDraw(b) {
        var bx = birdBox(b), w = bx.w * V.z, h = bx.h * V.z, x = sx(bx.x), y = sy(bx.y);
        if (x < -w || x > W + w || y < -h || y > H + h) return;
        var flip = b.state === 'flee' ? (b.vx > 0 ? -1 : 1) : (b.dir > 0 ? -1 : 1);   // the drawing faces left
        ctx.save(); ctx.translate(x, y + h * 0.48); ctx.globalAlpha = b.alpha;
        if (b.state === 'down') ctx.rotate(b.rot * -flip);
        var bob = b.state === 'walk' ? Math.sin(b.bob) * 0.02 : 0;
        ctx.scale(flip, 1 + bob);
        if (spriteReady) ctx.drawImage(sprite, -w / 2, -h, w, h);
        else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, -h / 2, w * 0.4, h * 0.4, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }
    function feather(f) {
        var a = 1 - f.life / f.max, len = f.len * V.z * 0.5;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(sx(f.x), sy(f.y)); ctx.rotate(f.r);
        ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -len / 2); ctx.lineTo(0, len / 2); ctx.stroke();
        for (var k = -len / 2 + 3; k < len / 2; k += 2.4) {
            var w = Math.sin((k + len / 2) / len * Math.PI) * len * 0.22;
            ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(-w, k - 2); ctx.moveTo(0, k); ctx.lineTo(w, k - 2); ctx.stroke();
        }
        ctx.restore();
    }
    function puff(p) {                                          // a miss kicks up a little dust
        var s = scaleAt(p.d) * V.z * (S.bh / 140), r = (6 + p.t * 22) * s;
        ctx.save(); ctx.globalAlpha = (1 - p.t) * 0.7; ctx.strokeStyle = INK; ctx.lineWidth = 1;
        for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(sx(p.x) + (i - 2) * r * 0.5, sy(p.y) - r * 0.3 - (i % 2) * r * 0.4, r * 0.5, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
    }
    // The scene at the current view, with birds and hedges drawn back to front.
    function scene() {
        scenery();
        var things = [];
        S.hedges.forEach(function (h) { things.push({ d: h.d + 0.001, f: function () { hedgeRow(h); } }); });
        S.birds.forEach(function (b) { things.push({ d: b.state === 'flee' ? 2 : b.d, f: function () { birdDraw(b); } }); });
        things.sort(function (a, b) { return a.d - b.d; }).forEach(function (t) { t.f(); });
        S.puffs.forEach(puff);
        S.feathers.forEach(feather);
        if (S.pop) {
            ctx.textAlign = 'center'; ctx.font = '500 16px ' + SERIF; ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(20,40,70,.6)'; ctx.shadowBlur = 8;
            ctx.globalAlpha = Math.max(0, 1 - S.pop.t / 1.4); ctx.fillText(S.pop.text, sx(S.pop.x), sy(S.pop.y) - S.pop.t * 24);
            ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
    }

    // The rifle at the hip: a long engraved bolt-action rifle with its scope on top,
    // pointing into the scene. Drawn along its length (y runs up the barrel).
    function rifle() {
        var sc = scoped(); if (sc >= 1) return;
        var L = Math.min(H * 0.5, 460), wn = Math.min(W * 0.22, 150);
        var bx = W * 0.66 + S.kick * 10, by = H + 30 + S.kick * 30 + sc * H * 0.3, tx = W * 0.5, ty = H * 0.52;
        var ang = Math.atan2(tx - bx, by - ty);
        ctx.save(); ctx.globalAlpha = 1 - sc; ctx.translate(bx, by); ctx.rotate(ang + S.kick * 0.06);
        function wAt(t, k) { return (wn + (wn * 0.3 - wn) * t) * k; }
        function band(t0, t1, k0, k1, ox) {
            ox = ox || 0;
            ctx.beginPath(); ctx.moveTo(-wAt(t0, k0) / 2 + ox, -L * t0); ctx.lineTo(-wAt(t1, k1) / 2 + ox, -L * t1);
            ctx.lineTo(wAt(t1, k1) / 2 + ox, -L * t1); ctx.lineTo(wAt(t0, k0) / 2 + ox, -L * t0); ctx.closePath();
        }
        // Walnut stock and fore-end (engraved), the steel barrel running on to the muzzle.
        ctx.fillStyle = '#3b2a1e'; band(0, 0.62, 0.9, 0.55); ctx.fill();
        ctx.save(); band(0, 0.62, 0.9, 0.55); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.1)';
        for (var i = 0; i < L; i += 5) { ctx.beginPath(); ctx.moveTo(-wn, -i); ctx.lineTo(wn, -i - wn * 0.5); ctx.stroke(); } ctx.restore();
        ctx.fillStyle = INK; band(0.55, 1, 0.22, 0.4); ctx.fill();
        // The bolt handle with its round knob, on the right.
        ctx.strokeStyle = INK; ctx.lineWidth = wn * 0.06; ctx.beginPath(); ctx.moveTo(wAt(0.2, 0.3), -L * 0.2); ctx.lineTo(wAt(0.2, 0.75), -L * 0.18 + S.bolt * 12); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wAt(0.2, 0.78), -L * 0.18 + S.bolt * 12, wn * 0.06, 0, Math.PI * 2); ctx.fill();
        // The scope: a long tube with a bell at each end and the turrets in the middle.
        ctx.fillStyle = '#1a1917'; band(0.1, 0.62, 0.42, 0.3, 0); ctx.fill();
        ctx.fillStyle = INK; band(0.08, 0.16, 0.6, 0.56); ctx.fill(); band(0.56, 0.66, 0.42, 0.46); ctx.fill();
        ctx.fillStyle = '#2a2724'; ctx.fillRect(-wAt(0.36, 0.1), -L * 0.4, wAt(0.36, 0.2), L * 0.05);
        ctx.fillRect(wAt(0.36, 0.16), -L * 0.385, wAt(0.36, 0.14), L * 0.03);
        ctx.strokeStyle = BRASS; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-wAt(0.17, 0.2), -L * 0.17); ctx.lineTo(-wAt(0.55, 0.14), -L * 0.55); ctx.stroke();
        ctx.fillStyle = 'rgba(140,190,230,.6)'; ctx.beginPath(); ctx.ellipse(0, -L * 0.1, wAt(0.1, 0.22), wAt(0.1, 0.1), 0, 0, Math.PI * 2); ctx.fill();
        if (S.kick > 0.6) {
            var k = (S.kick - 0.6) / 0.4, fy = -L * 1.03;
            ctx.fillStyle = 'rgba(255,220,150,' + (0.9 * k) + ')';
            ctx.beginPath();
            for (var j = 0; j < 12; j++) { var aa = j / 12 * Math.PI * 2, rr = (j % 2 ? 6 : 20) * (0.7 + k * 0.6); ctx.lineTo(Math.cos(aa) * rr, fy + Math.sin(aa) * rr * 1.5); }
            ctx.closePath(); ctx.fill();
        }
        ctx.restore();
    }

    // The scope: black all round a wide round lens, a duplex crosshair (thick outer posts,
    // fine centre lines), range marks below the centre for hold-over (3 = 300 m …), lead
    // dots across, the zoom, a rangefinder and the breath meter.
    function scopeView() {
        var a = scoped(); if (a <= 0) return;
        var cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.46;
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = '#0c0b0a';
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, R, 0, Math.PI * 2, true); ctx.fill('evenodd');
        var g = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R);
        g.addColorStop(0, 'rgba(12,11,10,0)'); g.addColorStop(1, 'rgba(12,11,10,.85)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        [[-R, 0, -R * 0.42, 0], [R * 0.42, 0, R, 0], [0, -R, 0, -R * 0.42], [0, R * 0.42, 0, R]].forEach(function (l) {
            ctx.beginPath(); ctx.moveTo(cx + l[0], cy + l[1]); ctx.lineTo(cx + l[2], cy + l[3]); ctx.stroke();
        });
        ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - R * 0.42, cy); ctx.lineTo(cx + R * 0.42, cy); ctx.moveTo(cx, cy - R * 0.42); ctx.lineTo(cx, cy + R * 0.42); ctx.stroke();
        // Range marks: a bird at that range under the mark is hit (the drop is allowed for).
        ctx.fillStyle = '#000'; ctx.font = '500 9px ' + SANS; ctx.textAlign = 'left';
        [200, 300, 400, 500, 600, 700].forEach(function (m) {
            var off = dropAt(m) * S.zoom; if (off < 6 || off > R * 0.42) return;
            ctx.fillRect(cx - 5, cy + off - 0.75, 10, 1.5); ctx.fillText(String(m / 100), cx + 8, cy + off + 3);
        });
        for (var i = 1; i <= 3; i++) { [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(cx + s * i * R * 0.1, cy, 1.8, 0, Math.PI * 2); ctx.fill(); }); }
        var hold = (holding || keys.Shift) && S.winded <= 0 && S.breath > 0;
        ctx.fillStyle = hold ? RED : '#000'; ctx.beginPath(); ctx.arc(cx, cy, hold ? 2.2 : 1.4, 0, Math.PI * 2); ctx.fill();
        // Readouts round the lens.
        var ap = aimPoint(), tb = birdAt(ap.x, ap.y), rng = tb ? rangeAt(tb.d) : (ap.y > S.horizon ? rangeAt(depthAtY(ap.y)) : null);
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '500 11px ' + SANS;
        spaced((rng ? rng + ' M' : '--- M') + '   ·   ' + S.zoom.toFixed(1) + '×', cx, cy + R + 22, 2);
        var bw = 90, bxx = cx - bw / 2, byy = cy - R - 20;
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(bxx, byy, bw, 3);
        ctx.fillStyle = S.winded > 0 ? RED : '#ffffff'; ctx.fillRect(bxx, byy, bw * S.breath / BREATH, 3);
        ctx.font = '500 9px ' + SANS; spaced(S.winded > 0 ? 'OUT OF BREATH' : 'BREATH', cx, byy - 6, 2);
        if (tb && rng) { ctx.fillStyle = RED; ctx.font = '600 10px ' + SANS; spaced('TARGET', cx, cy - R * 0.5 - 8, 2); }
        if (S.bolt > 0) { ctx.fillStyle = '#ffffff'; ctx.font = '500 10px ' + SANS; spaced('CHAMBERING', cx, cy + R * 0.62, 2.5); }
        ctx.restore();
    }
    function hipSight() {
        var a = 1 - scoped(); if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - 1.5, H / 2 - 1.5, 3, 3);
        ctx.restore();
    }
    function hitMarker() {
        if (S.hitT <= 0) return;
        var cx = W / 2, cy = H / 2, a = S.hitT / 0.45;
        ctx.save(); ctx.globalAlpha = a;
        [['rgba(17,17,17,.7)', 4], [RED, 2]].forEach(function (p) {
            ctx.strokeStyle = p[0]; ctx.lineWidth = p[1]; ctx.beginPath();
            [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) { ctx.moveTo(cx + d[0] * 7, cy + d[1] * 7); ctx.lineTo(cx + d[0] * 17, cy + d[1] * 17); });
            ctx.stroke();
        });
        ctx.restore();
    }
    function pointers() {
        S.birds.forEach(function (b) {
            if (b.state !== 'walk') return;
            var bx = birdBox(b), x = sx(bx.x), y = sy(bx.y), m = 26;
            if (x > -10 && x < W + 10 && y > -10 && y < H + 10) return;
            var dx = x - W / 2, dy = y - H / 2, ang = Math.atan2(dy, dx);
            var t = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), (H / 2 - m - 110) / Math.max(1, Math.abs(dy)));
            ctx.save(); ctx.translate(W / 2 + dx * t, H / 2 + dy * t); ctx.rotate(ang); ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(17,17,17,.6)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        });
    }
    function hud() {
        var top = 64, pad = 20;
        ctx.save(); ctx.shadowColor = 'rgba(10,20,40,.55)'; ctx.shadowBlur = 8; ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left'; ctx.font = '500 9.5px ' + SANS; ctx.fillText('LEVEL ' + S.level, pad, top - 26);
        ctx.font = '500 24px ' + SERIF; ctx.fillText(S.score.toLocaleString('en-US'), pad, top);
        // Rounds: brass cartridges.
        for (var i = 0; i < S.ammo; i++) { var x = pad + i * 10; ctx.fillStyle = BRASS; ctx.fillRect(x, top + 10, 5, 16); ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x, top + 6, 5, 5); }
        // Birds still to take, and the clock, in the middle.
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '500 22px ' + SERIF;
        var mm = Math.floor(S.time / 60), ss = Math.floor(S.time % 60);
        ctx.fillStyle = S.time < 10 ? '#ffb4aa' : '#ffffff';
        ctx.fillText(mm + ':' + (ss < 10 ? '0' : '') + ss, W / 2, top - 10);
        ctx.fillStyle = '#ffffff';
        var n = S.toHit, gap = 14, x0 = W / 2 - (n - 1) * gap / 2;
        for (var k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(x0 + k * gap, top + 10, 4.5, 0, Math.PI * 2); if (k < S.hits) ctx.fill(); else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke(); } }
        ctx.restore();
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
            ctx.font = '500 11px ' + SANS; ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(20,40,70,.5)'; ctx.shadowBlur = 10;
            spaced(foot, W / 2, cy + ch + 32, 3); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
    }
    function moveSky() {
        var tx = (S.cam.x - S.worldW / 2) * 0.12, ty = -(S.cam.y - S.horizon) * 0.12;
        skyEl.style.transform = 'scaleX(-1) translate(' + clamp(tx, -W * 0.2, W * 0.2).toFixed(1) + 'px,' + clamp(ty, -H * 0.2, H * 0.2).toFixed(1) + 'px) scale(' + (1 + (S.zoom - 1) * 0.06).toFixed(3) + ')';
    }
    function draw() {
        ctx.clearRect(0, 0, W, H);
        moveSky();
        var k = S.kick ? (Math.random() - 0.5) * 6 * S.kick : 0;
        V.cx = S.cam.x + S.sway.x; V.cy = S.cam.y + S.sway.y - S.kick * 14 / S.zoom; V.z = S.zoom;
        ctx.save(); ctx.translate(k, k * 0.5);
        scene();
        ctx.restore();
        if (S.flash) { ctx.fillStyle = 'rgba(255,250,235,' + (S.flash * 0.25) + ')'; ctx.fillRect(0, 0, W, H); }
        if (S.mode === 'play' || S.mode === 'banner') { rifle(); hipSight(); scopeView(); hitMarker(); pointers(); hud(); }

        ctx.textAlign = 'center';
        // A dark panel behind the title words so they read over the lawn.
        if (S.mode === 'ready' || S.mode === 'banner') {
            var py = S.mode === 'ready' ? H * 0.2 - 58 : H * 0.3 - 58, ph = S.mode === 'ready' ? 240 : 110, pw = Math.min(W - 24, 420);
            ctx.globalAlpha = S.mode === 'banner' ? Math.min(1, S.banner * 2) : 1;
            ctx.fillStyle = 'rgba(17,17,17,.55)'; ctx.fillRect((W - pw) / 2, py, pw, ph);
            ctx.strokeStyle = 'rgba(168,131,74,.8)'; ctx.strokeRect((W - pw) / 2 + 5.5, py + 5.5, pw - 11, ph - 11);
            ctx.globalAlpha = 1;
        }
        if (S.mode === 'ready' || S.mode === 'banner') { ctx.shadowColor = 'rgba(10,20,40,.5)'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffffff'; }
        if (S.mode === 'ready') {
            var y0 = H * 0.2;
            ctx.font = '500 ' + Math.round(Math.min(46, W * 0.105)) + 'px ' + SERIF;
            ctx.fillText('Peacock Sniper', W / 2, y0);
            ctx.font = '500 12px ' + SANS; spaced('TAP TO START', W / 2, y0 + 32, 3);
            ctx.font = '400 12.5px ' + SANS;
            ['Left stick to aim, right stick to zoom the scope.',
             'HOLD to steady your breath, FIRE to shoot.',
             'Far shots drop: hold over with the range marks.',
             'Walking birds: lead them. A miss scares them off.'].forEach(function (l, i) { ctx.fillText(l, W / 2, y0 + 66 + i * 19); });
            if (S.best) { ctx.font = '500 11px ' + SANS; spaced('BEST  ' + S.best.toLocaleString('en-US'), W / 2, y0 + 160, 3); }
        }
        if (S.mode === 'banner') {
            ctx.globalAlpha = Math.min(1, S.banner * 2);
            ctx.font = '500 ' + Math.round(Math.min(50, W * 0.12)) + 'px ' + SERIF;
            ctx.fillText('Level ' + S.level, W / 2, H * 0.3);
            ctx.font = '500 11px ' + SANS; spaced(S.toHit + ' BIRDS  ·  ' + S.ammo + ' ROUNDS  ·  ' + Math.round(S.time) + ' S', W / 2, H * 0.3 + 30, 2.5);
            ctx.globalAlpha = 1;
        }
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        if (S.mode === 'over') {
            card(S.newBest ? 'A new best' : S.reason,
                 [['SCORE', S.score.toLocaleString('en-US')], ['LEVEL', String(S.level)], ['BEST', S.best.toLocaleString('en-US')]],
                 S.t > 0.6 ? 'TAP TO GO AGAIN' : '');
        }
        if (S.paused) {
            ctx.fillStyle = 'rgba(246,243,236,.85)'; ctx.fillRect(0, 0, W, H);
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
            if (k === 'Shift') { keys.Shift = true; return; }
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
        keys = {}; keyZoom = 0; holding = false;
        document.documentElement.style.overflow = '';
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('keyup', onKey);
        var mark = document.querySelector('[data-peacock-game]'); if (mark) try { mark.focus({ preventScroll: true }); } catch (e) {}
    }

    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-peacock-game]');
        if (t) { e.preventDefault(); e.stopPropagation(); open(); }
    }, true);
    document.addEventListener('keydown', function (e) {
        var t = e.target.closest && e.target.closest('[data-peacock-game]');
        if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); }
    });

    // Read-only peek for testing: each walking bird's offset from the sight (CSS px) and range.
    window.peacockGameBirds = function () {
        if (!S) return [];
        return S.birds.filter(function (b) { return b.state === 'walk'; }).map(function (b) {
            var bx = birdBox(b); return { dx: (bx.x - S.cam.x) * S.zoom, dy: (bx.y - S.cam.y) * S.zoom, m: rangeAt(b.d), drop: dropAt(rangeAt(b.d)) * S.zoom };
        });
    };
    window.openPeacockGame = open;
    window.closePeacockGame = close;
})();
