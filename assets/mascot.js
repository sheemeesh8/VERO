/* moravchick — the little monkey who lives on the site.
   He turns up now and then: walks in along the bottom of the screen, stops,
   waves / hops / looks around, and walks off; or peeks in from a side or up
   from the bottom edge. Tap him and he jumps and says something; hold him
   and he leaves for the rest of the visit.
   Built from four cut-out layers (assets/mascot/*.png): the body, two legs
   and the tail, so the legs really step and the tail sways. */
(function () {
    if (window.__veroMascot) return; window.__veroMascot = true;
    try { if (sessionStorage.getItem('vero_mascot_off') === '1') return; } catch (e) {}

    var BASE = (document.currentScript && document.currentScript.src || '').replace(/mascot\.js.*$/, '') || 'assets/';
    var IMG = BASE + 'mascot/';
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var css = '' +
    '.mk{position:fixed;left:0;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);width:100px;height:110px;z-index:1200;pointer-events:none;will-change:transform;}' +
    '.mk[hidden]{display:none}' +
    '.mk-fig{position:absolute;inset:0;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;transform-origin:50% 100%;}' +
    '.mk-fig{perspective:520px;touch-action:none;}' +
    '.mk-flip{position:absolute;inset:0;transform-origin:50% 100%;transform-style:preserve-3d;}' +
    '.mk-look{position:absolute;inset:0;transform-origin:50% 100%;transform-style:preserve-3d;transition:transform .35s cubic-bezier(.22,1,.36,1);}' +
    '.mk.tw .mk-look{animation:mkTw .22s ease-in-out;}' +
    '@keyframes mkTw{0%{transform:rotateY(0)}50%{transform:rotateY(38deg) scaleX(.92)}100%{transform:rotateY(0)}}' +
    '.mk.left.tw .mk-look{animation-direction:reverse}' +
    '.mk-shadow{transform:translateZ(-1px)}' +
    '.mk.left .mk-flip{transform:scaleX(-1)}' +
    '.mk-bob{position:absolute;inset:0;transform-origin:50% 100%;}' +
    '.mk-l{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat;}' +
    '.mk-fade{transition:opacity .5s ease}' +
    '.mk-v{position:absolute;inset:0;opacity:0;}' +
    '.mk[data-v=front] .v-front,.mk[data-v=front34] .v-front34,.mk[data-v=side] .v-side,.mk[data-v=back34] .v-back34,.mk[data-v=back] .v-back{opacity:1}' +
    '.mk-tail{transform-origin:37% 77.3%;}' +
    '.mk-legA,.mk-legB{transform-origin:50.9% 80.5%;}' +
    '.mk-body,.mk-v{transform-origin:50% 88%;}' +
    '.mk-shadow{position:absolute;left:22%;right:22%;bottom:-3px;height:8px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.22),rgba(0,0,0,0));}' +
    /* idle: breathing, tail sways slowly */
    '.mk .mk-v:not(.v-side):not(.v-front){animation:mkBreathe 2.6s ease-in-out infinite;}' +
    /* the front view is a puppet: head, torso, two arms, two legs and the tail, posed from JS */
    '.v-front .rg{position:absolute;inset:0;z-index:1;background-size:100% 100%;background-repeat:no-repeat;will-change:transform;}' +
    '.rg-armL{transform-origin:35.1% 51.9%}.rg-armR{transform-origin:67.6% 50%}.rg-legL{transform-origin:38.8% 82%}.rg-legR{transform-origin:62.8% 82%}' +
    '.rg-tail{transform-origin:34% 79.4%}.rg-head{transform-origin:51.4% 48.8%;z-index:2!important}.rg-body{position:absolute;inset:0;transform-origin:50% 90%;}' +
    '.mk .mk-tail{animation:mkTail 2.2s ease-in-out infinite;}' +
    '@keyframes mkBreathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,.988)}}' +
    '@keyframes mkTail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}' +
    /* walking: legs step in turn, the body bobs and rocks, the tail swings */
    '.mk.walk .mk-legA{animation:mkStepA .52s ease-in-out infinite;}' +
    '.mk.walk .mk-legB{animation:mkStepB .52s ease-in-out infinite;}' +
    '.mk.walk .mk-bob{animation:mkBob .26s ease-in-out infinite alternate;}' +
    '.mk.walk .mk-v{animation:mkRock .52s ease-in-out infinite;}' +
    '.mk.walk .mk-tail{animation:mkTailW .52s ease-in-out infinite;}' +
    '@keyframes mkStepA{0%,100%{transform:rotate(-20deg) translateY(-2%)}50%{transform:rotate(16deg) translateY(0)}}' +
    '@keyframes mkStepB{0%,100%{transform:rotate(16deg) translateY(0)}50%{transform:rotate(-20deg) translateY(-2%)}}' +
    '@keyframes mkBob{from{transform:translateY(0)}to{transform:translateY(-4px)}}' +
    '@keyframes mkRock{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}' +
    '@keyframes mkTailW{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(12deg)}}' +
    /* hop / wave / look around */
    '.mk.hop .mk-bob{animation:mkHop .62s cubic-bezier(.3,.6,.4,1) 2;}' +
    '@keyframes mkHop{0%{transform:translateY(0) scale(1,1)}15%{transform:translateY(0) scale(1.06,.92)}45%{transform:translateY(-34px) scale(.96,1.05)}75%{transform:translateY(0) scale(1.05,.94)}100%{transform:translateY(0) scale(1,1)}}' +
    '.mk.wave .mk-v:not(.v-front){animation:mkWave .5s ease-in-out 4;}' +
    /* walking away into the page, seen from behind */
    '.mk.away .mk-bob{animation:mkBob .26s ease-in-out infinite alternate;}' +
    '@keyframes mkWave{0%,100%{transform:rotate(0)}30%{transform:rotate(-7deg)}70%{transform:rotate(7deg)}}' +
    '.mk.jump .mk-bob{animation:mkJump .7s cubic-bezier(.25,.7,.35,1);}' +
    '@keyframes mkJump{0%{transform:translateY(0) scale(1,1)}12%{transform:translateY(0) scale(1.1,.86)}45%{transform:translateY(-58px) rotate(-8deg) scale(.95,1.06)}80%{transform:translateY(0) scale(1.08,.9)}100%{transform:translateY(0) scale(1,1)}}' +
    /* speech bubble */
    '.mk-say{position:absolute;bottom:100%;left:50%;margin-bottom:6px;transform:translateX(-50%) scale(.8);opacity:0;white-space:nowrap;' +
        'background:#fff;color:#16150f;border:1px solid #16150f;border-radius:12px;padding:7px 11px;font:500 11px/1.2 "Raleway","Inter",sans-serif;letter-spacing:.02em;' +
        'box-shadow:0 6px 18px rgba(0,0,0,.12);transition:opacity .25s ease,transform .3s cubic-bezier(.22,1,.36,1);pointer-events:none;}' +
    '.mk-say::after{content:"";position:absolute;left:50%;top:100%;width:8px;height:8px;background:#fff;border-right:1px solid #16150f;border-bottom:1px solid #16150f;transform:translate(-50%,-4px) rotate(45deg);}' +
    '.mk-say.on{opacity:1;transform:translateX(-50%) scale(1);}' +
    /* peeking from a side / from the bottom edge */
    '.mk.peek .mk-shadow{display:none}' +
    /* peeking from a side he is turned 90deg: keep his words upright */
    '.mk.pk-l .mk-say{margin-bottom:44px;transform:translateX(-50%) rotate(-90deg) scale(.8)}.mk.pk-l .mk-say.on{transform:translateX(-50%) rotate(-90deg) scale(1)}' +
    '.mk.pk-r .mk-say{margin-bottom:44px;transform:translateX(-50%) rotate(90deg) scale(.8)}.mk.pk-r .mk-say.on{transform:translateX(-50%) rotate(90deg) scale(1)}' +
    '';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var el = document.createElement('div');
    el.className = 'mk'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
        '<div class="mk-say"></div>' +
        '<div class="mk-fig"><div class="mk-flip"><div class="mk-look"><div class="mk-bob">' +
            '<div class="mk-shadow"></div>' +
            '<div class="mk-v v-side">' +
                '<div class="mk-l mk-tail" style="background-image:url(' + IMG + 'side-tail.webp)"></div>' +
                '<div class="mk-l mk-legB" style="background-image:url(' + IMG + 'side-legs-back.webp)"></div>' +
                '<div class="mk-l mk-legA" style="background-image:url(' + IMG + 'side-legs.webp)"></div>' +
                '<div class="mk-l mk-body" style="background-image:url(' + IMG + 'side-body.webp)"></div>' +
            '</div>' +
            '<div class="mk-v v-front"><div class="rg-body">' +
                ['tail', 'legL', 'legR', 'armL', 'armR', 'torso', 'head'].map(function (n) { return '<div class="rg rg-' + n + '" style="background-image:url(' + IMG + 'rig-' + n + '.webp)"></div>'; }).join('') +
            '</div></div>' +
            ['front34', 'back34', 'back'].map(function (v) { return '<div class="mk-v mk-l v-' + v + '" style="background-image:url(' + IMG + v + '.webp)"></div>'; }).join('') +
        '</div></div></div></div>';
    el.setAttribute('data-v', 'front');
    var fig = el.querySelector('.mk-fig'), say = el.querySelector('.mk-say');

    var W = 100, H = 110;
    var x = -W, y = 0, rot = 0, busy = false, raf = 0, sayT = 0, nextT = 0;
    function vw() { return document.documentElement.clientWidth || window.innerWidth; }
    function vh() { return window.innerHeight; }
    function place() { el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + rot + 'deg)'; }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function setFace(left) { el.classList.toggle('left', !!left); }
    function view(v) {
        if (el.getAttribute('data-v') !== v && !el.hidden) { el.classList.remove('tw'); void el.offsetWidth; el.classList.add('tw'); }
        el.setAttribute('data-v', v);
        if (v !== 'front' && lookEl) lookEl.style.transform = '';
    }
    /* Turn through the drawn angles: front <-> three-quarter <-> side (or back). */
    var turning = false, dragging = false;
    function turn(seq) {
        var p = Promise.resolve(); turning = true;
        seq.forEach(function (v, i) { p = p.then(function () { view(v); return i < seq.length - 1 ? wait(110) : null; }); });
        return p.then(function () { turning = false; });
    }
    /* All the angles of the character sheet, every 45deg round him. The drawings face
       right, so the left half of the circle is the same drawings mirrored. */
    var RING = [['front', 0], ['front34', 0], ['side', 0], ['back34', 0], ['back', 0], ['back34', 1], ['side', 1], ['front34', 1]];
    var ang = 0;
    function showAngle(a) {
        ang = ((a % 360) + 360) % 360;
        var i = Math.round(ang / 45) % 8, r = RING[i], rest = ang - i * 45; if (rest > 180) rest -= 360;
        setFace(r[1]); if (el.getAttribute('data-v') !== r[0]) el.setAttribute('data-v', r[0]);
        lookEl.style.transform = 'rotateY(' + (r[1] ? rest : -rest) * 0.5 + 'deg)';   // in between two drawings: a little real 3D turn
    }
    /* Spin from one angle to another (the short way unless told), easing through the drawings. */
    function spinTo(to, ms, longWay) {
        return new Promise(function (res) {
            var from = ang, d = to - from; if (!longWay) { d = ((d % 360) + 540) % 360 - 180; }
            var t0 = performance.now(); turning = true;
            (function step(now) {
                var k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
                showAngle(from + d * e);
                if (k < 1) requestAnimationFrame(step); else { turning = false; lookEl.style.transform = ''; res(); }
            })(t0);
        });
    }

    /* ---- The puppet: each pose gives the joint angles at time t (seconds).
       Arms: 0 = as drawn (raised out); a negative left / positive right angle lowers them. ---- */
    var R = {}; ['tail', 'legL', 'legR', 'armL', 'armR', 'head'].forEach(function (n) { R[n] = el.querySelector('.rg-' + n); });
    var rgBody = el.querySelector('.rg-body');
    var S = Math.sin, PI2 = Math.PI * 2;
    var POSES = {
        idle:   function (t) { return { armL: -42 + 4 * S(t * 1.6), armR: 42 - 4 * S(t * 1.6 + 1), legL: 0, legR: 0, tail: 6 * S(t * 2.4), head: 3 * S(t * 0.9), by: 0, br: 0 }; },
        open:   function (t) { return { armL: 2 * S(t * 2), armR: -2 * S(t * 2), legL: 0, legR: 0, tail: 6 * S(t * 2.4), head: 2 * S(t), by: 0, br: 0 }; },
        wave:   function (t) { return { armL: -45, armR: -50 + 22 * S(t * PI2 * 1.8), legL: 0, legR: 0, tail: 8 * S(t * 3), head: 6, by: 0, br: 2 }; },
        cheer:  function (t) { var b = Math.abs(S(t * PI2 * 1.4)); return { armL: 38 + 18 * b, armR: -38 - 18 * b, legL: -6 * b, legR: 6 * b, tail: 14 * S(t * 6), head: -3 + 3 * b, by: -10 * b, br: 0 }; },
        clap:   function (t) { var c = (S(t * PI2 * 2.2) + 1) / 2; return { armL: 50 + 22 * c, armR: -50 - 22 * c, legL: 0, legR: 0, tail: 10 * S(t * 4), head: 4 * S(t * 2), by: -2 * c, br: 0 }; },
        dance:  function (t) { var a = S(t * PI2 * 1.2); return { armL: -20 + 45 * a, armR: 20 + 45 * a, legL: a > 0 ? -18 * a : 0, legR: a < 0 ? -18 * a : 0, tail: 16 * a, head: 8 * a, by: -6 * Math.abs(a), br: 6 * a }; },
        march:  function (t) { var a = S(t * PI2 * 1.8); return { armL: -45 + 22 * a, armR: 45 + 22 * a, legL: a > 0 ? -16 * a : 0, legR: a < 0 ? 16 * a : 0, tail: 10 * a, head: 2 * a, by: -4 * Math.abs(a), br: 2 * a }; },
        shrug:  function (t) { var k = Math.min(1, (t % 2.2) / .35), u = (t % 2.2) < 1.4 ? k : Math.max(0, 1 - ((t % 2.2) - 1.4) / .4); return { armL: -60 + 32 * u, armR: 60 - 32 * u, legL: 0, legR: 0, tail: 4 * S(t * 2), head: 10 * u, by: -3 * u, br: 0 }; },
        point:  function (t) { return { armL: -50, armR: -22 + 4 * S(t * 3), legL: 0, legR: 0, tail: 6 * S(t * 2.4), head: 8, by: 0, br: 3 }; },
        kick:   function (t) { var k = Math.max(0, S(t * PI2 * 1.1)); var j = Math.max(0, -S(t * PI2 * 1.1)); return { armL: -20 - 20 * j, armR: 20 + 20 * k, legL: -28 * j, legR: 28 * k, tail: 12 * S(t * 3), head: 6 * (k - j), by: 0, br: 4 * (j - k) }; },
        jump:   function (t) { return { armL: 30, armR: -30, legL: 14, legR: -14, tail: -16, head: -4, by: 0, br: 0 }; }
    };
    var lookX = 0, lookY = 0, lookT = 0;
    function onLook(e) {
        var pt = e.touches ? e.touches[0] : e; if (!pt || el.hidden) return;
        var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.35;
        lookX = Math.max(-1, Math.min(1, (pt.clientX - cx) / 260)); lookY = Math.max(-1, Math.min(1, (pt.clientY - cy) / 400)); lookT = performance.now();
    }
    window.addEventListener('pointermove', onLook, { passive: true });
    window.addEventListener('touchstart', onLook, { passive: true });
    var lookEl = el.querySelector('.mk-look');
    var pose = 'idle', prev = null, blendT0 = 0, poseT0 = 0, rgRaf = 0;
    function setPose(n) { if (n === pose) return; prev = cur || null; pose = n; blendT0 = poseT0 = performance.now(); }
    var cur = null;
    function rgTick(now) {
        rgRaf = requestAnimationFrame(rgTick);
        if (el.hidden) return;
        var vNow = el.getAttribute('data-v');
        var standing = !turning && !dragging && !el.classList.contains('walk') && !el.classList.contains('peek') && !el.classList.contains('away') && (vNow === 'front' || vNow === 'front34');
        if (standing) {
            var at0 = Math.max(0, 1 - (now - lookT) / 3000), gx = lookX * at0;
            if (Math.abs(gx) > 0.6 && vNow === 'front') { setFace(gx < 0); view('front34'); }
            else if (Math.abs(gx) < 0.35 && vNow === 'front34') { view('front'); }
            if (vNow === 'front34') { lookEl.style.transform = 'rotateY(' + (-Math.abs(gx) * 10 + 10) * (el.classList.contains('left') ? -1 : 1) + 'deg)'; return; }
        }
        if (vNow !== 'front') return;
        var t = (now - poseT0) / 1000, p = (POSES[pose] || POSES.idle)(t), k = Math.min(1, (now - blendT0) / 260);
        if (prev && k < 1) { var e = k * k * (3 - 2 * k), q = {}; for (var j in p) q[j] = prev[j] + (p[j] - prev[j]) * e; p = q; }
        cur = p;
        R.armL.style.transform = 'rotate(' + p.armL + 'deg)'; R.armR.style.transform = 'rotate(' + p.armR + 'deg)';
        R.armL.style.zIndex = p.armL > 14 ? 3 : ''; R.armR.style.zIndex = p.armR < -14 ? 3 : '';   // raised arms come in front of the hair
        R.legL.style.transform = 'rotate(' + p.legL + 'deg)'; R.legR.style.transform = 'rotate(' + p.legR + 'deg)';
        R.tail.style.transform = 'rotate(' + p.tail + 'deg)'; R.head.style.transform = 'rotate(' + p.head + 'deg)';
        rgBody.style.transform = 'translateY(' + p.by + 'px) rotate(' + p.br + 'deg)';
        /* attention fades 3s after the last touch; then he looks back at you */
        var att = Math.max(0, 1 - (now - lookT) / 3000), lx = lookX * att * (el.classList.contains('left') ? -1 : 1), ly = lookY * att;
        R.head.style.transform = 'rotate(' + (p.head + lx * 9) + 'deg) translateY(' + (ly * 2) + 'px)';
        if (!el.classList.contains('tw')) lookEl.style.transform = 'rotateY(' + (lx * 22) + 'deg) rotateX(' + (-ly * 8) + 'deg)';
    }
    function posed(n, ms) { setPose(n); return wait(ms).then(function () { setPose('idle'); return wait(260); }); }

    var LINES = ['Hi there!', 'Found something you love?', 'Psst… new pieces just landed', 'I like your taste', 'Take a look around!', 'That one\u2019s nice', 'Winter is here!', 'Shopping buddy reporting in'];
    function speak(t, ms) {
        clearTimeout(sayT); say.textContent = t; say.classList.add('on');
        sayT = setTimeout(function () { say.classList.remove('on'); }, ms || 2200);
    }
    function play(cls, ms) {
        el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
        return wait(ms).then(function () { el.classList.remove(cls); });
    }

    /* Walk to tx at ~70px/s. */
    function walkTo(tx) {
        return new Promise(function (res) {
            setFace(tx < x); view('side'); el.classList.add('walk');
            var speed = 70, last = performance.now();
            cancelAnimationFrame(raf);
            (function step(now) {
                var dt = Math.min(0.05, (now - last) / 1000); last = now;
                var d = tx - x, s = speed * dt;
                if (Math.abs(d) <= s) { x = tx; place(); el.classList.remove('walk'); return res(); }
                x += d > 0 ? s : -s; place(); raf = requestAnimationFrame(step);
            })(last);
        });
    }
    /* Glide (for peeks): a short eased move of x/y/rot. */
    function glide(to, ms) {
        return new Promise(function (res) {
            var f = { x: x, y: y, rot: rot }, t0 = performance.now();
            cancelAnimationFrame(raf);
            (function step(now) {
                var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
                x = f.x + ((to.x != null ? to.x : f.x) - f.x) * e;
                y = f.y + ((to.y != null ? to.y : f.y) - f.y) * e;
                rot = f.rot + ((to.rot != null ? to.rot : f.rot) - f.rot) * e;
                place(); if (k < 1) raf = requestAnimationFrame(step); else res();
            })(t0);
        });
    }
    /* Turn round and walk off into the page: seen from behind, getting smaller. */
    function walkAway() {
        return turn(['front34', 'side', 'back34', 'back']).then(function () {
            el.classList.add('away');
            var fig2 = el.querySelector('.mk-flip'); fig2.style.transition = 'transform 1.8s ease-in, opacity 1.8s ease-in';
            fig2.style.transform = (el.classList.contains('left') ? 'scaleX(-1) ' : '') + 'translateY(-40px) scale(.35)'; fig2.style.opacity = '0';
            return wait(1850).then(function () { fig2.style.transition = ''; fig2.style.transform = ''; fig2.style.opacity = ''; el.classList.remove('away'); });
        });
    }
    function show() { el.hidden = false; el.classList.remove('peek'); el.style.bottom = ''; }
    el.addEventListener('animationend', function (e) { if (e.animationName === 'mkTw') el.classList.remove('tw'); });
    function hide() { el.style.clipPath = el.style.webkitClipPath = ''; el.style.top = ''; el.hidden = true; el.className = 'mk'; view('front'); setPose('idle'); say.classList.remove('on'); }

    /* ---- What he does when he turns up ---- */
    var acts = {
        stroll: function () {
            var fromLeft = Math.random() < 0.5, w = vw();
            x = fromLeft ? -W : w; y = 0; rot = 0; place(); show();
            var stop = rnd(w * 0.18, w * 0.82 - W);
            return walkTo(stop).then(function () { return turn(['front34', 'front']); }).then(function () {
                var a = pick(['hop', 'wave', 'wave', 'look', 'say', 'dance', 'cheer', 'clap', 'shrug', 'kick']);
                if (a === 'hop') { setPose('cheer'); return play('hop', 1300).then(function () { setPose('idle'); }); }
                if (a === 'wave') { speak(pick(LINES)); return posed('wave', 2200); }
                if (a === 'dance') { speak('\u266a\u266b'); return posed('dance', 3300); }
                if (a === 'cheer') { speak('Yay!'); return posed('cheer', 2200); }
                if (a === 'clap') return posed('clap', 2000);
                if (a === 'shrug') { speak('Can\u2019t decide?'); return posed('shrug', 2000); }
                if (a === 'kick') return posed('kick', 2600);
                if (a === 'look') return wait(600).then(function () { return turn(['front34']); }).then(function () { return wait(700); })
                    .then(function () { setFace(!el.classList.contains('left')); return wait(700); }).then(function () { return turn(['front']); }).then(function () { return wait(500); });
                speak(pick(LINES)); return posed('point', 2300);
            }).then(function () { return wait(rnd(400, 1400)); })
              .then(function () {
                  if (Math.random() < 0.3) return walkAway();
                  var out = Math.random() < 0.5 ? -W - 10 : w + 10;
                  setFace(out < x);
                  return turn(['front34', 'side']).then(function () { return walkTo(out); });
              });
        },
        peekSide: function () {
            var left = Math.random() < 0.5, w = vw();
            el.classList.add('peek', left ? 'pk-l' : 'pk-r'); show();
            el.style.bottom = 'auto';
            y = rnd(vh() * 0.25, vh() * 0.6);
            el.style.top = '0px';
            rot = left ? 90 : -90; x = left ? -W - 20 : w + 20; place();
            setFace(false); view('front');
            return glide({ x: left ? -W * 0.32 : w - W * 0.68 }, 650)
                .then(function () { speak(pick(['Peekaboo!', 'Hi!', 'Hello!']), 1800); return wait(2200); })
                .then(function () { return glide({ x: left ? -W - 20 : w + 20 }, 500); })
                .then(function () { el.style.top = ''; });
        },
        peekUp: function () {
            var w = vw();
            el.classList.add('peek'); show();
            el.style.bottom = (-H) + 'px';
            x = rnd(w * 0.12, w * 0.88 - W); y = 0; rot = 0; place(); setFace(Math.random() < 0.5); view('front34');
            return glide({ y: -H * 0.62 }, 700)
                .then(function () { return wait(500); })
                .then(function () { view('front'); return wait(800); })
                .then(function () { speak(pick(LINES), 2000); return wait(2200); })
                .then(function () { return glide({ y: 0 }, 500); });
        }
    };

    function run(name) {
        if (busy || document.hidden) return;
        busy = true;
        var fn = acts[name] || acts[pick(['stroll', 'peekSide', 'peekUp'])];
        return fn().catch(function () {}).then(function () { hide(); busy = false; });
    }
    function schedule(ms) { clearTimeout(nextT); nextT = setTimeout(life, ms != null ? ms : 1200); }

    /* ---- Companion: he stays with you for (nearly) the whole visit. He arrives,
       then keeps living at the foot of the screen — idles, wanders to a new spot,
       waves, dances, claps — and only now and then pops out for a few seconds. ---- */
    var alive = false, lastSay = 0;
    function saveX() { try { sessionStorage.setItem('vero_mascot_x', String(x / vw())); } catch (e) {} }
    function chat(t, ms) { if (Date.now() - lastSay < 9000) return; lastSay = Date.now(); speak(t, ms); }
    function arrive() {
        var w = vw(), keep = NaN; try { keep = parseFloat(sessionStorage.getItem('vero_mascot_x')); } catch (e) {}
        show(); rot = 0; y = 0;
        if (keep >= 0 && keep <= 1) {
            /* already met on an earlier page: he pops up where he was */
            x = Math.max(8, Math.min(w - W - 8, keep * w)); el.classList.add('peek'); el.style.bottom = (-H) + 'px'; place(); view('front'); setPose('cheer');
            return glide({ y: -H - 92 }, 700).then(function () { el.style.bottom = ''; el.classList.remove('peek'); y = 0; place(); setPose('idle'); });
        }
        var fromLeft = Math.random() < 0.5; x = fromLeft ? -W : w; place();
        return walkTo(rnd(w * 0.15, w * 0.85 - W)).then(function () { return turn(['front34', 'front']); })
            .then(function () { chat('Hi! I\u2019ll show you around', 2600); return posed('wave', 2400); });
    }
    function wander() {
        var w = vw(), tx = rnd(8, w - W - 8);
        if (Math.abs(tx - x) < 60) tx = x < w / 2 ? x + rnd(80, 150) : x - rnd(80, 150);
        tx = Math.max(8, Math.min(w - W - 8, tx));
        return turn(['front34']).then(function () { return walkTo(tx); }).then(function () { return turn(['front34', 'front']); }).then(saveX);
    }
    function doMove() {
        var a = pick(['wave', 'dance', 'cheer', 'clap', 'shrug', 'kick', 'point', 'hop', 'march', 'look', 'spin', 'spin']);
        if (a === 'spin') { chat('Ta-da!'); ang = 0; return spinTo(360, 1300, true).then(function () { view('front'); setFace(false); return posed('open', 900); }); }
        if (a === 'wave') { chat(pick(LINES)); return posed('wave', 2200); }
        if (a === 'dance') { chat('\u266a\u266b'); return posed('dance', 3300); }
        if (a === 'cheer') { chat('Yay!'); return posed('cheer', 2000); }
        if (a === 'clap') return posed('clap', 1800);
        if (a === 'shrug') { chat('Can\u2019t decide?'); return posed('shrug', 2000); }
        if (a === 'kick') return posed('kick', 2400);
        if (a === 'point') { chat(pick(LINES)); return posed('point', 2200); }
        if (a === 'march') return posed('march', 2600);
        if (a === 'hop') { setPose('cheer'); return play('hop', 1300).then(function () { setPose('idle'); }); }
        return turn(['front34']).then(function () { return wait(700); }).then(function () { setFace(!el.classList.contains('left')); return wait(700); })
            .then(function () { return turn(['front']); });
    }
    function popOut() {
        /* a short break: off he goes, and back in a few seconds from somewhere else */
        var w = vw(), out = x < w / 2 ? -W - 10 : w + 10;
        var leave = Math.random() < 0.5 ? walkAway() : (setFace(out < x), turn(['front34', 'side']).then(function () { return walkTo(out); }));
        return leave.then(function () { hide(); return wait(rnd(5000, 11000)); })
            .then(function () { busy = true; return (Math.random() < 0.5 ? acts.peekSide() : acts.peekUp()).catch(function () {}); })
            .then(function () { hide(); try { sessionStorage.removeItem('vero_mascot_x'); } catch (e) {} return arrive(); });
    }
    /* ---- Popping out from behind things on the page: he hides behind a picture,
       a card or a button, rises over its top edge (or round its side), looks
       around / waves / jumps right out, and ducks back down. The part of him
       that is "behind" the thing is clipped away, frame by frame, so it follows
       the page when it scrolls. ---- */
    function findCover() {
        var w = vw(), h = vh(), hdr = document.getElementById('siteHeader'), hb = hdr ? hdr.getBoundingClientRect().bottom : 60;
        var list = [].slice.call(document.querySelectorAll('img, picture, video, button, h1, h2, h3, article, [class*="card"], [class*="hero"], [class*="tile"], [class*="btn"], [class*="img"], [class*="image"], [class*="photo"], [class*="media"], [class*="pic"]'));
        var ok = list.filter(function (n) {
            if (el.contains(n) || n.closest('#siteHeader, #veroDrawer, .mk')) return false;
            var r = n.getBoundingClientRect();
            if (r.width < 90 || r.height < 46 || r.width > w * 1.02) return false;
            if (r.top < hb + H * 0.75 || r.top > h - 80 || r.left < -2 || r.right > w + 2) return false;
            var cs = getComputedStyle(n); if (cs.visibility === 'hidden' || +cs.opacity < 0.5) return false;
            return solid(n, cs);
        });
        /* bigger, solid things first: a whole card or picture hides him better than a small icon inside it */
        ok.sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return rb.width * rb.height - ra.width * ra.height; });
        ok = ok.filter(function (n, i) { return !ok.slice(0, i).some(function (m) { return m.contains(n); }); });
        return ok.length ? ok[Math.floor(Math.random() * Math.min(ok.length, 6))] : null;
    }
    /* Something he can really hide behind: a picture, or a box with a visible fill. */
    function solid(n, cs) {
        if (/^(IMG|VIDEO)$/.test(n.tagName)) return n.tagName === 'VIDEO' || (n.complete && n.naturalWidth > 0);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
        var m = (cs.backgroundColor || '').match(/rgba?\(([^)]+)\)/); if (!m) return false;
        var v = m[1].split(',').map(parseFloat); if (v.length > 3 && v[3] <= 0.6) return false;
        return (v[0] + v[1] + v[2]) / 3 < 246;                                 // white on the white page would not hide him
    }
    function popFrom(cover) {
        return new Promise(function (res) {
            var r0 = cover.getBoundingClientRect(), w = vw();
            var side = 'top';
            if (r0.height > H * 1.1) { if (r0.left > W * 0.6 && Math.random() < 0.35) side = 'left'; else if (w - r0.right > W * 0.6 && Math.random() < 0.35) side = 'right'; }
            var dx = rnd(0, Math.max(0, r0.width - W)), dy = rnd(0, Math.max(0, r0.height - H));
            show(); el.classList.add('peek'); el.style.top = '0px'; el.style.bottom = 'auto'; rot = 0; view('front'); setFace(Math.random() < 0.5);
            var big = Math.random() < 0.55, t0 = performance.now(), said = false;
            /* timeline (ms): rise, look round, maybe jump right out, duck down */
            var RISE = 520, HOLD = 1500, JUMP = big ? 900 : 0, SINK = 420, END = RISE + HOLD + JUMP + SINK;
            setPose('open');
            (function step(now) {
                var t = now - t0, r = cover.getBoundingClientRect(), lift;
                if (!document.body.contains(cover) || r.bottom < 0 || r.top > vh()) t = END;
                var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
                if (t < RISE) lift = ease(t / RISE) * 0.72;
                else if (t < RISE + HOLD) {
                    lift = 0.72 + 0.03 * Math.sin((t - RISE) / 160);
                    if (!said && t > RISE + 200) { said = true; setPose(pick(['wave', 'point', 'cheer'])); if (Math.random() < 0.5) chat(pick(['Peekaboo!', 'Boo!', 'Over here!', 'Found me!', 'Hi!'])); }
                } else if (t < RISE + HOLD + JUMP) {
                    var k = (t - RISE - HOLD) / JUMP; if (k < 0.08) setPose('jump'); else if (k > 0.55) setPose('cheer');
                    lift = 0.72 + Math.sin(k * Math.PI) * 1.25;                    // right out of hiding and back
                } else lift = 0.72 * (1 - ease(Math.min(1, (t - RISE - HOLD - JUMP) / SINK)));
                var edge, cl;
                if (side === 'top') {
                    x = r.left + dx; y = r.top - H * lift; edge = r.top - y;
                    cl = 'inset(-80px -120px ' + Math.max(0, H - edge) + 'px -120px)';
                } else if (side === 'left') {
                    y = r.top + dy; x = r.left - W * lift; edge = r.left - x;
                    cl = 'inset(-80px ' + Math.max(0, W - edge) + 'px -20px -120px)'; rot = 0;
                } else {
                    y = r.top + dy; x = r.right - W * (1 - lift); edge = r.right - x;
                    cl = 'inset(-80px -120px -20px ' + Math.max(0, edge) + 'px)';
                }
                el.style.clipPath = el.style.webkitClipPath = cl; place();
                if (t < END) raf = requestAnimationFrame(step);
                else { el.style.clipPath = el.style.webkitClipPath = ''; el.style.top = ''; setPose('idle'); res(); }
            })(t0);
        });
    }
    function popAround() {
        var c = findCover();
        if (!c) return wait(1500);
        return popFrom(c).then(function () { hide(); });
    }

    function life() {
        if (!alive) return;
        if (document.hidden) return schedule(1500);
        busy = true;
        var r = Math.random(), step, gap;
        if (el.hidden) {
            if (r < 0.8) { step = popAround(); gap = rnd(2500, 6000); }     // pops up from behind something on the page
            else { step = arrive(); gap = rnd(600, 1500); }                   // or comes for a little walk along the bottom
        } else {
            if (r < 0.45) step = doMove();
            else if (r < 0.7) step = wander();
            else step = (function () { var w = vw(), out = x < w / 2 ? -W - 10 : w + 10; setFace(out < x);
                return turn(['front34', 'side']).then(function () { return walkTo(out); }).then(function () { hide(); try { sessionStorage.removeItem('vero_mascot_x'); } catch (e) {} }); })();
            gap = rnd(600, 1500);
        }
        step.catch(function () {}).then(function () { busy = false; schedule(gap); });
    }

    /* Tap: jump and say something. Hold: leave for this visit. */
    var holdT = 0, held = false;
    var dragX0 = 0, dragA0 = 0, moved = 0;
    fig.addEventListener('pointerdown', function (e) {
        dragX0 = e.clientX; dragA0 = 0; moved = 0;
        try { fig.setPointerCapture(e.pointerId); } catch (er) {}
        held = false;
        holdT = setTimeout(function () {
            held = true; speak('See you later!', 1200);
            setTimeout(function () { try { sessionStorage.setItem('vero_mascot_off', '1'); } catch (e) {} alive = false; clearTimeout(nextT); cancelAnimationFrame(raf); hide(); el.remove(); }, 1100);
        }, 700);
    });
    fig.addEventListener('pointermove', function (e) {
        if (!e.buttons && e.pointerType === 'mouse') return;
        var dx = e.clientX - dragX0; if (!dragging && Math.abs(dx) < 8) return;
        if (!dragging) { dragging = true; clearTimeout(holdT); ang = 0; }
        moved = Math.abs(dx); showAngle(dragA0 - dx * 1.4);
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { fig.addEventListener(ev, function () {
        clearTimeout(holdT);
        if (dragging) {
            var spun = ang; dragging = 'release';
            chat(spun > 120 && spun < 240 ? 'Whoa, dizzy!' : 'Wheee!', 1600);
            spinTo(0, 500).then(function () { view('front'); setFace(false); dragging = false; });
        }
    }); });
    fig.addEventListener('pointerleave', function () { if (!dragging) clearTimeout(holdT); });
    fig.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (held || moved > 8) { moved = 0; return; }
        if (el.getAttribute('data-v') === 'front') { setPose('jump'); setTimeout(function () { setPose(pick(['cheer', 'wave', 'clap'])); }, 420); setTimeout(function () { setPose('idle'); }, 1900); }
        play('jump', 720); speak(pick(LINES));
    });

    function start() {
        document.body.appendChild(el);
        rgRaf = requestAnimationFrame(rgTick);
        if (still) return;                                   // reduced motion: he stays away
        alive = true; schedule(1200);
        window.addEventListener('resize', function () { if (!el.hidden && !busy) { x = Math.max(8, Math.min(vw() - W - 8, x)); place(); } });
    }
    /* For showing him off: put him mid-screen and do one move (veroMascot.demo('wave')). */
    function demo(move) {
        alive = false; clearTimeout(nextT); cancelAnimationFrame(raf); busy = true;
        x = (vw() - W) / 2; y = 0; rot = 0; place(); show(); view('front'); setFace(false);
        var m = {
            walk: function () { view('side'); el.classList.add('walk'); return wait(4000); },
            turn: function () { return turn(['side', 'front34', 'front', 'front34', 'side', 'back34', 'back', 'back34', 'side', 'front34', 'front']); },
            wave: function () { speak('Hi there!'); return posed('wave', 3000); },
            dance: function () { return posed('dance', 4000); },
            cheer: function () { speak('Yay!'); return posed('cheer', 3000); },
            clap: function () { return posed('clap', 3000); },
            shrug: function () { return posed('shrug', 2200); },
            march: function () { return posed('march', 3500); },
            kick: function () { return posed('kick', 3500); },
            point: function () { return posed('point', 2500); },
            open: function () { return posed('open', 2500); },
            pop: function () { return popAround(); },
            spin: function () { ang = 0; return spinTo(360, 1600, true).then(function () { view('front'); setFace(false); }); },
            hop: function () { return play('hop', 1300); },
            jump: function () { speak('Wheee!'); return play('jump', 720); },
            talk: function () { speak(pick(LINES), 3000); return wait(3000); },
            away: function () { return walkAway(); }
        }[move];
        return (m ? m() : Promise.resolve()).then(function () { busy = false; });
    }
    window.veroMascot = { run: run, demo: demo, stop: function () { alive = false; clearTimeout(nextT); } };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
