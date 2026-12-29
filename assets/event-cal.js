/* ------------------------------------------------------------------
   moravchick — the events calendar (events page, home's What's on).
   Styles: assets/event-cal.css. Needs assets/events-data.js and
   assets/event-day.js (+ event-day.css) for the event sheet.

     var c = VeroEventCal(el, {
         selected: '2026-12-13',   // optional; the next day with something on by default
         dayEl: otherEl,           // optional; where the chosen day's line goes (in el by default)
         onOpen: function (iso, events) {}   // optional; in place of the sheet (the tapped event first)
     });
     c.select(iso, open)   c.setQuery(words)   c.next() → the next day with something on
   A week as seven tall pills (swipe or the arrows for the others), a dot on
   each day with an event; under it every coming event as a large photo card.
   The two move together: a tap on a day brings its card, and swiping the cards
   moves the chosen day. A tap on a card opens the event in a sheet from below.
   Colours follow .is-dark on el or any parent.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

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
    function open(ds, k) {
        ensureSheet(); if (!dayView) return;
        dayView.show(ds);
        var b = k > 0 && sheet.querySelector('[data-pick="' + k + '"]'); if (b) b.click();      // the second event of that day
        sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
        sheet.querySelector('.ecal-sh-p').scrollTop = 0;
    }
    function close() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); onClose.forEach(function (f) { f(); }); }

    var chev = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };

    window.VeroEventCal = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        var todayIso = E.iso(E.today()), q = '';
        function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
        function weekOf(ds) { var d = E.parse(ds); return addDays(d, -d.getDay()); }
        function rel(ds) { var n = Math.round((E.parse(ds) - E.today()) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? 'in ' + n + ' days' : n === -1 ? 'yesterday' : -n + ' days ago'; }
        function label(ds) { var d = E.parse(ds); return E.DOWF[d.getDay()] + ' ' + d.getDate() + ' ' + E.MONF[d.getMonth()]; }

        // The coming events (those that match the search), in order; the chosen day's too when it is a past one.
        function coming() {
            var t = q.toLowerCase();
            return E.all().filter(function (e) {
                return (e.date >= todayIso || e.date === opts.selected) && (!t || [e.title, e.place, e.host, (E.TYPES[e.type] || {}).name].join(' ').toLowerCase().indexOf(t) > -1);
            });
        }
        var list = coming(), sel = opts.selected || (list[0] || {}).date || todayIso;

        el.classList.add('ecal');
        el.innerHTML = '<div class="ecal-mh"><h2 class="ecal-month"></h2><div class="ecal-arr"><button type="button" data-w="-1" aria-label="Earlier week">' + chev(-1) + '</button><button type="button" data-w="1" aria-label="Later week">' + chev(1) + '</button></div></div>' +
            '<div class="ecal-wk" role="group" aria-label="Days"></div><div class="ecal-cards" role="list" aria-label="Events"></div>' + (opts.dayEl ? '' : '<div class="ecal-day" aria-live="polite"></div>');
        var strip = el.querySelector('.ecal-wk'), rail = el.querySelector('.ecal-cards'), arrows = el.querySelectorAll('.ecal-arr button'), line = opts.dayEl || el.querySelector('.ecal-day');
        if (opts.dayEl) { line.classList.add('ecal-day'); line.setAttribute('aria-live', 'polite'); }

        // ---- The weeks: from this one to a few after the last event ----
        var from, weeks = 0;
        function build() {
            var last = E.all().reduce(function (m, e) { return e.date > m ? e.date : m; }, todayIso), h = '';
            if (sel > last) last = sel;
            from = weekOf(sel < todayIso ? sel : todayIso);
            weeks = Math.min(80, Math.round((weekOf(last) - from) / 6048e5) + 5);
            for (var w = 0; w < weeks; w++) {
                h += '<div class="ecal-w">';
                for (var i = 0; i < 7; i++) {
                    var d = addDays(from, w * 7 + i), ds = E.iso(d);
                    h += '<button type="button" class="ecal-d' + (ds < todayIso ? ' past' : ds === todayIso ? ' today' : '') + '" data-d="' + ds + '"><small>' + E.DOW[i] + '</small><b>' + d.getDate() + '</b></button>';
                }
                h += '</div>';
            }
            strip.innerHTML = h;
        }
        function cards() {
            rail.innerHTML = list.length ? list.map(function (e, i) {
                var d = E.parse(e.date);
                return '<button type="button" role="listitem" class="ecal-card" data-i="' + i + '"><img src="' + esc(E.pic(e)) + '" alt="" decoding="async"' + (i > 1 ? ' loading="lazy"' : '') + ' draggable="false">' +
                    (E.isGoing(e.id) ? '<i>Going</i>' : '') + '<span><small>' + esc(E.DOWF[d.getDay()] + ' ' + d.getDate() + (e.time ? ' · ' + e.time : '')) + '</small><b>' + esc(e.title) + '</b><small>' + esc(e.place || '') + '</small></span></button>';
            }).join('') : '<p class="ecal-none">' + (q ? 'Nothing matching &ldquo;' + esc(q) + '&rdquo;.' : 'Nothing on yet.') + '</p>';
        }

        // ---- What is chosen ----
        function on(ds) { return list.filter(function (e) { return e.date === ds; }); }
        function mark() {
            var h = {}; list.forEach(function (e) { h[e.date] = (h[e.date] || 0) + 1; });
            [].forEach.call(strip.querySelectorAll('.ecal-d'), function (b) {
                var ds = b.dataset.d, n = h[ds] || 0;
                b.classList.toggle('ev', !!n); b.classList.toggle('on', ds === sel); b.setAttribute('aria-pressed', ds === sel);
                b.setAttribute('aria-label', label(ds) + (n ? ', ' + n + (n > 1 ? ' events' : ' event') : ''));
            });
            var nd = list.filter(function (e) { return e.date > sel; })[0];
            line.innerHTML = on(sel).length ? '<span class="ecal-dl">' + esc(label(sel)) + ' <em>· ' + rel(sel) + '</em></span>'
                : list.length ? '<span class="ecal-dl"><em>Nothing on ' + esc(label(sel)) + '.</em>' + (nd ? ' Next: <a data-go="' + nd.date + '">' + esc(label(nd.date)) + '</a>' : '') + '</span>' : '';
            if (opts.onDraw) opts.onDraw();
        }

        // ---- The week in view ----
        function weekIn() { return Math.max(0, Math.min(weeks - 1, Math.round(strip.scrollLeft / (strip.clientWidth || 1)))); }
        function head(w) {
            var a = addDays(from, w * 7), s = E.parse(sel), d = weekOf(sel) - a === 0 ? s : addDays(a, 3);     // the chosen day's month when its week is in view
            el.querySelector('.ecal-month').innerHTML = E.MONF[d.getMonth()] + '<small>' + d.getFullYear() + '</small>';
            arrows[0].disabled = w <= 0; arrows[1].disabled = w >= weeks - 1;
        }
        function toWeek(w, still) { strip.scrollTo({ left: w * strip.clientWidth, behavior: still || reduce ? 'instant' : 'smooth' }); if (still) head(w); }
        function showSel(still) { toWeek(Math.round((weekOf(sel) - from) / 6048e5), still); }
        var raf = 0;
        strip.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; head(weekIn()); }); }, { passive: true });

        // ---- The cards follow the day, the day follows the cards ----
        var led = false, ledT = 0;                                       // the cards are being moved by a tap on a day
        function free() { led = false; clearTimeout(ledT); }
        function place(i) { var c = rail.children[i]; return c ? Math.min(c.offsetLeft - rail.children[0].offsetLeft, rail.scrollWidth - rail.clientWidth) : 0; }
        function toCard(i, still) {
            if (i < 0 || !list.length) return;
            if (Math.abs(rail.scrollLeft - place(i)) < 2) return;
            led = true; clearTimeout(ledT); ledT = setTimeout(free, still ? 80 : 1200);
            rail.scrollTo({ left: place(i), behavior: still || reduce ? 'instant' : 'smooth' });
        }
        function front() {                                               // the card in front; at the very end, the last one
            if (rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2 && list.length) return list.length - 1;
            var b = 0, bd = 1e9; for (var i = 0; i < list.length; i++) { var d = Math.abs(place(i) - rail.scrollLeft); if (d < bd - 1) { bd = d; b = i; } } return b;
        }
        ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(function (t) { rail.addEventListener(t, free, { passive: true }); });
        rail.addEventListener('scrollend', free);
        var raf2 = 0;
        rail.addEventListener('scroll', function () {
            if (led || raf2) return;
            raf2 = requestAnimationFrame(function () {
                raf2 = 0; if (led || !list.length) return;
                var ds = list[front()].date; if (ds === sel) return;
                sel = ds; mark(); showSel();
            });
        }, { passive: true });
        function cardOf(ds) { for (var i = 0; i < list.length; i++) if (list[i].date >= ds) return i; return list.length - 1; }

        function tell(ds, k) {
            var l = on(ds); if (!l.length) l = E.on(ds); if (!l.length) return;
            if (opts.onOpen) opts.onOpen(ds, k ? [l[k]].concat(l.filter(function (x, i) { return i !== k; })) : l); else open(ds, k);
        }
        function select(ds, openIt, still) {
            sel = ds;
            var last = E.iso(addDays(from, weeks * 7 - 1)); if (ds < E.iso(from) || ds > last) build();
            mark(); showSel(still); toCard(cardOf(ds), still);
            if (openIt) tell(ds, 0);
        }
        // Drawn anew ("I'm going" may have changed, or the search): the cards stay where they are.
        function draw() { list = coming(); var x = rail.scrollLeft; led = true; clearTimeout(ledT); ledT = setTimeout(free, 80); cards(); rail.scrollLeft = x; mark(); head(weekIn()); }

        strip.addEventListener('click', function (e) { var b = e.target.closest('.ecal-d'); if (b) select(b.dataset.d); });
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.ecal-card'); if (!c) return;
            var i = +c.dataset.i, v = list[i]; sel = v.date; mark(); showSel(); toCard(i);
            tell(v.date, on(v.date).indexOf(v));
        });
        line.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) select(g.dataset.go); });
        el.querySelector('.ecal-arr').addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) toWeek(Math.max(0, Math.min(weeks - 1, weekIn() + +b.dataset.w))); });
        onClose.push(draw);   // "I'm going" may have changed in the sheet

        build(); cards(); select(sel, false, true);
        // The width is known once it is on the page, and changes when the screen turns.
        var w0 = strip.clientWidth;
        var fit = function () { if (strip.clientWidth === w0) return; w0 = strip.clientWidth; if (w0) { showSel(true); toCard(cardOf(sel), true); } };
        if ('ResizeObserver' in window) new ResizeObserver(fit).observe(strip); else window.addEventListener('resize', fit);
        return {
            select: select,
            setQuery: function (t) { q = String(t || '').trim(); list = coming(); cards(); select((list[0] || {}).date || sel); },
            next: function () { return (list.filter(function (e) { return e.date >= todayIso; })[0] || {}).date; },
            redraw: draw,
            get selected() { return sel; }
        };
    };
})();
