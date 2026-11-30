/* ==========================================================================
   Peacock Hunt — a first-person shooting game behind the home page's peacock
   (feed.html).

   Tap the big peacock on the hero and a full-screen view opens onto a sky of
   drifting clouds (assets/cloud-shader.js). Peacocks rise out of the hedge in
   pairs and zigzag across the sky; you aim with a tap (or the mouse, with a
   crosshair that follows it) and have three shots per pair. A hit bursts the
   bird into feathers and it tumbles out of the sky. Ten birds a round; hit at
   least six to go on to the next, where they fly faster. The best score is
   kept on this device. Esc or ✕ closes it.

   Self-contained: injects its own overlay and styles. Opened by a tap on any
   [data-peacock-game] element, or window.openPeacockGame().
   ========================================================================== */
(function () {
    'use strict';

    var SPRITE_SRC = 'assets/brand/peacock-mark-intro.png?v=1';
    var BEST_KEY = 'vero_peacock_hunt_best';
    var INK = '#111111', PAPER = '#f6f3ec', BRASS = '#a8834a', MUTED = '#8a857c', RED = '#c23b2e';
    var PER_ROUND = 10, PER_WAVE = 2, SHOTS = 3, TO_PASS = 6;

    var CSS = '' +
        '.pg-root{position:fixed;inset:0;z-index:2147483200;background:' + PAPER + ';display:none;touch-action:none;cursor:none;' +
        '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
        '.pg-root.open{display:block;animation:pgIn .35s ease both}' +
        '@keyframes pgIn{from{opacity:0}to{opacity:1}}' +
        '.pg-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
        '.pg-root .pg-sky{transform:scaleX(-1)}' +
        '.pg-root.no-gl{background:linear-gradient(180deg,#3876ba,#8cbfe8)}' +
        '.pg-x{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 14px);right:calc(env(safe-area-inset-right,0px) + 14px);' +
        'width:40px;height:40px;border:1px solid ' + INK + ';background:' + PAPER + ';color:' + INK + ';cursor:pointer;' +
        'display:flex;align-items:center;justify-content:center;padding:0}' +
        '.pg-root .pg-x:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5){border-radius:50% !important}' +
        '.pg-x svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.6}' +
        '.pg-x:focus-visible{outline:2px solid ' + BRASS + ';outline-offset:2px}';

    var root, canvas, ctx, sprite, spriteReady = false, sky = null;
    var W = 0, H = 0, DPR = 1, raf = 0, last = 0;
    var S;   // game state
    var aim = { x: -99, y: -99, show: false, mouse: false };

    function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
    function saveBest(n) { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) {} }
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function build() {
        if (root) return;
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        root = document.createElement('div');
        root.className = 'pg-root';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Peacock Hunt. Tap a peacock to shoot it.');
        root.innerHTML = '<canvas class="pg-sky" aria-hidden="true"></canvas><canvas class="pg-play"></canvas>' +
            '<button type="button" class="pg-x" aria-label="Close the game">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
        document.body.appendChild(root);
        canvas = root.querySelector('.pg-play');
        ctx = canvas.getContext('2d');
        try {
            sky = window.VeroCloudShader ? window.VeroCloudShader(root.querySelector('.pg-sky'),
                { speed: 1, count: 6, cloudColor: '#fbf8f2', skyTopColor: '#3876ba', skyBottomColor: '#8cbfe8' }) : null;
        } catch (e) { sky = null; }
        if (!sky) root.classList.add('no-gl');
        root.querySelector('.pg-x').addEventListener('click', function (e) { e.stopPropagation(); close(); });
        root.addEventListener('pointerdown', function (e) {
            if (e.target.closest('.pg-x')) return;
            e.preventDefault();
            var r = root.getBoundingClientRect();
            aim.x = e.clientX - r.left; aim.y = e.clientY - r.top; aim.show = true; aim.mouse = e.pointerType === 'mouse';
            input(aim.x, aim.y);
        });
        root.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            var r = root.getBoundingClientRect();
            aim.x = e.clientX - r.left; aim.y = e.clientY - r.top; aim.show = true; aim.mouse = true;
        });
        root.addEventListener('pointerleave', function () { if (aim.mouse) aim.show = false; });
        sprite = new Image();
        sprite.onload = function () { spriteReady = true; };
        sprite.src = SPRITE_SRC;
        window.addEventListener('resize', function () { if (root.classList.contains('open')) size(); });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.mode === 'play') S.paused = true; });
    }

    function size() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = root.clientWidth; H = root.clientHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        if (S) {
            S.ground = H - Math.max(110, H * 0.17);                 // the hedge line the birds rise from
            S.bh = Math.max(62, Math.min(104, H * 0.11));            // a peacock's drawn height
            S.bw = S.bh * 790 / 983;
        }
    }

    // ---- Game flow ------------------------------------------------------------
    function reset() {
        S = { mode: 'ready', t: 0, round: 1, score: 0, best: best(), birds: [], feathers: [], marks: [],
              released: 0, shots: SHOTS, banner: 0, shake: 0, flash: 0, paused: false, newBest: false, pop: null };
        size();
    }
    function startRound() {
        S.mode = 'banner'; S.t = 0; S.banner = 1.4;
        S.birds = []; S.released = 0; S.marks = [];
        for (var i = 0; i < PER_ROUND; i++) S.marks.push(0);     // 0 waiting, 1 hit, -1 got away
    }
    function releaseWave() {
        S.shots = SHOTS;
        var n = Math.min(PER_WAVE, PER_ROUND - S.released);
        for (var i = 0; i < n; i++) {
            var sp = (H * 0.30 + Math.min(W, 900) * 0.12) * (1 + (S.round - 1) * 0.16);
            var ang = rnd(-Math.PI * 0.82, -Math.PI * 0.18);       // upward, to the left or the right
            S.birds.push({
                i: S.released, x: rnd(W * 0.18, W * 0.82), y: S.ground + S.bh * 0.3,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, sp: sp,
                turn: rnd(0.9, 1.8), state: 'fly', life: 0, maxLife: Math.max(4.2, 7.2 - S.round * 0.45), rot: 0, flap: rnd(0, 6)
            });
            S.released++;
        }
    }

    function input(x, y) {
        if (!S) return;
        if (S.paused) { S.paused = false; last = performance.now(); return; }
        if (S.mode === 'ready') { startRound(); return; }
        if (S.mode === 'over') { if (S.t > 0.6) { reset(); startRound(); } return; }
        if (S.mode !== 'play' || S.shots <= 0) return;
        shoot(x, y);
    }
    function shoot(x, y) {
        S.shots--; S.shake = 1; S.flash = 1;
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
        // The nearest flying bird whose body (a forgiving ellipse) holds the shot.
        var hit = null, bestD = 1e9;
        S.birds.forEach(function (b) {
            if (b.state !== 'fly') return;
            var dx = (x - b.x) / (S.bw * 0.62), dy = (y - b.y) / (S.bh * 0.58), d = dx * dx + dy * dy;
            if (d <= 1 && d < bestD) { bestD = d; hit = b; }
        });
        if (!hit) return;
        var pts = 500 * S.round + Math.round(Math.max(0, hit.maxLife - hit.life) * 40);   // quicker hits score more
        hit.state = 'hit'; hit.life = 0; hit.vx *= 0.1; hit.vy = 0;
        S.marks[hit.i] = 1;
        S.score += pts;
        S.pop = { x: hit.x, y: hit.y - S.bh * 0.6, n: pts, t: 0 };
        for (var k = 0; k < 18; k++) {
            S.feathers.push({ x: hit.x + rnd(-10, 10), y: hit.y + rnd(-14, 14), vx: rnd(-180, 180), vy: rnd(-260, 40),
                              r: rnd(0, Math.PI * 2), vr: rnd(-6, 6), len: rnd(10, 22), life: 0, max: rnd(1.1, 1.9), eye: Math.random() < 0.35 });
        }
    }

    function step(dt) {
        S.t += dt;
        S.shake = Math.max(0, S.shake - dt * 7);
        S.flash = Math.max(0, S.flash - dt * 9);
        if (S.pop) { S.pop.t += dt; if (S.pop.t > 1) S.pop = null; }

        S.feathers.forEach(function (f) { f.life += dt; f.vy += 260 * dt; f.vx *= 0.985; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; });
        S.feathers = S.feathers.filter(function (f) { return f.life < f.max; });

        if (S.mode === 'banner') { S.banner -= dt; if (S.banner <= 0) { S.mode = 'play'; S.t = 0; releaseWave(); } return; }
        if (S.mode !== 'play') return;

        var top = 70, minX = S.bw * 0.5, maxX = W - S.bw * 0.5;
        S.birds.forEach(function (b) {
            b.life += dt; b.flap += dt * 12;
            if (b.state === 'fly') {
                // Zigzag: every so often the bird picks a new heading; it bounces off the sides
                // and the top of the sky, and never dips back into the hedge.
                b.turn -= dt;
                if (b.turn <= 0) {
                    // A new heading anywhere across the sky: up when low, down when high, either when between.
                    var band = (b.y - top) / Math.max(1, S.ground - top);            // 0 at the top, 1 at the hedge
                    var down = Math.random() < (1 - band) * 0.85;
                    var ang = down ? rnd(Math.PI * 0.12, Math.PI * 0.88) : rnd(-Math.PI * 0.88, -Math.PI * 0.12);
                    b.vx = Math.cos(ang) * b.sp; b.vy = Math.sin(ang) * b.sp * 0.8; b.turn = rnd(0.6, 1.4);
                }
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx); }
                if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx); }
                if (b.y < top + S.bh * 0.5) { b.y = top + S.bh * 0.5; b.vy = Math.abs(b.vy) * 0.6; }
                if (b.y > S.ground - S.bh * 0.55 && b.life > 0.8) { b.vy = -Math.abs(b.vy); }
                // Out of shots, or out of time: it flies off up the sky.
                if (b.life >= b.maxLife || S.shots <= 0) { b.state = 'away'; b.vx *= 0.4; b.vy = -b.sp * 1.4; S.marks[b.i] = -1; }
            } else if (b.state === 'away') {
                b.x += b.vx * dt; b.y += b.vy * dt;
            } else if (b.state === 'hit') {
                if (b.life > 0.35) { b.state = 'fall'; b.vy = 40; }
            } else if (b.state === 'fall') {
                b.vy += 1400 * dt; b.y += b.vy * dt; b.rot += dt * 7;
            }
        });
        S.birds = S.birds.filter(function (b) {
            if (b.state === 'away') return b.y > -S.bh * 2;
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
            S.mode = 'over'; S.t = 0;
            if (S.score > S.best) { S.best = S.score; saveBest(S.best); S.newBest = true; } else S.newBest = false;
        }
    }

    // ---- Drawing ----------------------------------------------------------------
    var SERIF = "'Bodoni Moda','Didot',Georgia,serif", SANS = "'Raleway','Helvetica Neue',Arial,sans-serif";

    // Letter-spaced small capitals (canvas letterSpacing is not everywhere yet).
    function spaced(text, x, y, sp) {
        var widths = text.split('').map(function (c) { return ctx.measureText(c).width; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + sp * (text.length - 1);
        var cx = x - total / 2, align = ctx.textAlign; ctx.textAlign = 'left';
        text.split('').forEach(function (c, i) { ctx.fillText(c, cx, y); cx += widths[i] + sp; });
        ctx.textAlign = align;
    }
    function bird(b) {
        var flip = b.vx > 0 ? -1 : 1;                  // the drawing faces left; turn it to its heading
        var flapS = b.state === 'fly' || b.state === 'away' ? 1 + Math.sin(b.flap) * 0.06 : 1;
        ctx.save(); ctx.translate(b.x, b.y);
        if (b.state === 'fall') ctx.rotate(b.rot);
        ctx.scale(flip, flapS);
        if (b.state === 'hit') ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(b.life * 40));
        if (spriteReady) ctx.drawImage(sprite, -S.bw / 2, -S.bh / 2, S.bw, S.bh);
        else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, S.bw * 0.4, S.bh * 0.4, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }
    // A loose feather, drawn like an engraving: a quill, a hatched vane, sometimes an eye.
    function feather(f) {
        var a = 1 - f.life / f.max;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(f.x, f.y); ctx.rotate(f.r);
        ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -f.len / 2); ctx.lineTo(0, f.len / 2); ctx.stroke();
        for (var k = -f.len / 2 + 3; k < f.len / 2; k += 2.4) {
            var w = Math.sin((k + f.len / 2) / f.len * Math.PI) * f.len * 0.22;
            ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(-w, k - 2); ctx.moveTo(0, k); ctx.lineTo(w, k - 2); ctx.stroke();
        }
        if (f.eye) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, -f.len * 0.28, 2.4, 3.2, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }
    // The hedge in the foreground: a row of ivory shrubs with an ink outline and engraved hatching.
    function hedge() {
        var g = S.ground, r = Math.max(34, W / 9);
        ctx.save();
        ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-10, H); ctx.lineTo(-10, g + 6);
        for (var x = -r * 0.4; x < W + r; x += r * 1.15) {
            var rr = r * (0.52 + 0.1 * Math.sin(x * 0.05 + 1.3));
            ctx.lineTo(x + r * 0.58 - rr, g + 6);
            ctx.arc(x + r * 0.58, g + 6, rr, Math.PI, 0);
        }
        ctx.lineTo(W + 10, g + 6); ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.clip();
        ctx.strokeStyle = 'rgba(17,17,17,.2)'; ctx.lineWidth = 1;
        for (var i = -H; i < W + H; i += 9) { ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + (H - g) * 1.1, g - 10 - r); ctx.stroke(); }
        ctx.restore();
    }
    function crosshair(x, y) {
        ctx.save();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.65; ring();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.globalAlpha = 1; ring();
        ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        function ring() {
            ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 26, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 26, y);
            ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 26);
            ctx.stroke();
        }
    }
    function hud() {
        var y = H - Math.max(22, (H - S.ground) * 0.3), pad = 22;
        // Shots left: three brass shells.
        for (var s = 0; s < SHOTS; s++) {
            var sx = pad + s * 16, on = S.mode === 'play' ? s < S.shots : true;
            ctx.fillStyle = on ? BRASS : 'rgba(17,17,17,.15)'; ctx.fillRect(sx, y - 18, 8, 13);
            ctx.fillStyle = on ? RED : 'rgba(17,17,17,.12)'; ctx.fillRect(sx, y - 5, 8, 6);
        }
        // The round's ten birds: filled when hit, struck through in red when they got away.
        var n = PER_ROUND, gap = Math.min(22, (W - 200) / n), x0 = W / 2 - (n - 1) * gap / 2;
        for (var i = 0; i < n; i++) {
            var m = S.marks[i] || 0, cx = x0 + i * gap, cy = y - 6;
            ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
            if (m === 1) { ctx.fillStyle = INK; ctx.fill(); }
            else { ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); }
            if (m === -1) { ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - 6, cy + 6); ctx.lineTo(cx + 6, cy - 6); ctx.stroke(); }
        }
        // Score and round.
        ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '500 20px ' + SERIF;
        ctx.fillText(S.score.toLocaleString('en-US'), W - pad, y);
        ctx.font = '500 9.5px ' + SANS; ctx.fillStyle = MUTED;
        ctx.fillText('ROUND ' + S.round, W - pad, y - 24);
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
    function draw() {
        ctx.clearRect(0, 0, W, H);
        if (sky) sky.set({ speed: S.mode === 'play' ? 1.6 : 1 });
        var sh = S.shake ? (Math.random() - 0.5) * 8 * S.shake : 0;   // the gun's kick
        ctx.save(); ctx.translate(sh, sh * 0.6);
        S.birds.forEach(bird);
        S.feathers.forEach(feather);
        hedge();
        if (S.pop) {
            ctx.textAlign = 'center'; ctx.font = '500 18px ' + SERIF; ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(20,40,70,.4)'; ctx.shadowBlur = 8;
            ctx.globalAlpha = Math.max(0, 1 - S.pop.t); ctx.fillText('+' + S.pop.n, S.pop.x, S.pop.y - S.pop.t * 30);
            ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
        hud();
        ctx.restore();

        if (S.flash) { ctx.fillStyle = 'rgba(255,255,255,' + (S.flash * 0.35) + ')'; ctx.fillRect(0, 0, W, H); }

        ctx.textAlign = 'center';
        if (S.mode === 'ready' || S.mode === 'banner') { ctx.shadowColor = 'rgba(20,40,70,.35)'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffffff'; }
        if (S.mode === 'ready') {
            ctx.font = '500 ' + Math.round(Math.min(48, W * 0.11)) + 'px ' + SERIF;
            ctx.fillText('Peacock Hunt', W / 2, H * 0.26);
            ctx.font = '500 12px ' + SANS;
            spaced('TAP TO START', W / 2, H * 0.26 + 32, 3);
            ctx.font = '400 12.5px ' + SANS;
            ctx.fillText('Tap a peacock to shoot. Three shots for every pair.', W / 2, H * 0.26 + 64);
            ctx.fillText('Hit ' + TO_PASS + ' of ' + PER_ROUND + ' to reach the next round.', W / 2, H * 0.26 + 83);
            if (S.best) { ctx.font = '500 11px ' + SANS; spaced('BEST  ' + S.best.toLocaleString('en-US'), W / 2, H * 0.26 + 114, 3); }
        }
        if (S.mode === 'banner') {
            ctx.globalAlpha = Math.min(1, S.banner * 2);
            ctx.font = '500 ' + Math.round(Math.min(52, W * 0.12)) + 'px ' + SERIF;
            ctx.fillText('Round ' + S.round, W / 2, H * 0.36);
            ctx.font = '500 11px ' + SANS; spaced('HIT ' + TO_PASS + ' OF ' + PER_ROUND, W / 2, H * 0.36 + 30, 3);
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
        if (aim.show && (aim.mouse || S.mode === 'play')) crosshair(aim.x, aim.y);
    }

    function loop(now) {
        raf = requestAnimationFrame(loop);
        var dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
        if (!S.paused) step(dt);
        draw();
    }

    function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if ((e.key === 'Enter' || e.key === ' ') && S && S.mode !== 'play') { e.preventDefault(); input(W / 2, H / 2); }
    }

    function open() {
        build();
        root.classList.add('open');
        reset();
        aim.show = false;
        document.documentElement.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        if (sky) sky.start();
        last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
        try { root.querySelector('.pg-x').focus({ preventScroll: true }); } catch (e) {}
    }
    function close() {
        if (!root) return;
        root.classList.remove('open');
        cancelAnimationFrame(raf);
        if (sky) sky.stop();
        document.documentElement.style.overflow = '';
        document.removeEventListener('keydown', onKey);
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

    // Read-only peek at the birds, for testing (positions in CSS px).
    window.peacockGameBirds = function () { return S ? S.birds.filter(function (b) { return b.state === 'fly'; }).map(function (b) { return { x: b.x, y: b.y }; }) : []; };
    window.openPeacockGame = open;
    window.closePeacockGame = close;
})();
