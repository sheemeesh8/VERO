/* ------------------------------------------------------------------
   moravchick — two weeks in two rows of seven, no swiping (home's
   What's on and the events page). Needs assets/events-data.js.

     var strip = VeroWeekStrip(el, {
         selected: '2026-12-13',     // optional; today by default
         nav: true,                  // optional: arrows to step two weeks at a time
         onSelect: function (iso) {}
     });
   Today is ringed, days with an event are black, the chosen day is white
   with a ring, days gone by are faint and can't be chosen.
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.VeroWeekStrip = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var DAY = 864e5, todayIso = E.iso(E.today());
        var has = {}; E.all().forEach(function (e) { has[e.date] = 1; });
        var home = E.today(); home.setDate(home.getDate() - (home.getDay() + 6) % 7);   // this week's Monday
        var sel = opts.selected && /^\d{4}-\d{2}-\d{2}$/.test(opts.selected) && opts.selected >= todayIso ? opts.selected : todayIso;
        var off = 0;                                                                    // in steps of two weeks
        function startOf(k) { var d = new Date(home); d.setDate(home.getDate() + k * 14); return d; }
        function fit() { off = Math.max(0, Math.floor(Math.round((E.parse(sel) - home) / DAY) / 14)); }
        function range(a, b) { return a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + E.MON[a.getMonth()] : '') + ' – ' + b.getDate() + ' ' + E.MON[b.getMonth()]; }
        el.classList.add('hw');
        function render() {
            var s = startOf(off), days = [];
            for (var i = 0; i < 14; i++) { var d = new Date(s); d.setDate(s.getDate() + i); days.push(d); }
            var m1 = E.MONF[days[0].getMonth()], m2 = E.MONF[days[13].getMonth()];
            var title = m1 === m2 ? m1 : m1 + ' – ' + m2;
            var h = opts.nav
                ? '<div class="hw-head hw-nav"><button type="button" class="hw-prev" aria-label="Earlier"' + (off ? '' : ' disabled') + '><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><span>' + title + '</span><button type="button" class="hw-next" aria-label="Later"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div>'
                : '<div class="hw-head">' + title + '</div>';
            h += '<div class="hw-two">';
            ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (x) { h += '<span class="hw-h">' + x + '</span>'; });
            days.forEach(function (d, i) {
                if (i % 7 === 0) h += '<span class="hw-lbl">' + (off === 0 ? (i ? 'Next week' : 'This week') : range(days[i], days[i + 6])) + '</span>';
                var ds = E.iso(d), past = ds < todayIso;
                var cls = 'hw-c' + (past ? ' past' : '') + (has[ds] ? ' ev' : '') + (ds === todayIso ? ' today' : '') + (ds === sel ? ' on' : '');
                h += '<button type="button" class="' + cls + '" data-d="' + ds + '"' + (past ? ' disabled' : '') + ' aria-pressed="' + (ds === sel) + '" aria-label="' + E.DOWF[d.getDay()] + ', ' + E.MONF[d.getMonth()] + ' ' + d.getDate() + (has[ds] ? ', event' : '') + (ds === todayIso ? ', today' : '') + '">' + d.getDate() + '</button>';
            });
            el.innerHTML = h + '</div>';
        }
        function choose(ds) { sel = ds; render(); if (opts.onSelect) opts.onSelect(ds); }
        el.addEventListener('click', function (ev) {
            var c = ev.target.closest('.hw-c[data-d]');
            if (c) { if (!c.disabled) choose(c.getAttribute('data-d')); return; }
            if (ev.target.closest('.hw-prev') && off > 0) { off--; render(); }
            else if (ev.target.closest('.hw-next')) { off++; render(); }
        });
        fit(); render();
        return {
            select: function (ds) { sel = ds < todayIso ? todayIso : ds; fit(); render(); if (opts.onSelect) opts.onSelect(sel); },
            get selected() { return sel; }
        };
    };
})();
