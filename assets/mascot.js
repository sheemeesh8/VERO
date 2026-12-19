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
    '.mk-flip{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .25s ease;}' +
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
    '.mk .mk-v:not(.v-side){animation:mkBreathe 2.6s ease-in-out infinite;}' +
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
    '.mk.wave .mk-v{animation:mkWave .5s ease-in-out 4;}' +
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
        '<div class="mk-fig"><div class="mk-flip"><div class="mk-bob">' +
            '<div class="mk-shadow"></div>' +
            '<div class="mk-v v-side">' +
                '<div class="mk-l mk-tail" style="background-image:url(' + IMG + 'side-tail.webp)"></div>' +
                '<div class="mk-l mk-legB" style="background-image:url(' + IMG + 'side-legs-back.webp)"></div>' +
                '<div class="mk-l mk-legA" style="background-image:url(' + IMG + 'side-legs.webp)"></div>' +
                '<div class="mk-l mk-body" style="background-image:url(' + IMG + 'side-body.webp)"></div>' +
            '</div>' +
            ['front', 'front34', 'back34', 'back'].map(function (v) { return '<div class="mk-v mk-l v-' + v + '" style="background-image:url(' + IMG + v + '.webp)"></div>'; }).join('') +
        '</div></div></div>';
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
    function view(v) { el.setAttribute('data-v', v); }
    /* Turn through the drawn angles: front <-> three-quarter <-> side (or back). */
    function turn(seq) {
        var p = Promise.resolve();
        seq.forEach(function (v, i) { p = p.then(function () { view(v); return i < seq.length - 1 ? wait(110) : null; }); });
        return p;
    }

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
    function hide() { el.hidden = true; el.className = 'mk'; view('front'); say.classList.remove('on'); }

    /* ---- What he does when he turns up ---- */
    var acts = {
        stroll: function () {
            var fromLeft = Math.random() < 0.5, w = vw();
            x = fromLeft ? -W : w; y = 0; rot = 0; place(); show();
            var stop = rnd(w * 0.18, w * 0.82 - W);
            return walkTo(stop).then(function () { return turn(['front34', 'front']); }).then(function () {
                var a = pick(['hop', 'wave', 'look', 'say']);
                if (a === 'hop') return play('hop', 1300);
                if (a === 'wave') { speak(pick(LINES)); return play('wave', 2000); }
                if (a === 'look') return wait(600).then(function () { return turn(['front34']); }).then(function () { return wait(700); })
                    .then(function () { setFace(!el.classList.contains('left')); return wait(700); }).then(function () { return turn(['front']); }).then(function () { return wait(500); });
                speak(pick(LINES)); return wait(2300);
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
        if (busy || document.hidden) return schedule();
        busy = true;
        var fn = acts[name] || acts[pick(['stroll', 'stroll', 'peekSide', 'peekUp'])];
        fn().catch(function () {}).then(function () { hide(); busy = false; schedule(); });
    }
    function schedule(ms) {
        clearTimeout(nextT);
        nextT = setTimeout(run, ms != null ? ms : rnd(22000, 45000));
    }

    /* Tap: jump and say something. Hold: leave for this visit. */
    var holdT = 0, held = false;
    fig.addEventListener('pointerdown', function () {
        held = false;
        holdT = setTimeout(function () {
            held = true; speak('See you later!', 1200);
            setTimeout(function () { try { sessionStorage.setItem('vero_mascot_off', '1'); } catch (e) {} clearTimeout(nextT); cancelAnimationFrame(raf); hide(); el.remove(); }, 1100);
        }, 700);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { fig.addEventListener(ev, function () { clearTimeout(holdT); }); });
    fig.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (held) return;
        play('jump', 720); speak(pick(LINES));
    });

    function start() {
        document.body.appendChild(el);
        if (still) return;                                   // reduced motion: he stays away
        schedule(location.search.indexOf('mascot=now') >= 0 ? 300 : rnd(5000, 9000));
    }
    window.veroMascot = { run: run };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
