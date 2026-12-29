/* ------------------------------------------------------------------
   moravchick — the app's intro: a matte, rounded 3D "m" hops in, a ball head
   drops onto its shoulders and bounces, a small red tie pops into place on its
   middle, the little figure gives a happy hop, and then the home page, which
   has been loading underneath, comes up.
   Once each time the app is opened (not on a refresh, nor when a link opens
   another page); a tap skips it. ?intro in the address shows it again.
   Stands in the app's frame (phone-frame.html) and, for the site opened
   without the frame, in feed.html. All its movement is transform / opacity,
   so it stays smooth while the page loads.

     veroIntro.after(fn)   run fn now, or once the intro is over
------------------------------------------------------------------ */
(function () {
    'use strict';
    var KEY = 'vero_intro', root = document.documentElement, shell = !!document.getElementById('pfStack');
    var over = true, waiting = [], t0 = 0;
    window.veroIntro = { after: function (fn) { if (over || Date.now() - t0 < 900) fn(); else waiting.push(fn); } };      // (barely begun: it starts anew)

    var again = /[?&]intro\b/.test(location.search), seen = false;
    try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}
    var page = decodeURIComponent((location.hash.match(/[#&]page=([^&]+)/) || [])[1] || '');
    if (!again && (seen || window.__veroReturn || (page && !/^(index|feed)(\.html)?(\?|$)/.test(page)))) return;
    if (!shell && window.self !== window.top) return;            // inside the frame the frame shows it

    // The figure, rendered once in three dimensions: each part's place (left, top, width, height) in an 832 x 816 frame.
    var ART = {
        m: [79, 286, 693, 482, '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'],
        head: [290, 59, 241, 241, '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'],
        blade: [375, 466, 79, 231, 'UklGRjAIAABXRUJQVlA4WAoAAAAQAAAATgAA5gAAQUxQSE8CAAABCcVt20aQ7Wf2Xzi9u0BE/yeAqgJJ+geNn+IvDvlSZk5GnrlF4FFW4g5otfbmbQRE4RGNh8KjAbLwWIAUyIyk33vzRPb+RUyAQ9lW4gYsuJAMkoLL6A9Y8x6DS+aGLjzpcdWYG+6aK3MEulX6g06bb40c0uqPai126l/6s2KblbZVoeRCCpIuN9qyUjeOhhfKFg0EIQSV7U4LTqYdDANPP2G5tqKO0HqbTvotjKGx4kiqr7oyf3Q0EqqLFlpyQhZozJlhEXSagDIwDTSzJZn/j8qgXNw/OJmh8MdAI668Qbk0FmjgOjQon4mlQ1hnF13VdTFVN1ktm6QiGjoryBPpa0MqLgQnM6CxMXVrYyjQYEGDDc2rdqavmE7RNTIZriVmoIEbqGHKpFPYadzc2x3OFGYamZ16nJESf19+3Nw79W+5XykJNAdyxoy+e9PsHQZxYyjQmBuzjSFqSrXvcHbmCFqgPejQ/jhc6/NUrgP1b7f5fxBqeQ86GoS+htrOOlBxLJm+4hUNmtrKDa1w1cCKO7NjlXfmC4wb84Pm2hecYOseb+CtSHEHxSbOGBJz4dXlVdroeUGA2WsDJYDjvNtjRgihkvugW8dPYkgsOINK7tOvWMXZmkQ8wAaqmjjY+d9APNoNqnJyR1CpSZFxE9hcaQY7ARXkXYV836ATEnoEzXrM65Yox5iphRRaqoQwMoF2p8QdMTlRCGFkZkdNE2kbDbM/Cx3wgs+FUGnG2j95tZiCvCDwjgf1DpvmCX5hltq75mFN23AqV4vFZCNS0QAAVlA4ILoFAAAQKACdASpPAOcAPikSh0KhoQpcXq4MAUJYgYoA/QD9AP4AiamX/uX4zdy6E7v35Jfkr1m3GPfL91erDNJ6le6n4P8qv879CucG/Tb/Xf133/+kTzAfqB6Qv+G/qvuZ9AD9RfVs9Xj0AP41/TPSi/3v+e+CP9t/3J+Bn+V/0r/xdYB1DtqAu0OcLWFAfPTPzKBRgtYty1njGxYGGDrnejyR7Lcn4qQKcxIBd6T0o1SSOs30qIOEJBMnyTf3Vs7NziDQ4qDD4XUUvdGBtDGHqI478V2IervSU1L6JbEgNckBtn1p5oEFssddoM1nGxFgSZr2aawKTFhWDP3QF91mOuWvfR0VCau1BQmUue6hzdGkBeZgGV5Duv5DOzhJctsQvFEZtz1u7QZnzZKNj4eZTANW4BFZmt70fbwKm4YcJsZQ6AFY/g4Lrxh8gAD+/TL/EcHHohsjGiiqc9d7kMW+op8LvzY8x9t6et5KmEOujIrQ8dgs2Uy3ZIaClpca71FV/8bi0XpIzDgcE8sGGp/FYpdIWJlFHFF/PhraMbtt+4B3YQGfBF7dlQz17udlgg3tWKng6q17SB8wREYIeFErYXBqGUsropRDa2i9Dx/sDReT3RfkbUSlXz57AAhJh6a9UYhvcK05HGx5JkOi6WNd6MSqK0eRTPJQ9y3mS4YIlmr0Ei/eoLHBKyA/vbX0i1ekWzsU/9iiAJhqJHz0mEwzOWhriAts0b1XfIRf5o+2jJIKugwQUiqiW3ipJhgU8+a2GzqKRHQNvfAo6Neond1j4qKjrMpc+w43faNRcfHlrmBFALRZQbxz8ptN7PDmX0XBeUGdw9Ppa8isv3jSITk6aWS9X/fI/uNP/XMPUS+3SEi90VV6tUfAgwtw+H7qX3dK0l0Qsi/zh9Z0NioNIQZKsbqWN5HG/6K2zw77alD8rvSmqAO94xxngaF4MWzhROmSqXN3DE1ah5uFIPNBcYBMJFb3UbqN5sG/U3l/WOWFtv4u0d1bdMZ2Ie6Iob390wpMLrp1TRMB9Ed1Mw0ZHJEcQg9nKXUGJWDgC1ivl16CoT/k8fjVUtUt3IEXCo3LPrPlWBvAhkmeK0RK0087jDUrgsW57z2qob8tzPd4PET8aCm7E21BeH6mt2Pp4I/BdiOEiFnxxww7Yf/38Wb57IBH6ciEDZ798ie5bBS2MzcyX1Yd9K6yisTxtfAQF3GeTBcEe4xGeo+Z11Or55dehRNUVx0Jy+5DHQXj4wXnovy//4axHWJfTmlmTfwhBqDGC4IKVt2qr9v2wcAlbYjdJsrLx6SCTrZ3bQUVIV+ki/qF1gjJ3WkAX38l0Wm9kXfhuMd18n+wYlaOrTive8EA5RFt1gofe+TCrnhKVrlOHs1nzkoZM31dI6E3oqNKr1I/gGSj/Fv51J5L/TloOylg4uiSh/BuQAToaTD7fteZSwsSucauZgFwgc5OT60q7PqL/rvDE/gFMhZ+ejT+oyXuQON/ZPUvU9iw6XVf+VfPl/QVdeClO+LlDaRlK0kiBQrbTvauHDqgyenZu/cimz4XIWuCG/cfOv4GU+OxoXP2ZhmFDCbaXTlb1Jz595SFahLZ1JoQBNVL+tDuq0xPSQ1lMXplQ/wwL92at/UrusT6TOnshqQ20smSFBJ+TWa72H7v8h99K2NFo/jT7GyUf95dKIHBIIM/gX6qQnGshzLPRH572c13d6f1ed1PNHH4q3huThs94l6eaSyrtOOFd8Cj9u7BF06q8W5TKxItnIQcgUJOE+o7mpGgsSBC+pOCCPDACQp/F1skbDuwjS3FYW7ojiEQp+mIh7VhyvFsby+xYlDHpekA7oJbT/86eRJEZp/11Zj4tkQDtGWKTSJ/69owNGkfvOztZo/ELdzhkbjn9l1JGEirMo9CzN/xmGxKVjwBoUBnFn+ilfrbZ57WHmP3TUJ+gO+7/JJRouPfMCAAAA=='],
        knot: [374, 414, 59, 48, 'UklGRsICAABXRUJQVlA4WAoAAAAQAAAAOgAALwAAQUxQSLQAAAABgBXbisToCcEIQhDSRhCCkDaCkCy9hpfM/EbEBGBpo+DDaqNgu/VH9WgzywdjGgB7sBrkQZtoPA8NIvtXqRFBeRLgCaDTNMBpFDAaAGDpQyfxwUlsMBIZwJGYdoqYOUWbGYXOQIFlJ+grJ/CVEtgKBNiMcrnTysWOlrMdlNOtqIbtViz2pFjbQ9bSA6+FQysVJ8hKeuSFEsdSyM7gZQI3s0jgqmQJx2Xxz4XgvljEtYwwwSFWUDgg6AEAALAPAJ0BKjsAMAA+JQ6EQiGGqwAGAJEtABeyIAfgB0u1Y+tfgx+zP9m+R2Wv7ufsdymNq/5zE6eYD9a90A62D0AP129NP9gPg3/bP9mfZp/9gN/zKHZHKuVByKODdr8WT3YOc/drFLJlAnWtr6xSZkpCj360K8UDjOy2KSBvM3xRmwev9tu4AP70J7Q28PJafgR+Kj22pWPoHmYKrjh37X5/mPv/iA+faj9lgSr94A8MpSmKkU9mj4ZlmXHvUvTLimEJdhKHambcLhO1Fv2SVRs3945YCrMpJ4Tho/iLc/DMKYx4gCbthQG+C2P7sfkWo03wcv7lJ3lulr+khONpZfTcjfmJrAHXX0A2pTzolA91H/kVd/H00yTSwR7De8L/qmLPGBfx+HwsE8CYxlFg3sbDzT5+zBM8iKT4baMMigmqXhf266yJKaxFkdnS7HlvlQ9cG1kYtW11pauwfh/3ky+qlJlrmm//fa2uUSp+8Z/Xkn4/7BhZRsbM5I85Zh0tZoU0Uvj5VvxDFTmDduKl9jtpQT/6X39xJrcPZm6mgfSHA220on8lE2RVwCiCUZwlX2978yTWLVOADMQQ87cKN/cy2MNToeaPYTJydXjCMuPUTWTfj49H88IbuDbc35/EXLrZBGUILQAA']
    };
    var CX = 425.5, CY = 413.5, WIDE = 693;                      // the figure's middle, and the m's width

    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:' + (shell ? 'absolute' : 'fixed') + ' !important;inset:0 !important;z-index:' + (shell ? 49 : 2147483000) + ' !important;display:block !important;margin:0 !important;visibility:visible !important;touch-action:none;';
    var box = shell ? document.querySelector('.screen') : root;
    box.appendChild(host);
    var W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
    var u = Math.min(W * .62, 340, H * .34) / WIDE;

    function px(v) { return Math.round(v * u * 100) / 100 + 'px'; }
    function part(n, cls) {
        var a = ART[n];
        return '<img class="' + cls + '" alt="" draggable="false" src="data:image/webp;base64,' + a[4] + '" style="left:' + px(a[0] - CX) + ';top:' + px(a[1] - CY) +
            ';width:' + px(a[2]) + ';height:' + px(a[3]) + '">';
    }
    // A layer that moves about a point of the figure (x, y in the frame's units).
    function group(cls, x, y, inner) { return '<div class="g ' + cls + '" style="transform-origin:' + px(x - CX) + ' ' + px(y - CY) + '">' + inner + '</div>'; }

    var FOOT = ART.m[1] + ART.m[3], NECK = ART.head[1] + ART.head[3];      // where the m stands, and where the head rests
    var sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = '<style>' +
        ':host{all:initial}' +
        '.v{position:absolute;inset:0;background:#fff;overflow:hidden;transition:opacity .5s ease;-webkit-user-select:none;user-select:none}.v.off{opacity:0}' +
        '.c{position:absolute;left:50%;top:48%;width:0;height:0}' +
        '.g,img{position:absolute;margin:0;padding:0;will-change:transform}.g{left:0;top:0;width:0;height:0}img{max-width:none}' +
        // the whole figure's happy hop at the end
        '.go .fig{animation:hop .62s cubic-bezier(.4,0,.3,1) 2.85s both}' +
        // the m drops in, lands, and gives under the head's weight
        '.go .m{animation:mdrop .85s cubic-bezier(.4,0,.2,1) .1s both}.m{opacity:0}' +
        '.go .bump{animation:bump .5s ease-out 1.27s both}' +
        '.go .head{animation:hdrop 1.05s linear .76s both}.head{opacity:0}' +
        '.go .knot{animation:pop .42s cubic-bezier(.3,1.5,.5,1) 1.82s both}.knot{opacity:0}' +
        '.go .blade{animation:roll .46s cubic-bezier(.3,1.3,.5,1) 2.02s both}.blade{opacity:0}' +
        '.go .sway{animation:sway 1.05s ease-out 2.22s both}' +
        '@keyframes mdrop{0%{opacity:0;transform:translateY(' + px(-150) + ') scale(.95,1.07)}18%{opacity:1}42%{transform:scale(.95,1.07);animation-timing-function:ease-out}' +
            '55%{transform:scale(1.11,.85)}72%{transform:translateY(' + px(-26) + ') scale(.97,1.04)}88%{transform:scale(1.03,.97)}100%{opacity:1;transform:none}}' +
        '@keyframes bump{0%{transform:none}22%{transform:scale(1.06,.91)}55%{transform:scale(.98,1.03)}80%{transform:scale(1.01,.99)}100%{transform:none}}' +
        // the head falls from above the screen, squashes on the shoulders and settles in two smaller bounces
        '@keyframes hdrop{0%{opacity:1;transform:translateY(' + (-H * .62) + 'px) scale(.9,1.12);animation-timing-function:cubic-bezier(.55,0,1,.6)}' +
            '49%{transform:translateY(' + px(8) + ') scale(.95,1.06);animation-timing-function:ease-out}56%{transform:translateY(' + px(34) + ') scale(1.16,.82);animation-timing-function:ease-out}' +
            '72%{transform:translateY(' + px(-70) + ') scale(.96,1.05);animation-timing-function:ease-in}84%{transform:translateY(' + px(10) + ') scale(1.07,.92);animation-timing-function:ease-out}' +
            '92%{transform:translateY(' + px(-18) + ') scale(.99,1.01);animation-timing-function:ease-in}100%{opacity:1;transform:none}}' +
        '@keyframes pop{0%{opacity:0;transform:scale(0)}40%{opacity:1}100%{opacity:1;transform:none}}' +
        '@keyframes roll{0%{opacity:1;transform:scaleY(0) scaleX(1.15)}100%{opacity:1;transform:none}}' +
        '@keyframes sway{0%{transform:rotate(0)}22%{transform:rotate(7deg)}46%{transform:rotate(-4.5deg)}68%{transform:rotate(2.2deg)}86%{transform:rotate(-.8deg)}100%{transform:rotate(0)}}' +
        '@keyframes hop{0%{transform:none}16%{transform:scale(1.06,.92)}46%{transform:translateY(' + px(-62) + ') scale(.96,1.05)}72%{transform:scale(1.05,.94)}86%{transform:scale(.99,1.01)}100%{transform:none}}' +
        '@media (prefers-reduced-motion:reduce){.go .g,.go img{animation:none !important}.m,.head,.knot,.blade{opacity:1}}' +
        '</style><div class="v"><div class="c">' +
        group('fig', CX, FOOT,
            group('bump', CX, FOOT,
                part('m', 'm') +
                group('sway', ART.blade[0] + ART.blade[2] / 2, ART.blade[1], part('blade', 'blade')) + part('knot', 'knot')) +
            part('head', 'head')) +
        '</div></div>';
    var veil = sh.querySelector('.v'), calm = false;
    try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    // Each part moves about its own point.
    function origin(n, x, y) { var a = ART[n], el = sh.querySelector('img.' + n); el.style.transformOrigin = px(x - a[0]) + ' ' + px(y - a[1]); }
    origin('m', CX, FOOT); origin('head', ART.head[0] + ART.head[2] / 2, NECK);
    origin('knot', ART.knot[0] + ART.knot[2] / 2, ART.knot[1] + ART.knot[3] / 2); origin('blade', ART.blade[0] + ART.blade[2] / 2, ART.blade[1]);

    // Start once the pictures are decoded (they are in this file, so at once).
    var started = false;
    function begin() { if (started) return; started = true; veil.classList.add('go'); }
    var pics = [].slice.call(sh.querySelectorAll('img'));
    if (window.Promise && pics[0].decode) Promise.all(pics.map(function (i) { return i.decode(); })).then(begin, begin);
    else begin();
    setTimeout(begin, 500);

    // Is the home page, underneath, there to be seen?
    function ready() {
        try {
            var f = shell && document.getElementById('siteFrame'), d = shell ? f && f.contentDocument : document;
            return !!d && /\.html/.test(d.URL) && !/index\.html/.test(d.URL.split('?')[0]) && d.readyState !== 'loading' && !d.documentElement.classList.contains('hm-coming');
        } catch (e) { return true; }
    }
    var END = calm ? 1500 : 3950, MOST = 7500, tick;             // ms: the intro's length; the longest it waits for a slow page
    over = false; t0 = Date.now();
    setTimeout(function () { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }, 900);
    function done() {
        if (over) return;
        over = true; clearInterval(tick); veil.classList.add('off'); host.style.pointerEvents = 'none';
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
        setTimeout(function () { host.remove(); waiting.splice(0).forEach(function (fn) { fn(); }); }, 520);
    }
    tick = setInterval(function () { var t = Date.now() - t0; if (t >= MOST || (t >= END && ready())) done(); }, 60);
    host.addEventListener('click', done);
})();
