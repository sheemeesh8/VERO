/* ==========================================================================
   Peacock Flight — a one-tap game behind the home page's peacock (feed.html).

   Tap the big peacock on the hero and a full-screen canvas opens: the peacock
   flies to the right, a tap (or Space / click) makes it flap, and it threads
   the gaps between pairs of black clothes-rail poles. Each pair passed is a
   point; the best score is kept on this device. Esc or ✕ closes it.

   The sky behind it is the cloud shader (assets/cloud-shader.js), mirrored so
   the clouds drift left as the peacock flies right; without WebGL it is a plain
   blue gradient.

   Self-contained: injects its own overlay and styles. Opened by a tap on any
   [data-peacock-game] element, or window.openPeacockGame().
   ========================================================================== */
(function () {
    'use strict';

    var SPRITE_SRC = 'assets/brand/peacock-mark-intro.png?v=1';
    var BEST_KEY = 'vero_peacock_best';
    var INK = '#111111', PAPER = '#f6f3ec', BRASS = '#a8834a', MUTED = '#8a857c';

    var CSS = '' +
        '.pg-root{position:fixed;inset:0;z-index:2147483200;background:' + PAPER + ';display:none;touch-action:none;' +
        '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
        '.pg-root.open{display:block;animation:pgIn .35s ease both}' +
        '@keyframes pgIn{from{opacity:0}to{opacity:1}}' +
        '.pg-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
        '.pg-root .pg-sky{transform:scaleX(-1)}' +
        '.pg-root.no-gl{background:linear-gradient(180deg,#3876ba,#8cbfe8)}' +
        '.pg-x{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 14px);right:calc(env(safe-area-inset-right,0px) + 14px);' +
        'width:40px;height:40px;border-radius:50% !important;border:1px solid ' + INK + ';background:' + PAPER + ';color:' + INK + ';' +
        'display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}' +
        '.pg-root .pg-x:not(#pg0):not(#pg1):not(#pg2):not(#pg3):not(#pg4):not(#pg5){border-radius:50% !important}' +
        '.pg-x svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.6}' +
        '.pg-x:focus-visible{outline:2px solid ' + BRASS + ';outline-offset:2px}';

    var root, canvas, ctx, sprite, spriteReady = false, sky = null;
    var W = 0, H = 0, DPR = 1, raf = 0, last = 0;
    var S;   // game state

    function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
    function saveBest(n) { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) {} }

    function build() {
        if (root) return;
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        root = document.createElement('div');
        root.className = 'pg-root';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Peacock Flight. Tap to flap.');
        root.innerHTML = '<canvas class="pg-sky" aria-hidden="true"></canvas><canvas class="pg-play"></canvas><button type="button" class="pg-x" aria-label="Close the game">' +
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
        root.addEventListener('pointerdown', function (e) { if (e.target.closest('.pg-x')) return; e.preventDefault(); input(); });
        sprite = new Image();
        sprite.onload = function () { spriteReady = true; };
        sprite.src = SPRITE_SRC;
        window.addEventListener('resize', function () { if (root.classList.contains('open')) { size(); } });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.mode === 'play') S.paused = true; });
    }

    function size() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = root.clientWidth; H = root.clientHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        if (S) {
            S.ground = H - Math.max(56, H * 0.09);
            S.bh = Math.max(46, Math.min(84, H * 0.085));        // the peacock's drawn height
            S.bw = S.bh * 790 / 983;
            S.bx = Math.min(W * 0.28, 160);
        }
    }

    function reset() {
        S = { mode: 'ready', score: 0, best: best(), y: 0, v: 0, t: 0, poles: [], dist: 0, paused: false, flash: 0 };
        size();
        S.y = H * 0.44;
    }

    // Physics in px/s, scaled by the screen's height so it feels the same on every phone.
    function g() { return H * 2.35; }
    function flapV() { return -H * 0.66; }
    function speed() { return Math.max(150, Math.min(W, 900) * 0.36) * (1 + Math.min(S.score, 30) * 0.012); }
    function gap() { return Math.max(150, H * 0.27) - Math.min(S.score, 20) * 1.2; }
    function poleW() { return Math.max(44, Math.min(72, W * 0.13)); }
    function spacing() { return Math.max(210, Math.min(W * 0.62, 360)); }

    function input() {
        if (!S) return;
        if (S.paused) { S.paused = false; last = performance.now(); return; }
        if (S.mode === 'ready') { S.mode = 'play'; S.v = flapV(); return; }
        if (S.mode === 'play') { S.v = flapV(); return; }
        if (S.mode === 'over' && S.t > 0.55) { reset(); }
    }

    function addPole(x) {
        var gp = gap(), top = S.ground * 0.14, bottom = S.ground * 0.86 - gp;
        var gy = top + Math.random() * Math.max(10, bottom - top);
        S.poles.push({ x: x, gy: gy, gh: gp, passed: false });
    }

    function step(dt) {
        S.t += dt;
        if (S.mode === 'ready') { S.y = H * 0.44 + Math.sin(S.t * 3) * 8; return; }
        if (S.mode === 'over') {
            if (S.y + S.bh * 0.4 < S.ground) { S.v += g() * dt; S.y = Math.min(S.y + S.v * dt, S.ground - S.bh * 0.4); }
            S.flash = Math.max(0, S.flash - dt * 3);
            return;
        }
        S.v += g() * dt;
        S.y += S.v * dt;
        var sp = speed() * dt;
        S.dist += sp;
        S.poles.forEach(function (p) { p.x -= sp; });
        S.poles = S.poles.filter(function (p) { return p.x > -poleW() - 20; });
        var lastX = S.poles.length ? S.poles[S.poles.length - 1].x : W + 40;
        if (!S.poles.length || lastX < W - spacing()) addPole(S.poles.length ? lastX + spacing() : Math.max(S.bx + 220, W * 0.78));   // the first pair arrives within a second or so

        // Hits: an ellipse a little inside the drawing, against the poles, the ground and the sky.
        var rx = S.bw * 0.36, ry = S.bh * 0.34, cx = S.bx, cy = S.y, pw = poleW();
        var dead = cy + ry >= S.ground || cy - ry <= -S.bh;
        S.poles.forEach(function (p) {
            if (!p.passed && p.x + pw < cx - rx) { p.passed = true; S.score++; }
            if (cx + rx > p.x && cx - rx < p.x + pw) {
                if (cy - ry < p.gy || cy + ry > p.gy + p.gh) dead = true;
            }
        });
        if (dead) {
            S.mode = 'over'; S.t = 0; S.flash = 1;
            if (S.score > S.best) { S.best = S.score; saveBest(S.best); S.newBest = true; } else S.newBest = false;
            if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) {} }
        }
    }

    // ---- Drawing ----------------------------------------------------------------
    function hatch(x, y, w, h, gapPx) {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = 'rgba(17,17,17,.16)'; ctx.lineWidth = 1;
        for (var i = -h; i < w; i += gapPx) { ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h, y); ctx.stroke(); }
        ctx.restore();
    }
    function pole(x, y, w, h, capAtBottom) {
        if (h <= 0) return;
        ctx.fillStyle = INK; ctx.fillRect(x + w * 0.18, y, w * 0.64, h);
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + w * 0.26, y, 2, h);    // a thin highlight down the pole
        var capY = capAtBottom ? y + h - 12 : y;
        ctx.fillStyle = INK; ctx.fillRect(x, capY, w, 12);
        ctx.fillStyle = BRASS; ctx.fillRect(x, capAtBottom ? capY + 10 : capY, w, 2);
    }
    function draw() {
        ctx.clearRect(0, 0, W, H);   // the clouds show through (the sky canvas underneath)
        if (sky) sky.set({ speed: S.mode === 'play' ? 2.6 : 1 });

        var pw = poleW();
        S.poles.forEach(function (p) { pole(p.x, 0, pw, p.gy, true); pole(p.x, p.gy + p.gh, pw, S.ground - p.gy - p.gh, false); });

        // Ground: a hairline over engraved hatching.
        ctx.fillStyle = PAPER; ctx.fillRect(0, S.ground, W, H - S.ground);
        hatch(-((S.dist) % 12), S.ground + 1, W + 24, H - S.ground, 12);
        ctx.fillStyle = INK; ctx.fillRect(0, S.ground, W, 1.5);

        // The peacock, turned to face its flight, tilted with its speed.
        var tilt = S.mode === 'ready' ? 0 : Math.max(-0.45, Math.min(1.1, S.v / (H * 1.1)));
        ctx.save(); ctx.translate(S.bx, S.y); ctx.rotate(tilt); ctx.scale(-1, 1);
        if (spriteReady) ctx.drawImage(sprite, -S.bw / 2, -S.bh / 2, S.bw, S.bh);
        else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, S.bw * 0.4, S.bh * 0.4, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();

        // Words.
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(20,40,70,.35)'; ctx.shadowBlur = 12;
        var serif = "'Bodoni Moda','Didot',Georgia,serif", sans = "'Raleway','Helvetica Neue',Arial,sans-serif";
        var top = Math.max(70, H * 0.1);
        if (S.mode === 'play' || S.mode === 'over') {
            ctx.font = '500 ' + Math.round(Math.min(72, H * 0.08)) + 'px ' + serif;
            ctx.fillText(String(S.score), W / 2, top + 20);
        }
        if (S.mode === 'ready') {
            ctx.font = '500 ' + Math.round(Math.min(46, W * 0.1)) + 'px ' + serif;
            ctx.fillText('Peacock Flight', W / 2, H * 0.24);
            ctx.font = '500 12px ' + sans; ctx.fillStyle = 'rgba(255,255,255,.9)';
            spaced('TAP TO FLY', W / 2, H * 0.24 + 30, 3);
            if (S.best) spaced('BEST  ' + S.best, W / 2, H * 0.24 + 52, 3);
        }
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
        if (S.mode === 'over') {
            if (S.flash) { ctx.fillStyle = 'rgba(255,255,255,' + (S.flash * 0.6) + ')'; ctx.fillRect(0, 0, W, H); }
            var cw = Math.min(300, W - 48), ch = 170, cx = (W - cw) / 2, cy = H * 0.36;
            ctx.fillStyle = PAPER; ctx.fillRect(cx, cy, cw, ch);
            ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
            ctx.strokeStyle = BRASS; ctx.strokeRect(cx + 5.5, cy + 5.5, cw - 11, ch - 11);
            ctx.fillStyle = INK; ctx.font = '500 28px ' + serif; ctx.fillText(S.newBest ? 'A new best' : 'Grounded', W / 2, cy + 48);
            ctx.font = '400 11px ' + sans; ctx.fillStyle = MUTED;
            spaced('SCORE', W / 2 - cw * 0.22, cy + 82, 2.5); spaced('BEST', W / 2 + cw * 0.22, cy + 82, 2.5);
            ctx.fillStyle = INK; ctx.font = '500 34px ' + serif;
            ctx.fillText(String(S.score), W / 2 - cw * 0.22, cy + 120); ctx.fillText(String(S.best), W / 2 + cw * 0.22, cy + 120);
            if (S.t > 0.55) { ctx.font = '500 11px ' + sans; ctx.fillStyle = '#ffffff'; spaced('TAP TO FLY AGAIN', W / 2, cy + ch + 30, 3); }
        }
        if (S.paused) {
            ctx.fillStyle = 'rgba(246,243,236,.8)'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = INK; ctx.font = '500 30px ' + serif; ctx.fillText('Paused', W / 2, H * 0.45);
            ctx.font = '400 11px ' + sans; ctx.fillStyle = MUTED; spaced('TAP TO GO ON', W / 2, H * 0.45 + 28, 3);
        }
    }
    // Letter-spaced small capitals (canvas letterSpacing is not everywhere yet).
    function spaced(text, x, y, sp) {
        var widths = text.split('').map(function (c) { return ctx.measureText(c).width; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + sp * (text.length - 1);
        var cx = x - total / 2, align = ctx.textAlign; ctx.textAlign = 'left';
        text.split('').forEach(function (c, i) { ctx.fillText(c, cx, y); cx += widths[i] + sp; });
        ctx.textAlign = align;
    }

    function loop(now) {
        raf = requestAnimationFrame(loop);
        var dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
        if (!S.paused) step(dt);
        draw();
    }

    function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') {
            if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('pg-x') && e.key !== ' ') return;
            e.preventDefault(); input();
        }
    }

    function open() {
        build();
        root.classList.add('open');
        reset();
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

    window.openPeacockGame = open;
    window.closePeacockGame = close;
})();
