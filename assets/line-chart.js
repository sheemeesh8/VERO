/* ------------------------------------------------------------------
   moravchick — the site's charts (styles in line-chart.css; the card
   they stand on and their colours in chart-card.css).

     el.innerHTML = veroLineChart(values, {
         format: v => '₪' + v,      // how a value reads (sentence + tooltip)
         group:  'sum' | 'last',    // how a long series is grouped (default 'sum')
         labels: ['Jan', …],        // optional: point names
         axis:   ['Jan', …]         // optional: a date row under the chart
         style:  'delta' | 'heat'   // else its own values
     });
     el.innerHTML = veroShares([{ label, value, over: [ … ] }, …], { … });   // see below

   Every graph is a line. Values run oldest → newest, left → right:
     line      a glowing line over its own light, a dot on the newest point
     delta     the change from one period to the next, over and under a zero line
     heat      separate things side by side (weekdays): the dot is on the highest
     shares    a line for every part, each climbing to what it holds today
   It runs from edge to edge of the screen. What happened ends at 80% of the way: from there on it is the
   future, a straight line on from the newest point. (Separate things side by side have no future.)
   A series longer than 28 points (16 for changes) is grouped first.
   Hover / tap shows the value at any point; veroPick lets one be chosen.
   veroSpark(values) returns a tiny line for inside a figure tile.
------------------------------------------------------------------ */
(function () {
    'use strict';

    var TOP = 16, BOT = 86;   // plot band, % of the height (room for labels above / below)

    /* Plain words around every chart, so nobody has to decode it:
         • a sentence ABOVE it saying what the numbers show (opts.say: a string
           replaces it, false removes it);
         • a short key BELOW it saying how to read the drawing. */
    function sayFor(v, lbl, fmt, opts) {
        if (opts.say === false) return '';
        if (typeof opts.say === 'string') return '<p class="vsay">' + opts.say + '</p>';
        var n = v.length; if (n < 2 || !lbl) return '';
        var last = v[n - 1], prev = v[n - 2], hi = v.indexOf(Math.max.apply(null, v)), lo = v.indexOf(Math.min.apply(null, v)), t;
        if (opts.parts) {            // separate things side by side (weekdays): name the most and the least
            t = 'Most on <b>' + esc(lbl[hi]) + '</b> (' + esc(fmt(v[hi])) + '), least on <b>' + esc(lbl[lo]) + '</b> (' + esc(fmt(v[lo])) + ').';
        } else if (opts.level != null ? opts.level : opts.group === 'last') {   // a running total
            var d = last - prev;
            t = '<b>' + esc(fmt(last)) + '</b> so far. ' + esc(lbl[n - 1]) + (d >= 0 ? ' added ' : ' took off ') + esc(fmt(Math.abs(d))) + '.';
        } else {
            t = '<b>' + esc(lbl[n - 1]) + ': ' + (last === 0 ? 'nothing yet' : esc(fmt(last))) + '</b>';
            if (prev > 0 && last !== 0) { var pc = Math.round((last - prev) / prev * 100); t += pc === 0 ? ', the same as ' + esc(lbl[n - 2]) : ', ' + Math.abs(pc) + '% ' + (pc > 0 ? 'more' : 'less') + ' than ' + esc(lbl[n - 2]); }
            t += '.' + (hi !== n - 1 ? ' The highest was ' + esc(lbl[hi]) + ' (' + esc(fmt(v[hi])) + ').' : ' That is the highest so far.');
        }
        return '<p class="vsay">' + t + '</p>';
    }
    var MAX_PTS = 12;         // a value label on every break needs room: long series are grouped

    // Group a long series into at most MAX_PTS points: 'sum' for flows (revenue,
    // spend per day), 'last' for levels (followers, cumulative totals).
    function group(v, how, cap) {
        cap = cap || MAX_PTS;
        if (v.length <= cap) return v.slice();
        var out = [], size = v.length / cap;
        for (var g = 0; g < cap; g++) {
            var a = Math.round(g * size), b = Math.round((g + 1) * size), part = v.slice(a, b);
            out.push(how === 'last' ? part[part.length - 1] : part.reduce(function (s, x) { return s + x; }, 0));
        }
        return out;
    }

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // Monotone cubic interpolation (Fritsch–Carlson) through (xs, ys):
    // returns y(x) for any x in 0..100.
    function curve(xs, ys) {
        var n = xs.length;
        if (n < 2) return function () { return ys[0]; };
        var d = [], m = [], i;
        for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
        m.push(d[0]);
        for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
        m.push(d[n - 2]);
        return function (x) {
            var j = Math.min(n - 2, Math.max(0, Math.floor((x - xs[0]) / (xs[n - 1] - xs[0]) * (n - 1))));
            var h = xs[j + 1] - xs[j], t = (x - xs[j]) / h, t2 = t * t, t3 = t2 * t;
            return (2 * t3 - 3 * t2 + 1) * ys[j] + (t3 - 2 * t2 + t) * h * m[j] +
                   (-2 * t3 + 3 * t2) * ys[j + 1] + (t3 - t2) * h * m[j + 1];
        };
    }

    // The colour of a chart says how it changed: green for more, an orange that leans to green for the same,
    // red for less (assets/chart-card.css). The change is the one its percent chip shows; a chart without a chip
    // takes opts.chg, or its newest value against the one before. It is counted in whole percents, like the chip.
    window.veroChange = function (cur, prev) {
        if (!(prev > 0)) return cur > 0 ? 'up' : 'flat';
        var pc = Math.round((cur - prev) / prev * 100);
        return pc > 0 ? 'up' : pc < 0 ? 'down' : 'flat';
    };
    function changeOf(v, opts) { return opts.chg || window.veroChange(v[v.length - 1], v[v.length - 2]); }

    // The overall direction in words, for a screen reader: a least-squares line through every point.
    function trendOf(v) {
        var n = v.length; if (n < 2) return 'flat';
        var mx = (n - 1) / 2, my = v.reduce(function (s, x) { return s + x; }, 0) / n, num = 0, den = 0;
        for (var i = 0; i < n; i++) { num += (i - mx) * (v[i] - my); den += (i - mx) * (i - mx); }
        var size = v.reduce(function (s, x) { return s + Math.abs(x); }, 0) / n || 1;
        var change = (num / den) * (n - 1) / size;
        return change >= 0.1 ? 'up' : change <= -0.1 ? 'down' : 'flat';
    }

    window.veroLineChart = function (vals, opts) {
        opts = opts || {};
        var fmt = opts.format || function (x) { return Math.round(x).toLocaleString('en-US'); };
        var v = group((vals || []).map(function (x) { return Number(x) || 0; }), opts.group, opts.cap || (opts.style === 'range' || opts.style === 'delta' ? 16 : 28));
        var lbl = opts.labels && opts.labels.length === v.length ? opts.labels : null;
        var n = v.length;
        if (!n) return '<div class="vlc"></div>';
        var trend = trendOf(v);
        opts = Object.assign({}, opts, { chg: changeOf(v, opts) });
        // Calm set: a trend over time is always the same filled line; only "change
        // against the period before" keeps its up / down bars. The older variants
        // (hairlines, dots, lollipop, heat, step, baseline, marker line) all read as that line.
        if (n === 1) {
            // One point so far (the first day of a week): a flat line at that value,
            // with the sentence written for the single point.
            var one = sayFor(v, lbl, fmt, opts).replace(/^<p class="vsay">|<\/p>$/g, '');
            opts = Object.assign({}, opts, { say: one || false, style: 'area' });
            v = [v[0], v[0]]; lbl = lbl ? [lbl[0], lbl[0]] : null;
        }
        return dark(opts.style === 'delta', v, lbl, fmt, trend, opts.style === 'heat' ? Object.assign(opts, { parts: true }) : opts);
    };

    // ---- The line on the card (assets/chart-card.css) ----
    var SIGN = { up: 'up', flat: 'same', down: 'less' };   // a change → the name of its colour there
    function box(cls, inner, more) { return '<svg class="vlc-svg ' + cls + '"' + (more || '') + ' viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + inner + '</svg>'; }
    function path(xs, ys) {
        var cy = curve(xs, ys), n = xs.length, d = '', steps = Math.max(60, n * 8), a = xs[0], w = xs[n - 1] - a;
        for (var i = 0; i <= steps; i++) { var x = a + i / steps * w; d += (i ? ' L' : 'M') + x.toFixed(2) + ',' + cy(x).toFixed(2); }
        return d;
    }
    function stroke(d, more) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"' + (more || '') + '/>'; }
    var FIRST = 3.5, NOW = 80;   // where the first point stands (its name fits under it) and where the newest one does, % of the width
    function across(n, whole) { var xs = [], to = whole ? 100 - FIRST : NOW; for (var k = 0; k < n; k++) xs.push(+(FIRST + k / (n - 1) * (to - FIRST)).toFixed(3)); return xs; }
    // The line of a row of points, out to the edge of the screen on the left (and on the right, where nothing comes after).
    function run(xs, ys, whole) { return path(xs, ys).replace('M', 'M0,' + ys[0].toFixed(2) + ' L') + (whole ? ' L100,' + ys[ys.length - 1].toFixed(2) : ''); }
    function ahead(y, more) { return stroke('M' + NOW + ',' + y + ' L100,' + y, ' stroke-opacity=".4"' + (more || '')); }
    var HOVER = '<div class="vlc-hover"><i class="vlc-vline"></i><i class="vlc-hdot"></i><span class="vlc-tip"></span></div>';
    function axisOf(names) { return names ? '<div class="vlc-x">' + names.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : ''; }

    function dark(change, v, lbl, fmt, trend, opts) {
        var n = v.length, T = 7, B = 97, id = 'vg' + Math.random().toString(36).slice(2, 8), xs = across(n, opts.parts), svg, extra = '', key = '';
        // The change graph draws what each period added or took off; the first period has nothing before it and stands on zero.
        var how = change ? v.map(function (x, k) { return k ? SIGN[window.veroChange(x, v[k - 1])] : 'same'; }) : null;
        var p = change ? v.map(function (x, k) { return k ? x - v[k - 1] : 0; }) : v;
        var max = Math.max.apply(null, p), min = Math.min.apply(null, p), pad = (max - min) * 0.14 || Math.abs(max) * 0.1 || 1;
        var lo = min >= 0 ? Math.max(0, min - pad) : min - pad, span;
        if (change) { max = Math.max(0, max); lo = min < 0 ? min : 0; }
        span = (max - lo) || 1;
        var yOf = function (x) { return +(B - (x - lo) / span * (B - T)).toFixed(3); }, ys = p.map(yOf);
        var end = opts.parts ? v.indexOf(Math.max.apply(null, v)) : n - 1;   // the lit point: the highest of separate things, else the newest
        if (change) {
            // Over the zero line it is green, under it red, and along it the colour of no change.
            var z = yOf(0), eq = how.indexOf('same', 1) > 0, w = eq ? 1.2 : 0, d = path(xs, ys), ink = ' style="--k-gr:url(#' + id + 's)"', stop = function (at, c, o) { return '<stop offset="' + (at / 100).toFixed(4) + '" stop-color="currentColor" stop-opacity="' + o + '" style="--k-gr:var(--k-' + c + ')"/>'; };
            var grad = function (g, stops) { return '<linearGradient id="' + g + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">' + stops + '</linearGradient>'; };
            svg = box('vlc-wash', '<defs>' + grad(id, stop(T, 'up', .3) + stop(z, 'up', 0) + stop(z, 'less', 0) + stop(B, 'less', .3)) +
                      grad(id + 's', stop(z - w, 'up', 1) + stop(z - w, 'same', 1) + stop(z + w, 'same', 1) + stop(z + w, 'less', 1)) + '</defs>' +
                      '<path d="' + d + ' L' + NOW + ',' + z + ' L' + FIRST + ',' + z + ' Z" fill="url(#' + id + ')"/>') +
                  box('vlc-glow', stroke(d, ink) + ahead(ys[n - 1], ink), ' style="--k-glow:transparent"');
            extra = '<i class="vlc-zero" style="top:' + z + '%"></i>';
            key = '<p class="vkey"><i class="vkey-sw"></i>Up' + (eq ? '<i class="vkey-sw same"></i>The same' : '') + '<i class="vkey-sw down"></i>Down from the one before</p>';
        } else {
            var l = run(xs, ys, opts.parts), till = opts.parts ? 100 : NOW;
            svg = box('vlc-wash', '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
                      '<path d="' + l + ' L' + till + ',100 L0,100 Z" fill="url(#' + id + ')"/>') + box('vlc-glow', stroke(l) + (opts.parts ? '' : ahead(ys[n - 1])));
        }
        var dot = '<span class="vlc-pt vlc-end" style="left:' + xs[end] + '%;top:' + ys[end] + '%' + (how ? ';--k-gr:var(--k-' + how[end] + ')' : '') + '"></span>';
        var data = { y: ys, x: xs, t: p.map(function (x, k) { return !change ? fmt(x) : k ? (x < 0 ? '−' : '+') + fmt(Math.abs(x)) : '—'; }), l: lbl, c: how || undefined };
        return sayFor(v, lbl, fmt, opts) + key +
            '<div class="vlc vlc-s vlc-dark trend-' + trend + (opts.parts ? ' is-parts' : ' chg-' + opts.chg) + '" role="img" aria-label="' +
            esc('Chart, ' + n + ' points, from ' + fmt(v[0]) + ' to ' + fmt(v[n - 1]) + (opts.parts ? '' : ', trend ' + (trend === 'up' ? 'rising' : trend === 'down' ? 'falling' : 'sideways'))) + '" data-vlc="' + esc(JSON.stringify(data)) + '">' +
            extra + svg + dot + HOVER + '</div>' + axisOf(opts.axis);
    }

    /* Shares: a line for every part, climbing month by month to what it holds today; the total over them and
       the parts named under them, biggest first. Touching a month moves the dots there and the figures with them.
         items: [{ label, value, over }]   over: what the part held by the end of each period, the last one = value
         opts:  { format, labels, whole: 'Spent' (the word beside the total), totalFormat } */
    // The greens of the parts, light → deep: on white, and on the black of Luxury's Statistics.
    var DAY = ['#30cd94', '#25ae7c', '#1b8f65', '#13714f', '#0b553a', '#053925'], NIGHT = ['#dff9ee', '#a7f0d2', '#5fdfb0', '#2bbd88', '#1b8f66', '#146a4c'];
    window.veroShares = function (items, opts) {
        var fmt = opts.format || function (x) { return Math.round(x).toLocaleString('en-US'); }, all = opts.totalFormat || fmt, names = opts.labels, sum = function (l) { return l.reduce(function (s, x) { return s + x; }, 0); };
        items = items.filter(function (it) { return it.value > 0; });
        if (!items.length) return '<div class="empty">No data yet</div>';
        if (items[0].over.length < 2) { names = [names[0], names[0]]; items = items.map(function (it) { return { label: it.label, value: it.value, over: [it.value, it.value] }; }); }   // January: one month so far
        var n = items.length, m = items[0].over.length, xs = across(m), max = Math.max.apply(null, items.map(function (it) { return Math.max.apply(null, it.over); })) || 1;
        var tot = xs.map(function (_, k) { return sum(items.map(function (it) { return it.over[k]; })); }), pct = function (x, k) { return (tot[k] ? Math.round(x / tot[k] * 100) : 0) + '%'; };
        // Fewer parts take greens that stand further apart.
        var ALL = [0, 1, 2, 3, 4, 5], day = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5] }[n] || ALL, night = { 1: [2], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 3, 5] }[n] || ALL;
        var tone = function (i) { return '--d:' + DAY[day[i]] + ';--n:' + NIGHT[night[i]]; };
        var ys = items.map(function (it) { return it.over.map(function (x) { return +(97 - x / max * 90).toFixed(3); }); });
        var named = items.filter(function (it) { return it.label !== 'Other'; }).concat(items).reduce(function (a, b) { return a && (b.label === 'Other' || a.value >= b.value) ? a : b; }, null);
        var lines = '', dots = '', rows = '';
        items.forEach(function (it, i) {
            var ink = ' data-i="' + i + '" style="' + tone(i) + (n > 2 ? ';stroke-width:' + (it === named ? 2.6 : 1.5) : '') + '"';
            lines = stroke(run(xs, ys[i]), ink) + ahead(ys[i][m - 1], ink) + lines;   // the biggest is the boldest
            dots += '<span class="vlc-pt vlc-end" data-i="' + i + '" style="left:' + xs[m - 1] + '%;top:' + ys[i][m - 1] + '%;' + tone(i) + '"></span>';
            rows += '<div class="vdn-row" data-i="' + i + '"><i style="' + tone(i) + '"></i><span class="vdn-name">' + esc(it.label) + '</span><span class="vdn-pct">' + pct(it.value, m - 1) + '</span><span class="vdn-val">' + esc(fmt(it.value)) + '</span></div>';
        });
        var data = { x: xs, l: names, y: ys, t: tot.map(all), whole: opts.whole || 'Total', v: items.map(function (it) { return it.over.map(fmt); }), p: items.map(function (it) { return it.over.map(pct); }) };
        return '<div class="vdn"><p class="vsay">The biggest part is <b>' + esc(named.label) + '</b>: ' + pct(named.value, m - 1) + ' (' + esc(fmt(named.value)) + ').</p>' +
            '<div class="vdn-mid"><b>' + esc(all(tot[m - 1])) + '</b><span>' + esc(data.whole) + '</span></div>' +
            '<div class="vlc vlc-s vlc-dark vml" role="img" aria-label="' + esc('Chart, ' + n + ' parts over ' + m + ' months, together ' + all(tot[m - 1])) + '" data-vlc="' + esc(JSON.stringify(data)) + '">' +
            box('vlc-glow', lines) + dots + '<div class="vlc-hover"><i class="vlc-vline"></i></div></div>' + axisOf(opts.labels) +
            '<div class="vdn-legend">' + rows + '</div></div>';
    };
    // The shares as they stood at period i.
    function sharesAt(chart, data, i) {
        var vdn = chart.closest('.vdn'), last = data.x.length - 1, mid = vdn.querySelector('.vdn-mid');
        [].forEach.call(chart.querySelectorAll('.vlc-end'), function (e, k) { e.style.left = data.x[i] + '%'; e.style.top = data.y[k][i] + '%'; });
        [].forEach.call(vdn.querySelectorAll('.vdn-row'), function (r, k) { r.querySelector('.vdn-pct').textContent = data.p[k][i]; r.querySelector('.vdn-val').textContent = data.v[k][i]; });
        mid.querySelector('b').textContent = data.t[i]; mid.querySelector('span').textContent = data.whole + (i < last ? ' by ' + data.l[i] : '');
    }

    // A tiny line for inside a figure tile: takes the tile's text colour.
    window.veroSpark = function (vals) {
        var v = (vals || []).map(function (x) { return Number(x) || 0; }), n = v.length;
        if (n < 2) return '';
        var max = Math.max.apply(null, v), min = Math.min.apply(null, v), span = (max - min) || 1;
        var xs = v.map(function (_, k) { return k / (n - 1) * 100; }), ys = v.map(function (x) { return 26 - (x - min) / span * 22; });
        var cy = curve(xs, ys), d = '';
        for (var k = 0; k <= 40; k++) { var x = k / 40 * 100; d += (k ? ' L' : 'M') + x.toFixed(1) + ',' + cy(x).toFixed(1); }
        return '<svg class="vsp" viewBox="0 -2 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" pathLength="1" class="vsp-line"/></svg>';
    };

    // ---- Hover / tap: one delegated handler for every chart on the page ----
    var hideTimer = null;
    function show(chart, clientX) {
        var data; try { data = JSON.parse(chart.getAttribute('data-vlc')); } catch (e) { return; }
        var n = data.x.length; if (!n) return;
        var r = chart.getBoundingClientRect();
        var f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        var i = 0, best = 1e9; for (var k = 0; k < n; k++) { var dd = Math.abs(data.x[k] - f * 100); if (dd < best) { best = dd; i = k; } }
        var x = data.x[i];
        var h = chart.querySelector('.vlc-hover');
        h.querySelector('.vlc-vline').style.left = x + '%';
        if (data.v) { sharesAt(chart, data, i); chart.classList.add('is-hover'); return; }
        var dot = h.querySelector('.vlc-hdot'); if (data.c) dot.style.setProperty('--k-gr', 'var(--k-' + data.c[i] + ')'); dot.style.left = x + '%'; dot.style.top = data.y[i] + '%';
        var tip = h.querySelector('.vlc-tip');
        tip.innerHTML = esc(data.t[i]) + (data.l && data.l[i] ? '<small>' + esc(data.l[i]) + '</small>' : '');
        // Keep the bubble on screen near the edges.
        tip.style.left = Math.min(Math.max(x, 9), 91) + '%';
        chart.classList.add('is-hover');
    }
    function hide(chart) {
        if (!chart || !chart.classList.contains('is-hover')) return;
        chart.classList.remove('is-hover');
        if (chart.classList.contains('vml')) { var data = JSON.parse(chart.getAttribute('data-vlc')); sharesAt(chart, data, data.x.length - 1); }
    }
    document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var c = e.target.closest && e.target.closest('.vlc');
        document.querySelectorAll('.vlc.is-hover').forEach(function (x) { if (x !== c) hide(x); });
        if (c) show(c, e.clientX);
    }, { passive: true });
    document.addEventListener('pointerdown', function (e) {
        var c = e.target.closest && e.target.closest('.vlc');
        if (!c || e.pointerType === 'mouse') return;
        show(c, e.clientX);
        clearTimeout(hideTimer); hideTimer = setTimeout(function () { hide(c); }, 2600);
    }, { passive: true });
})();

/* ------------------------------------------------------------------
   Touch a part: tapping (or hovering) a row of the names lights up
   that part's line and dims the rest; tapping it again, or leaving,
   brings everything back.
------------------------------------------------------------------ */
(function () {
    'use strict';
    function focus(vdn, i) {
        var on = i != null;
        vdn.classList.toggle('has-focus', on);
        vdn.querySelectorAll('[data-i]').forEach(function (el) { el.classList.toggle('is-focus', on && el.getAttribute('data-i') === String(i)); });
        vdn._focus = on ? String(i) : null;
    }
    document.addEventListener('click', function (e) {
        var row = e.target.closest && e.target.closest('.vdn-row'); if (!row) return;
        var vdn = row.closest('.vdn'), i = row.getAttribute('data-i'); if (!vdn || i == null) return;
        focus(vdn, vdn._focus === i ? null : i);
    });
    document.addEventListener('pointerover', function (e) {
        if (e.pointerType !== 'mouse') return;
        var row = e.target.closest && e.target.closest('.vdn-row'); if (!row) return;
        var vdn = row.closest('.vdn'); if (vdn) focus(vdn, row.getAttribute('data-i'));
    });
    document.addEventListener('pointerout', function (e) {
        if (e.pointerType !== 'mouse') return;
        var row = e.target.closest && e.target.closest('.vdn-row'); if (!row) return;
        if (e.relatedTarget && row.contains(e.relatedTarget)) return;
        var vdn = row.closest('.vdn'); if (vdn) focus(vdn, null);
    });
})();

/* ------------------------------------------------------------------
   Pick a point. veroPick(chartEl, { n, at, draw }) makes a chart choosable:
   tapping a point (or the arrow keys) marks it and calls draw(index), so the
   figures under the chart can be that point's own. It opens on `at`
   (the newest one by default). Call it again after redrawing the chart.
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.veroPick = function (host, o) {
        if (!host || !o.n) return;
        var st = host._pick = { n: o.n, i: Math.max(0, Math.min(o.n - 1, o.at == null ? o.n - 1 : o.at)), draw: o.draw };
        host.setAttribute('data-pick', '');
        host.tabIndex = 0; host.setAttribute('aria-label', 'Chart. Choose a point to see its figures.'); host.setAttribute('role', 'group');
        if (!host._pickOn) {
            host._pickOn = true;
            host.addEventListener('click', function (e) {
                var c = e.target.closest('.vlc'); if (!c || !host.contains(c)) return;
                var i = nearest(c, e.clientX);
                if (i >= 0) set(host, i);
            });
            host.addEventListener('keydown', function (e) {
                var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return;
                e.preventDefault(); set(host, host._pick.i + d);
            });
        }
        set(host, st.i);
    };
    window.veroPickAgain = function (host) { if (host && host._pick) set(host, host._pick.i); };   // same point, fresh figures
    function dataOf(c) { try { return JSON.parse(c.getAttribute('data-vlc')); } catch (e) { return { x: [], y: [] }; } }
    function nearest(c, clientX) {
        var r = c.getBoundingClientRect(), f = (clientX - r.left) / r.width * 100, best = 1e9, i = -1;
        dataOf(c).x.forEach(function (x, k) { var d = Math.abs(x - f); if (d < best) { best = d; i = k; } });
        return i;
    }
    function set(host, i) {
        var st = host._pick; i = Math.max(0, Math.min(st.n - 1, i)); st.i = i;
        var c = host.querySelector('.vlc'), d = c && dataOf(c);
        if (c && d.x.length) {
            var m = c.querySelector('.vlc-pick'); if (!m) { m = document.createElement('i'); m.className = 'vlc-pick'; c.appendChild(m); }
            m.style.left = d.x[i] + '%'; m.style.setProperty('--y', d.y[i] + '%');
            if (d.c) m.style.setProperty('--k-gr', 'var(--k-' + d.c[i] + ')');
        }
        st.draw(i);
    }
})();

/* ------------------------------------------------------------------
   Goals: the meter of a goal card is a line on its way to the goal, a dot
   where it stands and its percent over it. The pages go on setting the
   bar's width as before.
------------------------------------------------------------------ */
(function () {
    'use strict';
    function line(bar) {
        var m = bar.parentNode, card = bar.closest('.goal-card'), said = card.querySelector('.goal-slide-h span');
        bar.hidden = true;
        m.insertAdjacentHTML('beforeend', '<i class="gl-on"></i><i class="gl-pt"></i><b class="gl-n"></b>');
        var num = m.querySelector('.gl-n');
        function draw() {
            var p = Math.max(0, Math.min(100, parseFloat(bar.style.width) || 0));
            m.style.setProperty('--p', p / 100);
            num.textContent = said && /%/.test(said.textContent) ? said.textContent : Math.round(p) + '%';
        }
        new MutationObserver(draw).observe(bar, { attributes: true, attributeFilter: ['style'] });
        draw();
    }
    function boot() { document.querySelectorAll('.goal-card .meter > span').forEach(line); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
