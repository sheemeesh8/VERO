/* ------------------------------------------------------------------
   moravchick — the days as a slider, three to a slide (home's What's on and
   the events page). Styles: assets/day-slider.css. Needs assets/events-data.js.

     var s = VeroDaySlider(el, {
         selected: '2026-12-13',     // optional; today by default
         days: 30,                   // optional; how many days from today
         onSelect: function (iso) {}
     });
   Each day: the weekday (Today for today), the date, the month, and the
   event's name on a day that has one. Swipe slide by slide; dots under it.
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.VeroDaySlider = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
        var todayIso = E.iso(E.today());
        var has = {}; E.all().forEach(function (e) { (has[e.date] = has[e.date] || []).push(e); });
        var n = opts.days || 42, days = [], t0 = E.today();
        for (var i = 0; i < n; i++) { var d = new Date(t0); d.setDate(t0.getDate() + i); days.push(d); }
        var last = E.iso(days[days.length - 1]);
        var sel = opts.selected && opts.selected >= todayIso && opts.selected <= last ? opts.selected : todayIso;

        el.classList.add('ds');
        var pages = [];
        for (var k = 0; k < days.length; k += 3) pages.push('<div class="ds-p">' + days.slice(k, k + 3).map(function (d) {
            var ds = E.iso(d), ev = has[ds];
            return '<button type="button" class="ds-d' + (ev ? ' ev' : '') + (ds === todayIso ? ' today' : '') + (ds === sel ? ' on' : '') + '" data-d="' + ds + '" aria-pressed="' + (ds === sel) + '"' +
                ' aria-label="' + esc(E.DOWF[d.getDay()] + ', ' + E.MONF[d.getMonth()] + ' ' + d.getDate() + (ev ? ', ' + ev[0].title : '')) + '">' +
                '<small>' + (ds === todayIso ? 'Today' : E.DOW[d.getDay()]) + '</small><b>' + d.getDate() + '</b><em>' + E.MON[d.getMonth()] + '</em>' +
                '<span>' + (ev ? esc(ev[0].title) + (ev.length > 1 ? ' +' + (ev.length - 1) : '') : 'Nothing on') + '</span></button>';
        }).join('') + '</div>');
        el.innerHTML = '<div class="ds-rail" role="group" aria-label="Days">' + pages.join('') + '</div>' +
            '<div class="ds-dots" aria-hidden="true">' + pages.map(function (x, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join('') + '</div>';
        var rail = el.querySelector('.ds-rail'), dots = el.querySelector('.ds-dots');
        function mark() {
            var p = Math.round(rail.scrollLeft / (rail.clientWidth || 1));
            [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === p); });
        }
        rail.addEventListener('scroll', mark, { passive: true });
        function choose(ds, silent) {
            sel = ds;
            [].forEach.call(rail.querySelectorAll('.ds-d'), function (x) { var on = x.getAttribute('data-d') === ds; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
            if (!silent && opts.onSelect) opts.onSelect(ds);
        }
        rail.addEventListener('click', function (ev) {
            var c = ev.target.closest('.ds-d[data-d]'); if (c) choose(c.getAttribute('data-d'));
        });
        // Open on the slide that holds the chosen day.
        var idx = Math.floor(Math.round((E.parse(sel) - E.parse(todayIso)) / 864e5) / 3);
        if (idx) requestAnimationFrame(function () { rail.scrollLeft = idx * rail.clientWidth; mark(); });
        function reveal(ds, smooth) {
            var k = Math.floor(Math.round((E.parse(ds) - E.parse(todayIso)) / 864e5) / 3);
            if (k >= 0) rail.scrollTo({ left: k * rail.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
        }
        return { select: function (ds) { choose(ds); reveal(ds, true); }, get selected() { return sel; } };
    };
})();
