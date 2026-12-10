/* ------------------------------------------------------------------
   moravchick — the events calendar (events page, home's What's on).
   Styles: assets/event-cal.css. Needs assets/events-data.js and
   assets/event-day.js (+ event-day.css) for the event sheet.

     var c = VeroEventCal(el, {
         selected: '2026-12-13',   // optional; today by default
         dayEl: otherEl,           // optional; where the chosen day's line goes (in el by default)
         onOpen: function (iso, events) {}   // optional; in place of the sheet
     });
     c.select(iso, open)   c.setQuery(words)   c.next() → the next day with something on
   A month (arrows for the others), a dot on each day with an event. Tapping a
   day with something on opens its event in a sheet from below; an empty day
   says so and links the next one. Colours follow .is-dark on el or any parent.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };

    // One sheet for the page: the chosen day's event(s) in full (assets/event-day.js).
    var sheet, dayView, onClose = [];
    function ensureSheet() {
        if (sheet) return sheet;
        sheet = document.createElement('div');
        sheet.className = 'ecal-sh'; sheet.setAttribute('aria-hidden', 'true');
        sheet.innerHTML = '<div class="ecal-sh-bg" data-close></div><div class="ecal-sh-p" role="dialog" aria-modal="true" aria-label="Event"><i class="ecal-sh-k"></i>' +
            '<button type="button" class="ecal-sh-x" data-close aria-label="Close">&times;</button><div class="ecal-sh-day"></div></div>';
        document.body.appendChild(sheet);
        dayView = window.VeroEventDay ? VeroEventDay(sheet.querySelector('.ecal-sh-day')) : null;
        sheet.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('open')) close(); });
        return sheet;
    }
    function open(ds) {
        ensureSheet(); if (!dayView) return;
        dayView.show(ds); sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
        sheet.querySelector('.ecal-sh-p').scrollTop = 0;
    }
    function close() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); onClose.forEach(function (f) { f(); }); }

    window.VeroEventCal = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var todayIso = E.iso(E.today());
        var sel = opts.selected || todayIso, view = E.parse(sel), q = '';
        el.classList.add('ecal');
        el.innerHTML = '<div class="ecal-mh"><h2 class="ecal-month"></h2><div class="ecal-arr"><button type="button" data-m="-1" aria-label="Earlier month">&lsaquo;</button><button type="button" data-m="1" aria-label="Later month">&rsaquo;</button></div></div>' +
            '<div class="ecal-dow" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
            '<div class="ecal-grid" role="group" aria-label="Days"></div>' + (opts.dayEl ? '' : '<div class="ecal-day" aria-live="polite"></div>');
        var grid = el.querySelector('.ecal-grid'), line = opts.dayEl || el.querySelector('.ecal-day');
        if (opts.dayEl) { line.classList.add('ecal-day'); line.setAttribute('aria-live', 'polite'); }

        function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
        function rel(ds) { var n = Math.round((E.parse(ds) - E.today()) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? 'in ' + n + ' days' : n === -1 ? 'yesterday' : -n + ' days ago'; }
        function label(ds) { var d = E.parse(ds); return E.DOWF[d.getDay()] + ' ' + d.getDate() + ' ' + E.MONF[d.getMonth()]; }
        function byDay() {
            var t = q.toLowerCase(), h = {};
            E.all().forEach(function (e) {
                if (t && [e.title, e.place, e.host, (E.TYPES[e.type] || {}).name].join(' ').toLowerCase().indexOf(t) < 0) return;
                (h[e.date] = h[e.date] || []).push(e);
            });
            return h;
        }
        function nextFrom(ds, h) { return Object.keys(h).filter(function (d) { return d > ds && d >= todayIso; }).sort()[0]; }

        function draw() {
            var h = byDay(), m = view.getMonth(), y = view.getFullYear();
            el.querySelector('.ecal-month').innerHTML = E.MONF[m] + '<small>' + y + '</small>';
            var first = new Date(y, m, 1), start = addDays(first, -first.getDay()), cells = [];
            for (var w = 0; w < 6; w++) {
                var ws = addDays(start, w * 7); if (w > 3 && ws.getMonth() !== m) break;
                for (var i = 0; i < 7; i++) {
                    var d = addDays(ws, i), ds = E.iso(d), n = (h[ds] || []).length;
                    cells.push('<button type="button" class="ecal-d' + (d.getMonth() !== m ? ' out' : '') + (ds < todayIso ? ' past' : '') + (ds === todayIso ? ' today' : '') + (n ? ' ev' : '') + (ds === sel ? ' on' : '') +
                        '" data-d="' + ds + '" aria-pressed="' + (ds === sel) + '" aria-label="' + esc(label(ds) + (n ? ', ' + n + (n > 1 ? ' events' : ' event') : '')) + '"><span>' + d.getDate() + '</span></button>');
                }
            }
            grid.innerHTML = cells.join('');
            var l = h[sel] || [], nd = nextFrom(sel, h);
            line.innerHTML = '<span class="ecal-dl">' + esc(label(sel)) + ' <em>· ' + rel(sel) + '</em></span>' +
                (l.length ? l.map(function (e) { return '<button type="button" data-open="' + e.date + '"><b>' + esc(e.title) + '</b><span>' + esc([e.time, e.place].filter(Boolean).join(' · ')) + ' &rarr;</span></button>'; }).join('')
                    : '<p>' + (q ? 'Nothing matching &ldquo;' + esc(q) + '&rdquo; on this day.' : 'Nothing on this day.') + (nd ? ' Next: <a data-go="' + nd + '">' + esc(label(nd)) + '</a>' : '') + '</p>');
            if (opts.onDraw) opts.onDraw();
        }
        function select(ds, openIt) {
            sel = ds; view = E.parse(ds); draw();
            var l = byDay()[ds] || [];
            if (openIt && l.length) { if (opts.onOpen) opts.onOpen(ds, l); else open(ds); }
        }
        grid.addEventListener('click', function (e) { var b = e.target.closest('.ecal-d'); if (b) select(b.dataset.d, true); });
        line.addEventListener('click', function (e) {
            var o = e.target.closest('[data-open]'), g = e.target.closest('[data-go]');
            if (o) { if (opts.onOpen) opts.onOpen(o.dataset.open, byDay()[o.dataset.open] || []); else open(o.dataset.open); } else if (g) select(g.dataset.go, true);
        });
        el.querySelector('.ecal-arr').addEventListener('click', function (e) {
            var b = e.target.closest('[data-m]'); if (!b) return;
            view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.m, 1); draw();
        });
        onClose.push(draw);   // "I'm going" may have changed in the sheet
        draw();
        return {
            select: select,
            setQuery: function (t) { q = String(t || '').trim(); draw(); },
            next: function () { return nextFrom(E.iso(addDays(E.today(), -1)), byDay()); },
            redraw: draw,
            get selected() { return sel; }
        };
    };
})();
