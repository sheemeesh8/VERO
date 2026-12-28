/* ------------------------------------------------------------------
   moravchick — the site's charts (styles in line-chart.css; the card
   they stand on and their colours in chart-card.css).

     el.innerHTML = veroLineChart(values, {
         format: v => '₪' + v,      // how a value reads (sentence + tooltip)
         group:  'sum' | 'last',    // how a long series is grouped (default 'sum')
         labels: ['Jan', …],        // optional: point names
         axis:   ['Jan', …]         // optional: a date row under the chart
         style:  'delta' | 'heat'   // else a line
     });

   Values run oldest → newest, left → right. Three looks:
     line      a glowing line over its own light, a dot on the newest point
     delta     floating capsules: each spans from the period before to its own
     heat      separate things side by side (weekdays): columns, the tallest lit
   A series longer than 28 points (16 for capsules) is grouped first.
   Hover / tap shows the value at any point; veroPick lets one be chosen.
   veroSpark(values) returns a tiny line for inside a figure tile.
------------------------------------------------------------------ */
(function () {
    'use strict';

    var TOP = 16, BOT = 86;   // plot band, % of the height (room for labels above / below)

    // Every chart remembers its numbers so it can also be shown as a pie
    // (swipe sideways on the chart, or use the small switch under it).
    var SHARE = window.__veroShare = window.__veroShare || { n: 0, map: {} };
    function remember(v, lbl, fmt, opts) {
        var id = 's' + (++SHARE.n);
        SHARE.map[id] = { v: v, l: lbl, fmt: fmt, level: opts.level != null ? !!opts.level : opts.group === 'last' };
        return ' data-vsw="' + id + '"';
    }
    window.veroRememberShare = remember;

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
    // Charts are drawn in ink (the site's one colour). Where a chart shows two directions,
    // "more / above" is the ink and "less / below" a light warm grey (the key under the chart
    // says which is which).
    var POS = '#16150f', NEG = '#b5b1a9';
    var UP = '<i class="vkey-sw" style="background:' + POS + '"></i>', DOWN = '<i class="vkey-sw" style="background:' + NEG + '"></i>', INK = '<i class="vkey-sw" style="background:' + POS + '"></i>';
    var KEYS = {
        hairline: 'Left is the oldest, right is the newest. Higher means more.',
        area:     'Left is the oldest, right is the newest. Higher means more.',
        line:     'Each marker is one period, oldest on the left.',
        step:     'A running total: every step up is what that period added.',
        dots:     'Each dot is one period. The dashed line shows the overall direction.',
        baseline: UP + 'above where it started &nbsp; ' + DOWN + 'below where it started',
        delta:    UP + 'more than the period before &nbsp; ' + DOWN + 'less than the period before',
        lollipop: 'Each stick is one period. Taller means more; the coloured one is the latest.',
        heat:     'Each block is one day. ' + INK + 'darker means more.',
        bars:     'Each column is one period. ' + INK + 'the dark one is the latest.',
        barsmax:  'Each column is one day. ' + INK + 'the dark one is the highest.',
        hbars:    'Longer bar means more. ' + INK + 'the dark one is the highest.'
    };
    // Only the up / down bars need their two colours named; the rest read on their own.
    function keyFor(name, opts) {
        if (opts.key === false) return '';
        var t = typeof opts.key === 'string' ? opts.key : (name === 'delta' ? KEYS.delta : '');
        return t ? '<p class="vkey">' + t + '</p>' : '';
    }
    window.veroChartWords = { say: sayFor, key: keyFor };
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
        // On the card (assets/chart-card.css): days of the week side by side are columns, the change against the
        // period before floating capsules, and everything else a glowing line over its own fading light.
        if (opts.style === 'heat') return veroBars(v, { format: fmt, labels: lbl, mark: 'max', say: opts.say });
        return dark(opts.style === 'delta', v, lbl, fmt, trend, opts);
    };

    // ---- The two looks on the card ----
    function dark(change, v, lbl, fmt, trend, opts) {
        var n = v.length, T = 7, B = 97, max = Math.max.apply(null, v), min = Math.min.apply(null, v), pad = (max - min) * 0.14 || Math.abs(max) * 0.1 || 1;
        var lo = min >= 0 ? Math.max(0, min - pad) : min - pad, span = (max - lo) || 1;
        var xs = v.map(function (_, k) { return n <= 1 ? 50 : 3 + k / (n - 1) * 94; });     // a little in from the sides: the end point is whole
        var ys = v.map(function (x) { return B - (x - lo) / span * (B - T); }), marks = '', svg = '', i;
        var box = function (cls, inner) { return '<svg class="vlc-svg ' + cls + '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + inner + '</svg>'; };
        if (change) {
            for (i = 1; i < n; i++) marks += '<span class="vlc-cap' + (v[i] < v[i - 1] ? ' down' : v[i] === v[i - 1] ? ' same' : '') + '" style="left:' + xs[i].toFixed(2) + '%;top:' + Math.min(ys[i - 1], ys[i]).toFixed(2) + '%;height:' +
                Math.max(3.5, Math.abs(ys[i] - ys[i - 1])).toFixed(2) + '%;animation-delay:' + (0.1 + i * 0.05).toFixed(2) + 's"></span>';
        } else {
            var cy = curve(xs, ys), d = '', steps = Math.max(60, n * 8), id = 'vg' + Math.random().toString(36).slice(2, 8);
            for (i = 0; i <= steps; i++) { var x = 3 + i / steps * 94; d += (i ? ' L' : 'M') + x.toFixed(2) + ',' + cy(x).toFixed(2); }
            svg = box('vlc-wash', '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
                      '<path d="' + d + ' L97,100 L3,100 Z" fill="url(#' + id + ')"/>') +
                  box('vlc-glow', '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>');
            marks = '<span class="vlc-pt vlc-end" style="left:' + xs[n - 1] + '%;top:' + ys[n - 1] + '%"></span>';
        }
        var data = { y: ys.map(function (y) { return +y.toFixed(3); }), x: xs.map(function (x) { return +x.toFixed(3); }), t: v.map(function (x) { return fmt(x); }), l: lbl };
        var axis = opts.axis ? '<div class="vlc-x">' + opts.axis.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '';
        return sayFor(v, lbl, fmt, opts) + (change ? '<p class="vkey"><i class="vkey-sw"></i>Up' + (v.some(function (x, k) { return k && x === v[k - 1]; }) ? '<i class="vkey-sw same"></i>The same' : '') + '<i class="vkey-sw down"></i>Down from the one before</p>' : '') +
            '<div class="vlc vlc-s vlc-dark trend-' + trend + ' chg-' + opts.chg + '"' + remember(v, lbl, fmt, opts) + ' role="img" aria-label="' +
            esc('Chart, ' + n + ' points, from ' + fmt(v[0]) + ' to ' + fmt(v[n - 1]) + ', trend ' + (trend === 'up' ? 'rising' : trend === 'down' ? 'falling' : 'sideways')) + '" data-vlc="' + esc(JSON.stringify(data)) + '">' +
            svg + marks + '<div class="vlc-hover"><i class="vlc-vline"></i><i class="vlc-hdot"></i><span class="vlc-tip"></span></div></div>' + axis;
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
        var n = data.y.length; if (!n) return;
        var r = chart.getBoundingClientRect();
        var f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        var i = n <= 1 ? 0 : Math.round(f * (n - 1));
        var x = n <= 1 ? 50 : i / (n - 1) * 100;
        if (data.x) {   // styles that place points off the even grid (bars, inset dots)
            var best = 1e9; for (var k = 0; k < n; k++) { var dd = Math.abs(data.x[k] - f * 100); if (dd < best) { best = dd; i = k; } }
            x = data.x[i];
        }
        var h = chart.querySelector('.vlc-hover');
        h.querySelector('.vlc-vline').style.left = x + '%';
        var dot = h.querySelector('.vlc-hdot'); dot.style.left = x + '%'; dot.style.top = data.y[i] + '%';
        var tip = h.querySelector('.vlc-tip');
        tip.innerHTML = esc(data.t[i]) + (data.l && data.l[i] ? '<small>' + esc(data.l[i]) + '</small>' : '');
        // Keep the bubble on screen near the edges.
        tip.style.left = Math.min(Math.max(x, 9), 91) + '%';
        chart.classList.add('is-hover');
    }
    function hide(chart) { if (chart) chart.classList.remove('is-hover'); }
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
   Two more chart types, same look (styles in line-chart.css).

     el.innerHTML = veroDonut([{ label, value }, …], { format, center, centerLabel });
       The total, one bar cut by share, and a legend beneath.

     el.innerHTML = veroBars(values, { format, labels, mark, horizontal });
       Thin rounded columns, oldest → newest; the value sits on each column
       and the newest column takes the trend colour.
------------------------------------------------------------------ */
(function () {
    'use strict';
    // The greens of the parts, light → deep: on the white card, and on the near-black one of night mode (assets/chart-card.css).
    var DAY = ['#30cd94', '#25ae7c', '#1b8f65', '#13714f', '#0b553a', '#053925'], NIGHT = ['#dff9ee', '#a7f0d2', '#5fdfb0', '#2bbd88', '#1b8f66', '#146a4c'];
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function num(x) { return Math.round(x).toLocaleString('en-US'); }

    window.veroDonut = function (items, opts) {
        opts = opts || {};
        var fmt = opts.format || num;
        items = (items || []).filter(function (it) { return (Number(it.value) || 0) > 0; });
        var total = items.reduce(function (s, it) { return s + Number(it.value); }, 0);
        if (!total) return '<div class="empty">No data yet</div>';
        // Six parts at most (one green each): the smallest ones are put together as Other.
        if (items.length > 6) {
            var big = items.filter(function (it) { return it.label !== 'Other'; }).sort(function (x, y) { return y.value - x.value; }).slice(0, 5);
            items = big.concat({ label: 'Other', value: total - big.reduce(function (s, it) { return s + Number(it.value); }, 0) });
        }
        // In plain words: which part is the biggest (opts.say: a string replaces it, false removes it).
        var top = items.reduce(function (a, b) { return Number(b.value) > Number(a.value) ? b : a; }, items[0]);
        var named = top.label === 'Other' && items.length > 1 ? items.filter(function (it) { return it.label !== 'Other'; }).reduce(function (a, b) { return Number(b.value) > Number(a.value) ? b : a; }) : top;
        opts._say = opts.say === false ? '' : '<p class="vsay">' + (typeof opts.say === 'string' ? opts.say :
            'The biggest part is <b>' + esc(named.label) + '</b>: ' + Math.round(Number(named.value) / total * 100) + '% (' + esc(fmt(Number(named.value))) + ').') + '</p>';
        opts._key = opts.key ? '<p class="vkey">' + opts.key + '</p>' : '';
        // Shares are one bar cut by share, with the total over it and its parts named under it.
        // Fewer parts take greens that stand further apart.
        var n = items.length, ALL = [0, 1, 2, 3, 4, 5];
        var day = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5] }[n] || ALL, night = { 1: [2], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 3, 5] }[n] || ALL;
        var tone = function (i) { return '--d:' + DAY[day[i]] + ';--n:' + NIGHT[night[i]]; };
        var cuts = items.map(function (it, i) { return '<i class="vdn-cut" data-i="' + i + '" style="flex:' + Number(it.value) + ' 1 0;' + tone(i) + ';animation-delay:' + (i * 0.07).toFixed(2) + 's"></i>'; }).join('');
        var legend = items.map(function (it, i) {
            var pct = Math.round(Number(it.value) / total * 100);
            return '<div class="vdn-row" data-i="' + i + '"><i style="' + tone(i) + '"></i>' +
                   '<span class="vdn-name">' + esc(it.label) + '</span><span class="vdn-pct">' + pct + '%</span>' +
                   '<span class="vdn-val">' + esc(fmt(Number(it.value))) + '</span></div>';
        }).join('');
        return '<div class="vdn" role="img" aria-label="' + esc('Share chart, ' + items.length + ' parts, total ' + fmt(total)) + '">' + opts._say +
            '<div class="vdn-mid"><b>' + esc(opts.center != null ? opts.center : fmt(total)) + '</b><span>' + esc(opts.centerLabel || 'Total') + '</span></div>' +
            '<div class="vdn-bar">' + cuts + '</div>' +
            '<div class="vdn-legend">' + legend + '</div>' + opts._key + '</div>';
    };

    window.veroBars = function (vals, opts) {
        opts = opts || {};
        var fmt = opts.format || num;
        var v = (vals || []).map(function (x) { return Number(x) || 0; });
        if (!v.length) return '<div class="vbr"></div>';
        var max = Math.max.apply(null, v) || 1;
        var tag = window.veroRememberShare ? window.veroRememberShare(v, opts.labels && opts.labels.length === v.length ? opts.labels : null, fmt, opts) : '';
        var W = window.veroChartWords, blbl = opts.labels && opts.labels.length === v.length ? opts.labels : null;
        if ((opts.horizontal || opts.mark === 'max') && opts.parts == null) opts.parts = true;
        var bsay = W ? W.say(v, blbl, fmt, opts) : '';
        var cols = v.map(function (x, i) {
            // The dark column is the newest one, or the tallest with { mark: 'max' } (e.g. weekdays).
            var h = Math.max(2, x / max * 100), last = opts.mark === 'max' ? i === v.indexOf(max) : i === v.length - 1;
            return '<div class="vbr-col' + (last ? ' is-last' : '') + '">' +
                '<span class="vbr-val">' + esc(fmt(x)) + '</span>' +
                '<span class="vbr-bar" style="height:calc((100% - 44px) * ' + (h / 100).toFixed(4) + ');' +   // 44px: the value over it and the name under it
                'animation-delay:' + (i * 0.05).toFixed(2) + 's"></span>' +
                (opts.labels ? '<span class="vbr-lbl">' + esc(opts.labels[i] || '') + '</span>' : '') + '</div>';
        }).join('');
        return bsay + '<div class="vbr' + (opts.mark === 'max' ? '' : ' chg-' + (opts.chg || window.veroChange(v[v.length - 1], v[v.length - 2]))) + '"' + tag + ' role="img" aria-label="' + esc('Bar chart, ' + v.length + ' bars, latest ' + fmt(v[v.length - 1])) + '">' + cols + '</div>' + (W ? W.key(opts.mark === 'max' ? 'barsmax' : 'bars', opts) : '');
    };
})();


/* ------------------------------------------------------------------
   Graph ⇄ pie. Every line / bar chart can also be read as a pie of the same
   numbers: swipe sideways on the chart (or on the pie to come back), or tap
   the small switch under it. Each part is one period's share of the total;
   for running totals (levels) it is what each period added. More than six
   periods keep the five largest and fold the rest into "Other".
------------------------------------------------------------------ */
(function () {
    'use strict';
    var SHARE = window.__veroShare; if (!SHARE || !window.veroDonut) return;
    var ICON_G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l5-6 4 3 8-9"/></svg>';
    var ICON_P = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 5"/></svg>';

    function items(rec) {
        var v = rec.v.slice(), l = rec.l ? rec.l.slice() : v.map(function (_, i) { return 'Period ' + (i + 1); });
        if (rec.level) {   // a running total: show what each period added
            v = v.map(function (x, i) { return i ? x - rec.v[i - 1] : 0; }).slice(1); l = l.slice(1);
        }
        var out = v.map(function (x, i) { return { label: String(l[i]), value: Math.max(0, x) }; }).filter(function (it) { return it.value > 0; });
        out.sort(function (a, b) { return b.value - a.value; });
        if (out.length > 6) {
            var rest = out.slice(5).reduce(function (s, it) { return s + it.value; }, 0);
            out = out.slice(0, 5).concat([{ label: 'Other', value: rest }]);
        }
        return out;
    }

    // Every pie on a page is drawn differently: a chart's pie takes the first
    // style not used by the page's own share charts or by another chart's pie.
    // It is remembered on the chart's holder, so a re-drawn chart keeps its style.
    var ALL = ['ring'], turn = 0;
    function styleFor(chart) {
        var host = chart.parentNode;
        if (host._vswStyle) return host._vswStyle;
        var used = {};
        document.querySelectorAll('.vdn').forEach(function (d) {
            if (d.closest('[hidden]') || d.closest('.vsw-pie')) return;
            var m = /vdn--(\w+)/.exec(d.className); used[m ? m[1] : 'ring'] = 1;
        });
        document.querySelectorAll('[data-vsw]').forEach(function (c) { if (c.parentNode._vswStyle && !c.closest('[hidden]')) used[c.parentNode._vswStyle] = 1; });
        var free = ALL.filter(function (s) { return !used[s]; });
        return (host._vswStyle = free.length ? free[0] : ALL[turn++ % ALL.length]);
    }

    function setMode(chart, pie) {
        var rec = SHARE.map[chart.getAttribute('data-vsw')]; if (!rec) return;
        var box = chart._vswPie, sw = chart._vswSwitch;
        if (pie && !box) {
            box = chart._vswPie = document.createElement('div');
            box.className = 'vsw-pie';
            box.innerHTML = window.veroDonut(items(rec), { format: rec.fmt, style: styleFor(chart), centerLabel: rec.level ? 'Added' : 'Total',
                key: rec.level ? 'The same numbers as a pie: each part is what one period added.' : 'The same numbers as a pie: each part is one period’s share of the total.' });
            chart.parentNode.insertBefore(box, chart);
            swipe(box, function () { setMode(chart, false); });
        }
        chart.classList.toggle('vsw-off', pie);
        chart.classList.toggle('is-back', !pie && !!box);
        if (box) box.hidden = !pie;
        // The date row belongs to the graph: hide it with the graph.
        var ax = chart.nextElementSibling;
        while (ax && /\b(vlc-x|vkey)\b/.test(ax.className)) { ax.classList.toggle('vsw-off', pie); ax = ax.nextElementSibling; }
        if (chart._vswKey) chart._vswKey.classList.toggle('vsw-off', pie);
        var sy = chart.previousElementSibling; if (sy === box) sy = box.previousElementSibling;
        if (sy && sy.classList.contains('vsay')) sy.classList.toggle('vsw-off', pie);
        var px = chart.parentNode.nextElementSibling; if (px && px.classList.contains('lc-x')) px.classList.toggle('vsw-off', pie);
        if (sw) { sw.children[0].classList.toggle('on', !pie); sw.children[1].classList.toggle('on', pie);
                  sw.children[0].setAttribute('aria-pressed', String(!pie)); sw.children[1].setAttribute('aria-pressed', String(pie)); }
    }

    // A sideways swipe (touch or mouse drag). Handled on the element itself and
    // not passed on, so a card that swipes for something else doesn't also react.
    function swipe(el, fn) {
        var x0 = null, y0 = 0;
        el.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; e.stopPropagation(); }, { passive: true });
        el.addEventListener('touchend', function (e) {
            e.stopPropagation();
            if (x0 === null) return;
            var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
            if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) fn();
        }, { passive: true });
        var mx = null;
        el.addEventListener('mousedown', function (e) { mx = e.clientX; e.stopPropagation(); });
        el.addEventListener('mouseup', function (e) { e.stopPropagation(); if (mx === null) return; var dx = e.clientX - mx; mx = null; if (Math.abs(dx) > 44) fn(); });
        el.addEventListener('mouseleave', function () { mx = null; });
    }

    function enhance(chart) {
        if (chart._vsw) return; chart._vsw = true;
        var rec = SHARE.map[chart.getAttribute('data-vsw')];
        if (!rec || items(rec).length < 2) return;            // nothing to split
        var sw = chart._vswSwitch = document.createElement('div');
        sw.className = 'vsw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Show as');
        sw.innerHTML = '<button type="button" class="on" aria-pressed="true">' + ICON_G + 'Graph</button><button type="button" aria-pressed="false">' + ICON_P + 'Pie</button>';
        var after = chart;   // the switch goes under the chart, its date row and its key
        while (after.nextElementSibling && /\b(vlc-x|vkey)\b/.test(after.nextElementSibling.className)) after = after.nextElementSibling;
        after.parentNode.insertBefore(sw, after.nextSibling);
        // Where the page keeps the date row outside the chart's holder, the key and
        // the switch go under that row, so the order is always: chart, dates, key, switch.
        var host = chart.parentNode, px = host.nextElementSibling, key = after !== chart && /\bvkey\b/.test(after.className) ? after : null;
        (host._vswExtras || []).forEach(function (el) { if (el.parentNode && el.parentNode !== host) el.parentNode.removeChild(el); });   // left by an earlier drawing
        if (px && px.classList.contains('lc-x')) {
            px.parentNode.insertBefore(sw, px.nextSibling);
            if (key) px.parentNode.insertBefore(key, sw);
        }
        host._vswExtras = [key, sw].filter(Boolean);
        chart._vswKey = key;
        sw.children[0].addEventListener('click', function () { setMode(chart, false); });
        sw.children[1].addEventListener('click', function () { setMode(chart, true); });
        swipe(chart, function () { setMode(chart, true); });
        styleFor(chart);   // settle the pie style now, in page order
    }
    // Calm set: a chart is drawn one way. The graph ⇄ pie switch (and its swipe) is
    // off — a trend over time read as a pie added a control without adding meaning.
    var SWITCH = false;
    function scan() { if (SWITCH) document.querySelectorAll('[data-vsw]').forEach(enhance); }
    var pending = false;
    function schedule() { if (pending) return; pending = true; setTimeout(function () { pending = false; scan(); }, 50); }
    function boot() { scan(); try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();


/* ------------------------------------------------------------------
   Touch a part: tapping (or hovering) a row of a pie's legend lights up
   that part in the drawing and dims the rest; tapping it again, or leaving,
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
   Pick a column. veroPick(chartEl, { n, at, draw }) makes a chart choosable:
   tapping a column (or the arrow keys) marks it and calls draw(index), so the
   figures under the chart can be that column's own. It opens on `at`
   (the newest one by default). Call it again after redrawing the chart.
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.veroPick = function (host, o) {
        if (!host || !o.n) return;
        var st = host._pick = { n: o.n, i: Math.max(0, Math.min(o.n - 1, o.at == null ? o.n - 1 : o.at)), draw: o.draw };
        host.setAttribute('data-pick', '');
        host.tabIndex = 0; host.setAttribute('aria-label', 'Chart. Choose a column to see its figures.'); host.setAttribute('role', 'group');
        if (!host._pickOn) {
            host._pickOn = true;
            host.addEventListener('click', function (e) {
                var c = e.target.closest('.vlc, .vbr'); if (!c || !host.contains(c)) return;
                var i = -1, x = e.clientX;
                if (c.classList.contains('vbr')) {
                    var best = 1e9;
                    [].forEach.call(c.querySelectorAll('.vbr-col'), function (k, j) { var r = k.getBoundingClientRect(), d = Math.abs((r.left + r.right) / 2 - x); if (d < best) { best = d; i = j; } });
                } else i = nearest(c, x);
                if (i >= 0) set(host, i);
            });
            host.addEventListener('keydown', function (e) {
                var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return;
                e.preventDefault(); set(host, host._pick.i + d);
            });
        }
        set(host, st.i);
    };
    window.veroPickAgain = function (host) { if (host && host._pick) set(host, host._pick.i); };   // same column, fresh figures
    function xsOf(c) { try { var d = JSON.parse(c.getAttribute('data-vlc')); return d.x || d.y.map(function (_, k) { return d.y.length < 2 ? 50 : k / (d.y.length - 1) * 100; }); } catch (e) { return []; } }
    function ysOf(c) { try { return JSON.parse(c.getAttribute('data-vlc')).y; } catch (e) { return []; } }
    function nearest(c, clientX) {
        var r = c.getBoundingClientRect(), f = (clientX - r.left) / r.width * 100, best = 1e9, i = -1;
        xsOf(c).forEach(function (x, k) { var d = Math.abs(x - f); if (d < best) { best = d; i = k; } });
        return i;
    }
    function set(host, i) {
        var st = host._pick; i = Math.max(0, Math.min(st.n - 1, i)); st.i = i;
        [].forEach.call(host.querySelectorAll('.is-pick'), function (x) { x.classList.remove('is-pick'); });
        var c = host.querySelector('.vlc'), b = host.querySelectorAll('.vbr-col'), d = host.querySelectorAll('.dmc'), k = host.querySelectorAll('.vlc-cap');
        var col = b.length ? b[i] : d.length ? d[i] : k.length ? k[i - 1] : null;   // the first period has no change bar
        if (col) col.classList.add('is-pick');
        if (c) {
            var m = c.querySelector('.vlc-pick'); if (!m) { m = document.createElement('i'); m.className = 'vlc-pick'; c.appendChild(m); }
            m.style.left = xsOf(c)[i] + '%'; m.style.setProperty('--y', ysOf(c)[i] + '%');
        }
        st.draw(i);
    }
})();

/* ------------------------------------------------------------------
   Goals: the straight meter of a goal card is drawn as a ring with its
   percent inside. The pages go on setting the bar's width as before.
------------------------------------------------------------------ */
(function () {
    'use strict';
    function ring(bar) {
        var m = bar.parentNode, card = bar.closest('.goal-card'), said = card.querySelector('.goal-slide-h span');
        bar.hidden = true;
        m.insertAdjacentHTML('beforeend', '<svg class="gr" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="46"/><circle class="gr-on" cx="52" cy="52" r="46" pathLength="100" transform="rotate(-90 52 52)"/></svg><b class="gr-n"></b>');
        var on = m.querySelector('.gr-on'), num = m.querySelector('.gr-n');
        function draw() {
            var p = Math.max(0, Math.min(100, parseFloat(bar.style.width) || 0));
            on.style.strokeDasharray = p + ' 101'; on.style.opacity = p ? 1 : 0;
            num.textContent = said && /%/.test(said.textContent) ? said.textContent : Math.round(p) + '%';
        }
        new MutationObserver(draw).observe(bar, { attributes: true, attributeFilter: ['style'] });
        draw();
    }
    function boot() { document.querySelectorAll('.goal-card .meter > span').forEach(ring); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
