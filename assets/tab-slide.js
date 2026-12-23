/* ------------------------------------------------------------------
   moravchick — moving between the pages of a personal area (the store
   area and the buyer's profile). The page slides sideways: the next tab
   comes in from the right, an earlier one from the left. The header and
   the tab bar hold still.

   On Luxury it is the piece page's rising hill (assets/scroll-gradient-reveal.js),
   laid sideways: the same soft gradient sweeps in from the side until the
   screen is dark, the page changes under it, and it sweeps on and clears.

     veroTabSlide(dir, change)   dir 1 / -1 (0: no movement); change()
                                 switches the page.
   Drawn with the browser's View Transitions; without them, or with
   animations reduced, the page simply changes (returns false).
------------------------------------------------------------------ */
(function () {
    'use strict';
    var root = document.documentElement, turn = 0;
    var css = document.createElement('style');
    css.textContent =
        'html.ts-go .page-header{view-transition-name:ts-header}html.ts-go :is(#saNav,.area-tabs){view-transition-name:ts-tabs}html.ts-go #veroPreviewBar{view-transition-name:ts-plan}' +
        'html.ts-go::view-transition-group(ts-header),html.ts-go::view-transition-group(ts-tabs),html.ts-go::view-transition-group(ts-plan){z-index:5;animation-duration:.3s}' +
        'html.ts-go::view-transition-old(root),html.ts-go::view-transition-new(root){mix-blend-mode:normal;opacity:1;animation:.46s cubic-bezier(.32,.72,.18,1) both}' +
        'html.ts-go.ts-fwd::view-transition-old(root){animation-name:tsOutL}html.ts-go.ts-fwd::view-transition-new(root){animation-name:tsInR}' +
        'html.ts-go.ts-back::view-transition-old(root){animation-name:tsOutR}html.ts-go.ts-back::view-transition-new(root){animation-name:tsInL}' +
        '@keyframes tsOutL{to{transform:translateX(-100%)}}@keyframes tsInR{from{transform:translateX(100%)}}' +
        '@keyframes tsOutR{to{transform:translateX(100%)}}@keyframes tsInL{from{transform:translateX(-100%)}}' +
        // A black page is a turned one (motion.js); the held layers are drawn without that turn, so it is given to them here.
        ['new', 'old'].map(function (w) { return ['ts-header', 'ts-tabs', 'ts-plan'].map(function (n) { return 'html.ts-go.' + (w === 'new' ? 'vero-night' : 'ts-was-night') + '::view-transition-' + w + '(' + n + ')'; }).join(','); }).join(',') + '{filter:invert(1) hue-rotate(180deg)}';
    document.head.appendChild(css);

    function calm() {
        try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
        try { return !!(JSON.parse(localStorage.getItem('vero_settings')) || {}).reduceMotion; } catch (e) { return false; }
    }
    /* ---- Luxury: the hill. Same colours, curve and grain as on the piece page,
            with the two axes swapped so that it travels sideways. ---- */
    var IN = 720, REST = 90, OUT = 820, RAMP = ['f1f1ef', 'f1f1ef', 'c9c6bd', '6f6b62', '26241f', '0f0f0e'], G = null, run = null;
    var FRAG = 'precision highp float;uniform vec2 uRes;uniform float uP,uDir,uOut;uniform vec3 uCol[6];' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
        'vec3 ramp(float t){vec3 c=uCol[0];for(int i=1;i<6;i++){c=mix(c,uCol[i],clamp(t*5.0-float(i-1),0.0,1.0));}return c;}' +
        'void main(){vec2 uv=gl_FragCoord.xy/uRes;float along=uDir>0.0?1.0-uv.x:uv.x;float g=clamp(uP/0.5,0.0,1.0);float grow=1.0-(1.0-g)*(1.0-g);' +
        'float rise=pow(uP*uP*(3.0-2.0*uP),1.35);float a=(uv.y-0.5)/0.3;float edge=rise*1.42+0.6*grow*exp(-a*a);' +
        'float t=clamp((edge-along)/0.4,0.0,1.0);t=t*t*(3.0-2.0*t);float k=uOut>0.5?1.0-t:t;' +
        'vec3 col=ramp(k)+(hash(gl_FragCoord.xy+fract(uP*97.0))-0.5)*(4.0/255.0);gl_FragColor=vec4(col,smoothstep(0.0,0.5,k));}';
    function gl() {
        if (G) return G.dead ? null : G;
        var cv = document.createElement('canvas'), c = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
        if (!c) { G = { dead: true }; return null; }
        var pr = c.createProgram();
        [[c.VERTEX_SHADER, 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}'], [c.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
            var o = c.createShader(s[0]); c.shaderSource(o, s[1]); c.compileShader(o); c.attachShader(pr, o); });
        c.linkProgram(pr);
        if (!c.getProgramParameter(pr, c.LINK_STATUS)) { G = { dead: true }; return null; }
        c.useProgram(pr); c.bindBuffer(c.ARRAY_BUFFER, c.createBuffer()); c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), c.STATIC_DRAW);
        var at = c.getAttribLocation(pr, 'aPos'); c.enableVertexAttribArray(at); c.vertexAttribPointer(at, 2, c.FLOAT, false, 0, 0);
        var col = []; RAMP.forEach(function (h) { for (var i = 0; i < 6; i += 2) col.push(parseInt(h.substr(i, 2), 16) / 255); });
        c.uniform3fv(c.getUniformLocation(pr, 'uCol'), new Float32Array(col));
        cv.setAttribute('aria-hidden', 'true'); cv.className = 'ts-hill';
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483000;pointer-events:none;display:none';
        document.body.appendChild(cv);
        G = { cv: cv, c: c, u: {} }; ['uRes', 'uP', 'uDir', 'uOut'].forEach(function (n) { G.u[n] = c.getUniformLocation(pr, n); });
        cv.addEventListener('webglcontextlost', function () { G.dead = true; cv.remove(); if (run) { var r = run; run = null; if (r.change) r.change(true); } });
        return G;
    }
    function paint(p, dir, out) {
        var cv = G.cv, c = G.c, d = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.max(1, Math.round(cv.clientWidth * d)), h = Math.max(1, Math.round(cv.clientHeight * d));
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        c.viewport(0, 0, w, h); c.uniform2f(G.u.uRes, w, h); c.uniform1f(G.u.uP, p); c.uniform1f(G.u.uDir, dir); c.uniform1f(G.u.uOut, out ? 1 : 0); c.drawArrays(c.TRIANGLES, 0, 3);
    }
    // A tap while it is on its way in: the page it opens on is the last one tapped. On its way out: at once.
    function take(change) {
        if (!run) return false;
        if (run.change) run.change = change; else change(true);
        return true;
    }
    function hill(dir, change) {
        if (!gl()) return false;
        var me = run = { change: change }, t0 = 0, t1 = 0;
        G.cv.style.display = 'block'; paint(0, dir, false);
        requestAnimationFrame(function step(now) {
            if (run !== me) return;
            if (!t0) t0 = now;
            if (me.change) {
                var p = Math.min(1, (now - t0) / IN); paint(p, dir, false);
                if (p >= 1) { var go = me.change; me.change = null; go(true); }
            } else {
                if (!t1) t1 = now + REST;                                // the new page is laid out under the dark
                var q = Math.max(0, Math.min(1, (now - t1) / OUT)); paint(q, dir, true);
                if (q >= 1) { G.cv.style.display = 'none'; run = null; return; }
            }
            requestAnimationFrame(step);
        });
        return true;
    }

    window.veroTabSlide = function (dir, change) {
        if (take(change)) return true;     // a tap while the hill is passing
        var lux = dir && !calm() && window.veroTier && veroTier() === 'luxury';
        if (lux && hill(dir, change)) return true;
        if (!dir || !document.startViewTransition || calm()) { change(false); return false; }
        var me = ++turn;
        root.classList.remove('ts-fwd', 'ts-back');
        root.classList.add('ts-go', dir > 0 ? 'ts-fwd' : 'ts-back'); root.classList.toggle('ts-was-night', root.classList.contains('vero-night'));
        var t = document.startViewTransition(function () { change(true); });
        t.ready.catch(function () {});                                   // skipped (a quick second tap): the page is in place anyway
        t.finished.catch(function () {}).then(function () { if (me === turn) root.classList.remove('ts-go', 'ts-fwd', 'ts-back', 'ts-was-night'); });
        return true;
    };
})();
