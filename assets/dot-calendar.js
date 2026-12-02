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
        var digitSvg = '<svg class="dc-dg" viewBox="-1 0 62 100" aria-hidden="true">' +
            'abcdefg'.split('').map(function (k, i) { return '<polygon data-s="' + k + '" style="--k:' + i + '" points="' + SHAPE[k] + '"/>'; }).join('') + '</svg>';
        var shownDay = '';
        function setBig(n) {
            var big = q('.dc-big'), txt = pad(n);
            if (!big.querySelector('.dc-dg')) big.innerHTML = digitSvg + digitSvg;
            big.setAttribute('aria-label', String(n));
            [].forEach.call(big.querySelectorAll('.dc-dg'), function (svg, i) {
                var on = SEG[txt[i]];
                [].forEach.call(svg.querySelectorAll('polygon'), function (p) { p.classList.toggle('on', on.indexOf(p.getAttribute('data-s')) > -1); });
            });
            if (shownDay && shownDay !== txt) { big.classList.remove('tick'); void big.offsetWidth; big.classList.add('tick'); }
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
