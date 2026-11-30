/* Wave mesh — a vanilla port of the WaveMesh background (components/ui/wave-mesh).
 *
 * A wireframe sea in perspective, drawn on a <canvas> behind whatever sits in
 * its host. Three colours: [ground, ink, accent] — the ground fills the canvas,
 * the lines are drawn in the ink and lean toward the accent where the waves rise.
 *
 *   WaveMesh.mount(hostEl, { colors: ['#f3efe6', '#1b1a17', '#2f5fd0'], crests: false,
 *                            horizon: 0.38 })
 *
 * `crests: true` adds a short bright tick on each wave top. The canvas pauses
 * while the host is off screen or the tab is hidden, and draws one still frame
 * under prefers-reduced-motion.
 */
(function () {
    function hex(c) {
        c = c.replace('#', '');
        if (c.length === 3) c = c.replace(/./g, '$&$&');
        var n = parseInt(c, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

    function mount(host, opts) {
        if (!host || host.__waveMesh) return host && host.__waveMesh;
        opts = opts || {};
        var colors = opts.colors || ['#f3efe6', '#1b1a17', '#2f5fd0'];
        var ground = colors[0], ink = hex(colors[1]), accent = hex(colors[2] || colors[1]);
        var crests = !!opts.crests;
        var horizon = opts.horizon == null ? 0.38 : opts.horizon;   // share of the height above the mesh
        var weight = opts.weight == null ? 1 : opts.weight;          // line thickness scale
        var alpha = opts.opacity == null ? 1 : opts.opacity;         // line opacity scale

        var cv = document.createElement('canvas');
        cv.className = 'wave-mesh';
        cv.setAttribute('aria-hidden', 'true');
        host.insertBefore(cv, host.firstChild);
        var ctx = cv.getContext('2d');
        var W = 0, H = 0, dpr = 1;

        function size() {
            var r = host.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = Math.max(1, r.width); H = Math.max(1, r.height);
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        // Height of the sea at (u across 0..1, z depth 0 far..1 near) at time t.
        function h(u, z, t) {
            return Math.sin(u * 7.0 + z * 4.2 + t * 0.9) * 0.55
                 + Math.sin(u * 3.1 - z * 6.5 + t * 0.6) * 0.35
                 + Math.sin(u * 13.0 + z * 9.0 - t * 1.3) * 0.12;
        }

        var ROWS = 34, COLS = 72;
        function draw(t) {
            ctx.fillStyle = ground;
            ctx.fillRect(0, 0, W, H);
            var top = H * horizon, depth = H - top;
            var amp = Math.min(H, 900) * 0.045;
            for (var i = 0; i <= ROWS; i++) {
                var z = i / ROWS;                       // far → near
                var p = 0.18 + 0.82 * Math.pow(z, 1.7); // perspective scale
                var y0 = top + depth * Math.pow(z, 1.45);
                var spread = W * (0.75 + 1.1 * p);
                var fade = (0.06 + 0.32 * Math.pow(z, 1.2)) * alpha;
                var pts = [], peak = -9;
                for (var j = 0; j <= COLS; j++) {
                    var u = j / COLS, v = h(u, z, t);
                    if (v > peak) peak = v;
                    pts.push(W / 2 + (u - 0.5) * spread, y0 - v * amp * p);
                }
                // Each row: ink, leaning to the accent where it rises.
                var a = Math.max(0, Math.min(1, (peak - 0.3) / 0.7));
                var c = mix(ink, accent, 0.25 + 0.6 * a);
                ctx.beginPath();
                ctx.moveTo(pts[0], pts[1]);
                for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
                ctx.lineWidth = (0.5 + 0.9 * p) * weight;
                ctx.strokeStyle = 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + fade.toFixed(3) + ')';
                ctx.stroke();
                if (crests) {
                    ctx.fillStyle = 'rgba(' + accent.join(',') + ',' + (fade * 1.6).toFixed(3) + ')';
                    for (var q = 2; q < pts.length - 2; q += 2) {
                        if (pts[q + 1] < pts[q - 1] && pts[q + 1] < pts[q + 3]) ctx.fillRect(pts[q] - 1, pts[q + 1] - 1, 2, 2);
                    }
                }
            }
            // Columns: thin lines running into the distance, drawn every few points.
            for (var jj = 0; jj <= COLS; jj += 4) {
                var uu = jj / COLS;
                ctx.beginPath();
                for (var ii = 0; ii <= ROWS; ii++) {
                    var zz = ii / ROWS, pp = 0.18 + 0.82 * Math.pow(zz, 1.7);
                    var x = W / 2 + (uu - 0.5) * W * (0.75 + 1.1 * pp);
                    var y = top + depth * Math.pow(zz, 1.45) - h(uu, zz, t) * amp * pp;
                    if (ii) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.lineWidth = 0.5 * weight;
                ctx.strokeStyle = 'rgba(' + ink.join(',') + ',' + (0.07 * alpha).toFixed(3) + ')';
                ctx.stroke();
            }
            // Melt the far edge into the ground.
            var g = ctx.createLinearGradient(0, top - amp * 2, 0, top + depth * 0.25);
            g.addColorStop(0, ground);
            g.addColorStop(1, 'rgba(' + hex(ground).join(',') + ',0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, top - amp * 2, W, depth * 0.25 + amp * 2);
        }

        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var visible = true, raf = 0, t0 = performance.now();
        function loop(now) {
            raf = 0;
            draw((now - t0) / 1000);
            if (!still && visible && !document.hidden) raf = requestAnimationFrame(loop);
        }
        function kick() { if (!raf) raf = requestAnimationFrame(loop); }

        size(); draw(0);
        if ('ResizeObserver' in window) new ResizeObserver(function () { size(); draw((performance.now() - t0) / 1000); }).observe(host);
        else window.addEventListener('resize', function () { size(); kick(); });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(host);
        }
        document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
        if (!still) kick();

        host.__waveMesh = { canvas: cv };
        return host.__waveMesh;
    }

    window.WaveMesh = { mount: mount };
})();
