/* ------------------------------------------------------------------
   moravchick — the dot calendar (styles: assets/dot-calendar.css).
   Needs assets/events-data.js (window.veroEvents).

     var cal = VeroDotCalendar(el, {
         selected: '2026-12-05',        // optional; today by default
         onSelect: function (iso) {}    // a day tapped, or a month turned to
     });
     cal.select('2026-12-10');          // choose a day (turns to its month)
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.VeroDotCalendar = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
        var pad = function (n) { return String(n).padStart(2, '0'); };
        var todayIso = E.iso(E.today());
        var first = E.today(); first.setDate(1);                  // no turning back past this month
        var has = {}; E.all().forEach(function (e) { has[e.date] = 1; });
        var day = opts.selected && /^\d{4}-\d{2}-\d{2}$/.test(opts.selected) ? opts.selected : todayIso;
        var view = new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, 1);
        if (view < first) view = new Date(first);

        el.classList.add('dc');
        el.innerHTML =
            '<b class="dc-big" role="img"></b>' +
            '<div class="dc-row"><div><span class="dc-month"></span><span class="dc-year"></span></div><span class="dc-dow"></span></div>' +
            '<div class="dc-nav">' +
                '<button type="button" class="dc-prev" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>' +
                '<button type="button" class="dc-next" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>' +
            '</div>' +
            '<div class="dc-grid" role="group" aria-label="Days"></div>' +
            '<div class="dc-key" aria-hidden="true"><span><i style="background:var(--dc-today)"></i>Today</span><span><i style="background:var(--dc-ink)"></i>Event</span><span><i style="background:var(--dc-free)"></i>Free</span></div>';
        var q = function (c) { return el.querySelector(c); };
        function label(ds) { var d = E.parse(ds); return E.DOWF[d.getDay()] + ', ' + E.MONF[d.getMonth()] + ' ' + d.getDate(); }

        // The day as on a digital clock: two seven-segment figures (01–31). A new day
        // switches its segments one after another, unlit ones staying faintly visible.
        var SEG = {   // a b c d e f g
            0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
        var H = function (y) { return '9,' + y + ' 14,' + (y - 5) + ' 46,' + (y - 5) + ' 51,' + y + ' 46,' + (y + 5) + ' 14,' + (y + 5); };
        var V = function (x, y1, y2) { return x + ',' + y1 + ' ' + (x + 5) + ',' + (y1 + 5) + ' ' + (x + 5) + ',' + (y2 - 5) + ' ' + x + ',' + y2 + ' ' + (x - 5) + ',' + (y2 - 5) + ' ' + (x - 5) + ',' + (y1 + 5); };
        var SHAPE = { a: H(6), b: V(54, 9, 47), c: V(54, 53, 91), d: H(94), e: V(6, 53, 91), f: V(6, 9, 47), g: H(50) };
        // Each figure: the seven slots as a faint ghost, and seven bars that move. On a
        // new day the lit bars slide and turn into the new figure's slots; bars that are
        // no longer needed fade out where they are, missing ones grow in place.
        var SLOT = { a: [30, 6, 0], g: [30, 50, 0], d: [30, 94, 0], b: [54, 28, 90], c: [54, 72, 90], f: [6, 28, 90], e: [6, 72, 90] };
        var BAR = '-21,0 -16,-5 16,-5 21,0 16,5 -16,5';
        var digitSvg = '<svg class="dc-dg" viewBox="-1 0 62 100" aria-hidden="true"><g class="dc-ghost">' +
            'abcdefg'.split('').map(function (k) { return '<polygon points="' + SHAPE[k] + '"/>'; }).join('') + '</g>' +
            [0, 1, 2, 3, 4, 5, 6].map(function () { return '<polygon class="dc-bar" points="' + BAR + '"/>'; }).join('') + '</svg>';
        var place = function (k) { var p = SLOT[k]; return 'translate(' + p[0] + 'px,' + p[1] + 'px) rotate(' + p[2] + 'deg) scaleX(' + (p[2] ? 38 / 42 : 1) + ')'; };
        var dist = function (x, y) { var p = SLOT[x], q = SLOT[y]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
        var states = [];   // per figure: the slot each bar sits in ('' = hidden)
        function morph(svg, i, want, instant) {
            var bars = [].slice.call(svg.querySelectorAll('.dc-bar')), cur = states[i] || ['', '', '', '', '', '', ''];
            var need = want.split(''), next = cur.slice();
            var free = [];
            cur.forEach(function (k, j) { if (k && need.indexOf(k) > -1) need.splice(need.indexOf(k), 1); else if (k) free.push(j); });
            // The missing slots: each takes the nearest lit bar that's no longer needed.
            need.slice().forEach(function (k) {
                if (!free.length) return;
                var best = 0; free.forEach(function (j, x) { if (dist(cur[j], k) < dist(cur[free[best]], k)) best = x; });
                next[free[best]] = k; free.splice(best, 1); need.splice(need.indexOf(k), 1);
            });
            free.forEach(function (j) { next[j] = ''; });
            need.forEach(function (k) { var j = next.indexOf(''); if (cur[j]) j = next.findIndex(function (x, y) { return !x && !cur[y]; }); if (j < 0) j = next.indexOf(''); next[j] = k; bars[j].dataset.grow = '1'; });
            bars.forEach(function (bar, j) {
                var k = next[j];
                bar.classList.toggle('instant', !!instant);
                if (bar.dataset.grow) {   // appears in place
                    delete bar.dataset.grow;
                    bar.classList.add('instant'); bar.style.transform = place(k).replace(/scaleX\(([\d.]+)\)/, 'scaleX(0)'); bar.style.opacity = 0;
                    void bar.getBoundingClientRect();
                    if (!instant) bar.classList.remove('instant');
                    bar.style.transform = place(k); bar.style.opacity = 1;
                } else if (k) { bar.style.transform = place(k); bar.style.opacity = 1; }
                else if (cur[j]) { bar.style.transform = place(cur[j]).replace(/scaleX\(([\d.]+)\)/, 'scaleX(0)'); bar.style.opacity = 0; }
                else { bar.style.opacity = 0; }
            });
            states[i] = next;
        }
        var shownDay = '';
        function setBig(n) {
            var big = q('.dc-big'), txt = pad(n);
            if (!big.querySelector('.dc-dg')) big.innerHTML = digitSvg + digitSvg;
            big.setAttribute('aria-label', String(n));
            var still = !shownDay || matchMedia('(prefers-reduced-motion: reduce)').matches;
            [].forEach.call(big.querySelectorAll('.dc-dg'), function (svg, i) { morph(svg, i, SEG[txt[i]], still); });
            shownDay = txt;
        }

        function render() {
            var d = E.parse(day);
            setBig(d.getDate());
            q('.dc-month').textContent = E.MONF[d.getMonth()];
            q('.dc-year').textContent = d.getFullYear();
            q('.dc-dow').textContent = E.DOW[d.getDay()];
            var y = view.getFullYear(), m = view.getMonth();
            var lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
            var tdow = (E.today().getDay() + 6) % 7, thisMonth = y === E.today().getFullYear() && m === E.today().getMonth();
            var html = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (h, i) { return '<span class="dc-h' + (thisMonth && i === tdow ? ' is-today' : '') + '" aria-hidden="true">' + h + '</span>'; }).join('');
            for (var b = 0; b < lead; b++) html += '<span class="dc-d blank"></span>';
            for (var i = 1; i <= n; i++) {
                var ds = y + '-' + pad(m + 1) + '-' + pad(i);
                var cls = 'dc-d' + (ds < todayIso ? ' past' : '') + (has[ds] ? ' has' : '') + (ds === todayIso ? ' today' : '') + (ds === day ? ' sel' : '');
                html += '<button type="button" class="' + cls + '" data-d="' + ds + '" aria-label="' + esc(label(ds)) + (has[ds] ? ', event' : '') + (ds === todayIso ? ', today' : '') + '" aria-pressed="' + (ds === day) + '"></button>';
            }
            q('.dc-grid').innerHTML = html;
            q('.dc-prev').disabled = y === first.getFullYear() && m === first.getMonth();
        }
        function choose(ds) { day = ds; render(); if (opts.onSelect) opts.onSelect(day); }
        q('.dc-grid').addEventListener('click', function (ev) {
            var c = ev.target.closest('.dc-d[data-d]'); if (c) choose(c.getAttribute('data-d'));
        });
        // Another month: its first day is chosen (today, in this month), so the large day,
        // the month and whatever follows the calendar belong to the month shown.
        function turn(k) {
            view.setMonth(view.getMonth() + k);
            var y = view.getFullYear(), m = view.getMonth();
            choose((y === first.getFullYear() && m === first.getMonth()) ? todayIso : y + '-' + pad(m + 1) + '-01');
        }
        q('.dc-prev').addEventListener('click', function () { turn(-1); });
        q('.dc-next').addEventListener('click', function () { turn(1); });
        render();
        return {
            select: function (ds) { view = new Date(+ds.slice(0, 4), +ds.slice(5, 7) - 1, 1); if (view < first) view = new Date(first); choose(ds); },
            get selected() { return day; }
        };
    };
})();
