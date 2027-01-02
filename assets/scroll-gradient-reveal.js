/* moravchick — scroll-driven "rising hill" gradient (a vanilla port of Scroll Gradient Reveal).
   VeroScrollReveal(track, stage, opts): `track` is the tall wrapper, `stage` the sticky full-screen
   panel inside it. A WebGL canvas behind the panel's content starts as `beforeColor`; as the page
   scrolls a soft hill of the gradient colours rises from the bottom and fills the screen with
   `afterColor`. The content (stage children, except the canvas) fades in at the end.
   Without WebGL it falls back to a plain colour fade. */
(function () {
    'use strict';
    var MAX = 8;
    var clamp01 = function (v) { return Math.min(1, Math.max(0, v)); };
    var smooth = function (a, b, v) { var t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    var revealOf = function (raw) { return clamp01(raw / 0.85); };
    var cctx = null;
    function toRGB(input) {
        var str = String(input || '#000').trim();
        if (!cctx) cctx = document.createElement('canvas').getContext('2d');
        if (cctx) { cctx.fillStyle = '#000'; cctx.fillStyle = str; str = String(cctx.fillStyle); }
        if (str.charAt(0) === '#') { var n = parseInt(str.slice(1, 7), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
        var m = str.match(/[\d.]+/g);
        return m && m.length >= 3 ? [+m[0] / 255, +m[1] / 255, +m[2] / 255] : [0, 0, 0];
    }
    var VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
    var FRAG = 'precision highp float;uniform vec2 uRes;uniform float uP;uniform vec3 uCol[' + MAX + '];uniform float uCount;uniform float uAlpha;uniform float uAmp;uniform float uWidth;uniform float uCenter;uniform float uBand;uniform float uGrain;uniform float uOff;uniform float uMask;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
        'vec3 ramp(float t){float seg=t*(uCount-1.0);vec3 c=uCol[0];for(int i=1;i<' + MAX + ';i++){if(float(i)<uCount){float k=clamp(seg-float(i-1),0.0,1.0);c=mix(c,uCol[i],k);}}return c;}' +
        'void main(){vec2 uv=gl_FragCoord.xy/uRes;uv.y=(uv.y-uOff)/max(1.0-uOff,0.001);float p=clamp(uP,0.0,1.0);float g=clamp(p/0.5,0.0,1.0);float grow=1.0-(1.0-g)*(1.0-g);' +
        'float rise=p*p*(3.0-2.0*p);rise=pow(rise,1.35);float aspect=uRes.x/uRes.y;float w=uWidth*clamp(1.6/aspect,1.0,1.9);' +
        'float a=(uv.x-uCenter)/max(w,0.01);float bell=exp(-a*a);float edge=rise*(1.0+uBand+0.02)+uAmp*grow*bell;' +
        'float t=clamp((edge-uv.y)/max(uBand,0.001),0.0,1.0);t=t*t*(3.0-2.0*t);vec3 col=ramp(t);' +
        'col+=(hash(gl_FragCoord.xy+fract(uP*97.0))-0.5)*(uGrain/255.0);gl_FragColor=vec4(col,uAlpha>0.5?(uMask>0.5?1.0-smoothstep(0.5,1.0,t):smoothstep(0.0,0.5,t)):1.0);}';

    function sh(gl, type, src) { var s = gl.createShader(type); if (!s) return null; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; } return s; }
    function initGL(canvas, ov) {
        var gl = canvas.getContext('webgl', { antialias: false, alpha: !!ov, premultipliedAlpha: false });
        if (!gl) return null;
        var vs = sh(gl, gl.VERTEX_SHADER, VERT), fs = sh(gl, gl.FRAGMENT_SHADER, FRAG), prog = vs && fs ? gl.createProgram() : null;
        if (!prog) return null;
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        var u = {}; ['uRes', 'uP', 'uCol', 'uCount', 'uAmp', 'uWidth', 'uCenter', 'uBand', 'uGrain', 'uAlpha', 'uOff', 'uMask'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
        return { gl: gl, u: u };
    }

    window.VeroScrollReveal = function (track, stage, o) {
        o = o || {};
        var before = o.beforeColor || '#ffffff', after = o.afterColor || '#0f0f0e';
        var list = [before].concat((o.gradient || []).slice(0, MAX - 2), [after]);
        var amp = o.waveHeight == null ? 0.6 : o.waveHeight, wid = o.waveWidth == null ? 0.25 : o.waveWidth, pos = o.wavePosition == null ? 0.5 : o.wavePosition;
        var soft = o.softness == null ? 0.38 : o.softness, grain = o.grain == null ? 4 : o.grain, smoothness = o.smoothness == null ? 0.12 : o.smoothness;
        var canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true'); if (o.overlay) canvas.className = 'sgr-ov';
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:' + (o.overlay ? (o.zIndex || 20) : 0) + ';pointer-events:none';
        if (o.overlay) stage.appendChild(canvas); else stage.insertBefore(canvas, stage.firstChild);
        var content = o.overlay ? [] : [].filter.call(stage.children, function (c) { return c !== canvas; });
        // alpha: the canvas stays behind the panel's content (as usual) but is see-through where the
        // hill hasn't reached, so whatever lies under the panel shows until the hill covers it.
        var ov = !!o.overlay, am = ov || !!o.alpha, g = initGL(canvas, am), colors = new Float32Array(MAX * 3);
        list.forEach(function (c, i) { colors.set(toRGB(c), i * 3); });
        var rgbB = toRGB(before), rgbA = toRGB(after);
        var colorsX = new Float32Array(MAX * 3);   // the same ramp reversed: for the way out, a hill of the first colour rises through the panel
        list.slice().reverse().forEach(function (c, i) { colorsX.set(toRGB(c), i * 3); });
        var shown = 0, target = 0, raf = 0, visible = true;
        var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        function draw() {
            var ex = Math.max(0, shown - 1), reveal = ex > 0 ? ex : revealOf(Math.min(shown, 1));
            if (!g) {
                if (ov) { canvas.style.display = 'none'; stage.style.setProperty('--sgr-a', String(reveal)); return; }
                if (am && (ex === 0 || o.exitReveal)) { stage.style.background = 'rgba(' + Math.round(rgbA[0] * 255) + ',' + Math.round(rgbA[1] * 255) + ',' + Math.round(rgbA[2] * 255) + ',' + (ex > 0 ? 1 - ex : reveal).toFixed(3) + ')'; return; }
                var m = function (i) { return Math.round((ex > 0 ? rgbA[i] + (rgbB[i] - rgbA[i]) * ex : rgbB[i] + (rgbA[i] - rgbB[i]) * reveal) * 255); };
                stage.style.background = 'rgb(' + m(0) + ',' + m(1) + ',' + m(2) + ')'; return;
            }
            // hideWhenIdle: before the hill starts and once the way out is done the panel is just its
            // own background (beforeColor), so the canvas is taken off the screen: nothing stale can
            // show on it, and nothing is drawn while there's nothing to draw.
            if (o.hideWhenIdle) {
                var idle = ex >= 1 || (ex === 0 && reveal <= 0.001);
                canvas.style.visibility = idle ? 'hidden' : '';
                if (idle) return;
            }
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            var c = g.gl, u = g.u;
            c.viewport(0, 0, w, h); c.uniform2f(u.uRes, w, h); c.uniform1f(u.uP, reveal); c.uniform3fv(u.uCol, ex > 0 ? colorsX : colors);
            c.uniform1f(u.uCount, list.length); c.uniform1f(u.uAmp, amp); c.uniform1f(u.uWidth, wid); c.uniform1f(u.uCenter, pos);
            // fromViewBottom: while the panel is still coming up the screen, its lower part is below the
            // fold, so the hill rises from the bottom of what can be seen of it (not from out of sight).
            var off = 0;
            if (o.fromViewBottom) { var sr = stage.getBoundingClientRect(), vh = window.innerHeight || 800; off = sr.height > 0 ? Math.min(0.97, Math.max(0, sr.bottom - vh) / sr.height) : 0; }
            c.uniform1f(u.uOff, off);
            // exitReveal (alpha mode): on the way out the hill doesn't paint the first colour over the
            // panel; it clears the panel away (see-through behind its edge), showing what lies under it.
            c.uniform1f(u.uMask, am && ex > 0 && o.exitReveal ? 1 : 0);
            c.uniform1f(u.uBand, Math.max(0.02, soft)); c.uniform1f(u.uGrain, grain); c.uniform1f(u.uAlpha, am ? 1 : 0); c.drawArrays(c.TRIANGLES, 0, 3);
        }
        // How far the hill has come at a place of the panel (px from its corner): 0 not there yet, 1 the last colour. The same sums as the shader's.
        function toneAt(x, y) {
            var r = revealOf(Math.min(shown, 1)); if (!g) return r;
            var W = canvas.clientWidth || 1, H = canvas.clientHeight || 1, band = Math.max(0.02, soft), k = 1 - clamp01(r / 0.5), a = (x / W - pos) / Math.max(wid * Math.min(1.9, Math.max(1, 1.6 * H / W)), 0.01);
            return smooth(0, 1, (Math.pow(r * r * (3 - 2 * r), 1.35) * (1.02 + band) + amp * (1 - k * k) * Math.exp(-a * a) - 1 + y / H) / band);
        }
        function text() {
            var ex = Math.max(0, shown - 1), reveal = revealOf(Math.min(shown, 1)), inn = smooth(0.8, 1.0, reveal) * (1 - smooth(0, 0.45, ex));
            content.forEach(function (el) { el.style.opacity = String(inn); el.style.transform = inn < 1 ? 'translateY(' + ((1 - inn) * 24) + 'px)' : ''; el.style.pointerEvents = inn > 0.5 ? '' : 'none'; });
            if (o.onProgress) o.onProgress(reveal, inn, ex, toneAt);   // ex: how far the way out has gone (0..1)
        }
        function read() {
            var r = track.getBoundingClientRect(), vh = window.innerHeight || 800, exitLen = (o.exit || 0) * vh;
            var holdLen = (o.hold || 0) * vh;   // fully revealed for this long (in screens) before the way out
            var tailLen = (o.tail || 0) * vh;   // and after the way out, still pinned (what follows can rise in over it)
            var total = r.height - stage.offsetHeight - exitLen - holdLen - tailLen;
            var lead = (o.lead || 0) * vh;   // start rising before the panel is pinned
            var sc = -r.top + lead;
            target = total > 0 ? clamp01(sc / (total + lead)) : 0;
            if (exitLen > 0 && total > 0) target += clamp01((-r.top - total - holdLen) / exitLen);
        }
        // lag (seconds): the effect trails the scroll by this time constant, so even a quick swipe
        // (or a snap) plays it slowly; without it, the per-frame smoothness above.
        var lastT = 0;
        function tick(now) {
            raf = 0;
            var dt = now && lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60; lastT = now || 0;
            var k = reduce ? 1 : (o.lag ? 1 - Math.exp(-dt / o.lag) : 1 - clamp01(smoothness) * 0.9), d = target - shown;
            shown = Math.abs(d) < (o.lag ? 0.004 : 0.0005) ? target : shown + d * k;   // (a trailing effect lands once it's all but there)
            draw(); text();
            if (shown !== target) raf = requestAnimationFrame(tick); else lastT = 0;
        }
        function kick() { if (!visible) return; read(); if (!raf) raf = requestAnimationFrame(tick); }
        if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) kick(); }).observe(track);
        if ('ResizeObserver' in window) new ResizeObserver(function () { draw(); kick(); }).observe(stage);
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); g = null; canvas.style.display = 'none'; draw(); });
        window.addEventListener('scroll', kick, { passive: true });
        window.addEventListener('resize', kick);
        read(); shown = target; tick();
    };
})();
