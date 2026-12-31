/* ------------------------------------------------------------------
   moravchick — the events calendar (events page, home's What's on).
   Styles: assets/event-cal.css. Needs assets/events-data.js, assets/event-day.js
   (+ event-day.css) for the event sheet, and assets/page-slider.js (+ page-slider.css):
   the event cards are that slider's cards and move the same way (veroSlide).

     var c = VeroEventCal(el, {
         selected: '2026-12-13',   // optional; the next day with something on by default
         dayEl: otherEl,           // optional; where the chosen day's line goes (in el by default)
         onOpen: function (iso, events) {}   // optional; in place of the sheet (the tapped event first)
     });
     c.select(iso, open)   c.setQuery(words)   c.next() → the next day with something on
   The days are a wheel, as on the products page: the one in the middle is the
   chosen one, large over a short line; a day with an event is darker, with a dot under it.
   Under it every coming event as a tall photo, the middle one large. The two move
   together: turning the wheel brings that day's event, and swiping the events
   turns the wheel. A tap on the middle event opens it in a sheet from below; the
   arrows go to the event before and the one after.
   Colours follow .is-dark on el or any parent.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var S = null;                                                            // (veroSlide, once a calendar is made)
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

    // One sheet for the page: the chosen day's event(s) in full (assets/event-day.js).
    var sheet, dayView, onClose = [];
    var tapped = null, from = null, closing = null;                          // the card the sheet's photo flies from, and back to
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
        var panel = sheet.querySelector('.ecal-sh-p'), hero = sheet.querySelector('.ev-hero');
        from = tapped; tapped = null; closing = null;
        // From a card the photo zooms into the sheet's head (assets/card-zoom.js); otherwise the sheet slides up.
        sheet.classList.remove('closing', 'cz'); if (from && hero && window.veroZoom) sheet.classList.add('cz');
        sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
        panel.scrollTop = 0;
        if (sheet.classList.contains('cz')) veroZoom.open({ from: from, src: hero.firstChild.src, hero: hero, panel: panel, radius: '22px', shade: true });
        if (hero) { hero.classList.remove('in'); hero.style.setProperty('--d', sheet.classList.contains('cz') ? '.74s' : '.3s'); void hero.offsetWidth; hero.classList.add('in'); }   // the words, in a fade, after the photo
    }
    function close() {
        if (!sheet.classList.contains('open') || sheet.classList.contains('closing')) return;
        if (window.veroPlaceFull) veroPlaceFull.shut(true);
        var panel = sheet.querySelector('.ecal-sh-p'), hero = sheet.querySelector('.ev-hero'), mine = closing = {};
        var shut = function () { if (closing !== mine) return; closing = null; sheet.classList.remove('open', 'closing', 'cz'); sheet.setAttribute('aria-hidden', 'true'); };
        if (sheet.classList.contains('cz') && hero && veroZoom.close({ to: from, src: hero.firstChild.src, hero: hero, panel: panel, radius: '22px', shade: true }, shut)) sheet.classList.add('closing');
        else { sheet.classList.remove('cz'); shut(); }
        onClose.forEach(function (f) { f(); });
    }

    var chev = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };

    window.VeroEventCal = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; S = window.veroSlide; if (!E || !S || !el) return null;
        var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        var todayIso = E.iso(E.today()), q = '';
        function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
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
        el.innerHTML = '<div class="ecal-mh"><h2 class="ecal-month"></h2><div class="ecal-arr"><button type="button" data-w="-1" aria-label="The event before">' + chev(-1) + '</button><button type="button" data-w="1" aria-label="The next event">' + chev(1) + '</button></div></div>' +
            '<div class="ecal-wh" role="group" aria-label="Days"></div><i class="ecal-mk" aria-hidden="true"></i><div class="ecal-stage"><div class="ecal-cards pgs-rail" role="list" aria-label="Events"></div>' +
            '<div class="ecal-none-day"><div class="ecal-nd-line" aria-live="polite"><p class="ecal-nd-t">No events on this day</p><button type="button" class="ecal-nd-go"></button></div>' +
            '<button type="button" class="ecal-nx"><span class="ecal-nx-ph" data-cz-at="50% 18%"><img alt=""></span><span class="ecal-nx-tx"></span><span class="ecal-nx-go">View event</span></button>' +
            '<section class="ecal-up"><h3></h3><div></div></section>' +
            '<div class="ecal-host"><p>Nothing planned? Host your own event</p><a href="event-host.html">Host an event</a></div></div></div>' + (opts.dayEl ? '' : '<div class="ecal-day" aria-live="polite"></div>');
        var ndGo = el.querySelector('.ecal-nd-go'), nxCard = el.querySelector('.ecal-nx'), nxPic = nxCard.querySelector('img'), upBox = el.querySelector('.ecal-up'), ndKey = '';
        var wheel = el.querySelector('.ecal-wh'), rail = el.querySelector('.ecal-cards'), month = el.querySelector('.ecal-month'), arrows = el.querySelectorAll('.ecal-arr button'), line = opts.dayEl || el.querySelector('.ecal-day');
        if (opts.dayEl) { line.classList.add('ecal-day'); line.setAttribute('aria-live', 'polite'); }

        // ---- The wheel of days: from today (or the chosen day, when it is a past one) to a month after the last event ----
        var from, days = [], DW = 1;
        function build() {
            var last = E.all().reduce(function (m, e) { return e.date > m ? e.date : m; }, todayIso), h = '';
            if (sel > last) last = sel;
            from = E.parse(sel < todayIso ? sel : todayIso);
            var n = Math.min(500, Math.round((E.parse(last) - from) / 864e5) + 31);
            for (var i = 0; i < n; i++) {
                var d = addDays(from, i), ds = E.iso(d);
                h += '<button type="button" tabindex="-1" class="ecal-d' + (ds < todayIso ? ' past' : '') + '" data-d="' + ds + '"><b>' + d.getDate() + '</b><small>' + (ds === todayIso ? 'Today' : E.DOW[d.getDay()]) + '</small></button>';
            }
            wheel.innerHTML = h; days = [].slice.call(wheel.children); drawn = []; at0 = -1;
            DW = days[0].offsetWidth || DW;
        }
        function dayAt() { return Math.max(0, Math.min(days.length - 1, Math.round(wheel.scrollLeft / DW))); }      // (the wheel's ends are padded: day i is in the middle at i days' width)
        function nth(ds) { return Math.round((E.parse(ds) - from) / 864e5); }
        // The day in the middle is the largest; it is smaller and fainter the further it stands from there.
        var drawn = [], at0 = -1;
        function paint() {
            var x = wheel.scrollLeft / DW, i = Math.round(x), now = [];
            for (var k = Math.max(0, i - 4); k <= Math.min(days.length - 1, i + 4); k++) {
                var d = Math.min(1, Math.abs(k - x));
                days[k].style.transform = 'scale(' + (1 - d * .42).toFixed(3) + ')'; days[k].style.opacity = (1 - d * (days[k].classList.contains('ev') ? .25 : .55)).toFixed(3); now.push(k);
            }
            drawn.forEach(function (k) { if (now.indexOf(k) < 0 && days[k]) days[k].style.transform = days[k].style.opacity = ''; });
            drawn = now;
            i = dayAt(); if (i === at0) return;
            at0 = i; var t = addDays(from, i), m = E.MONF[t.getMonth()] + '<small>' + t.getFullYear() + '</small>';
            if (month.innerHTML !== m) month.innerHTML = m;
        }

        // ---- The event cards ----
        // The first time the cards are seen, the words on them come up in a fade, line by line, after the photos.
        function fadeWords() {
            items.forEach(function (c) { [].forEach.call(c.words.children, function (w, i) { if (w.animate) w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: 700 + i * 160, easing: 'ease', fill: 'backwards' }); }); });
        }
        var made = {}, items = [], anims = [], warm = false, drawnKey = '';
        function write(c, e) {
            var d = E.parse(e.date);
            c.words.innerHTML = (E.isGoing(e.id) ? '<i class="ecal-yes"><svg viewBox="0 0 24 24" role="img" aria-label="Going"><path d="M5 12.6l4.4 4.4L19 7.4"/></svg></i>' : '') + '<small>' + esc(E.DOWF[d.getDay()] + ' ' + d.getDate() + (e.time ? ' · ' + e.time : '')) + '</small><b>' + esc(e.title) + '</b><small>' + esc(e.place || '') + '</small>';
        }
        function card(e) {
            var c = made[e.id];
            if (!c) {
                var b = document.createElement('button'); b.type = 'button'; b.className = 'pgs-c ecal-card'; b.setAttribute('role', 'listitem');
                b.innerHTML = S.inner; c = made[e.id] = S.parts(b);
            }
            write(c, e);
            var src = E.pic(e); if (c.src !== src) { c.src = src; c.shown = false; }
            return c;
        }
        function load() { if (warm && nxPic.dataset.src) { nxPic.src = nxPic.dataset.src; nxPic.dataset.src = ''; } if (warm) items.forEach(function (c) { if (c.shown) return; c.shown = true; var u = c.src; S.show(c, u, function () { return c.src === u; }); }); }
        function cards() {
            items = list.map(card); load();
            var key = list.map(function (e) { return e.id; }).join('|') + (list.length ? '' : '/' + q);
            if (key === drawnKey) return;                                    // the same events: only their words may have changed
            drawnKey = key;
            rail.innerHTML = list.length ? '' : '<p class="ecal-none">' + (q ? 'Nothing matching &ldquo;' + esc(q) + '&rdquo;.' : 'Nothing on yet.') + '</p>';
            items.forEach(function (c, i) { c.el.dataset.i = i; rail.appendChild(c.el); });
            bind();
        }
        var CW = 1, GAP = 8, RW = 1, X0 = 0, tied = S.native;
        function bind() {
            anims.forEach(function (a) { a.cancel(); }); anims = [];
            if (!items.length) return;
            RW = rail.clientWidth || 1; CW = items[0].el.offsetWidth || 1; GAP = parseFloat(getComputedStyle(rail).columnGap) || 0; X0 = items[0].el.offsetLeft + CW / 2 - RW / 2;
            if (tied && rail.clientWidth) try { var F = S.frames(RW, CW, GAP); items.forEach(function (c) { anims = anims.concat(S.tie(c, F)); }); } catch (e) { anims.forEach(function (a) { a.cancel(); }); anims = []; tied = false; }
            still();
        }
        function still() { if (!tied) items.forEach(function (c, i) { S.set(c, i - (rail.scrollLeft - X0) / (CW + GAP)); }); }
        function place(i) { return X0 + i * (CW + GAP); }
        function front() { return Math.max(0, Math.min(list.length - 1, Math.round((rail.scrollLeft - X0) / (CW + GAP)))); }

        // ---- What is chosen ----
        function on(ds) { return list.filter(function (e) { return e.date === ds; }); }
        function beside(way) { var l = list.filter(function (e) { return way < 0 ? e.date < sel : e.date > sel; }); return l[way < 0 ? l.length - 1 : 0]; }
        function mark() {
            var h = {}; list.forEach(function (e) { h[e.date] = (h[e.date] || 0) + 1; });
            days.forEach(function (b) {
                var ds = b.dataset.d, n = h[ds] || 0;
                b.classList.toggle('ev', !!n); b.setAttribute('aria-pressed', ds === sel); b.classList.toggle('on', ds === sel); b.tabIndex = ds === sel ? 0 : -1;
                b.setAttribute('aria-label', label(ds) + (n ? ', ' + n + (n > 1 ? ' events' : ' event') : ''));
            });
            arrows[0].disabled = !beside(-1); arrows[1].disabled = !beside(1);
            var has = !!on(sel).length, none = !has && !!list.length, nx = beside(1), to = nx || beside(-1);
            el.classList.toggle('is-empty', none);                  // nothing on that day: say so where the cards were
            if (none) { ndGo.textContent = nx ? 'Go to the next event' : 'Go to the last event'; ndGo.dataset.go = to.date; emptyDay(to, nx); }
            line.innerHTML = has ? '<span class="ecal-dl">' + esc(label(sel)) + ' <em>· ' + rel(sel) + '</em></span>' : '';
            if (opts.onDraw) opts.onDraw();
        }

        // A day with nothing on: the next event as a wide card, the three after it in rows, and hosting your own.
        function emptyDay(e, ahead) {
            var rest = ahead ? list.slice(list.indexOf(e) + 1, list.indexOf(e) + 4) : [], week = E.iso(addDays(E.parse(sel), 7));
            var soon = rest.length && rest[rest.length - 1].date <= week, d = E.parse(e.date), key = [e.id, soon, rest.map(function (x) { return x.id; })].join('|');
            if (key === ndKey) return; ndKey = key;                // (the card stays the same element: its photo flies back into it)
            nxCard.dataset.id = e.id; nxPic.dataset.src = E.pic(e); load();
            nxCard.querySelector('.ecal-nx-tx').innerHTML = '<small>' + esc(E.DOWF[d.getDay()] + ' ' + d.getDate() + (e.time ? ' · ' + e.time : '')) + '</small><b>' + esc(e.title) + '</b><small>' + esc(e.place || '') + '</small>';
            upBox.hidden = !rest.length; upBox.firstChild.textContent = soon ? 'Upcoming this week' : 'Upcoming';
            upBox.lastChild.innerHTML = rest.map(function (x) { var t = E.parse(x.date); return '<button type="button" data-id="' + esc(x.id) + '"><span>' + esc(E.DOW[t.getDay()] + ' ' + t.getDate() + ' ' + E.MON[t.getMonth()]) + '</span><b>' + esc(x.title) + '</b></button>'; }).join('');
        }

        // ---- The events follow the wheel, the wheel follows the events ----
        // Each knows when it is the other that moves it (led), and then leaves the choice alone.
        function leader(box) {
            var t = 0, o = { led: false, start: function (ms) { o.led = true; clearTimeout(t); t = setTimeout(o.free, ms); }, free: function () { o.led = false; clearTimeout(t); } };
            ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(function (n) { box.addEventListener(n, o.free, { passive: true }); });
            box.addEventListener('scroll', function () { if (o.led) o.start(400); }, { passive: true });          // still on its way
            box.addEventListener('scrollend', function () { if (o.led) o.start(60); });                           // (its last step is drawn after this)
            return o;
        }
        var byRail = leader(wheel), byWheel = leader(rail), glide = S.glider(rail);
        function turn(now) {
            var x = nth(sel) * DW; if (Math.abs(wheel.scrollLeft - x) < 1) return paint();
            byRail.start(now ? 80 : 1200);
            if (now || reduce) { wheel.scrollTo({ left: x, behavior: 'instant' }); paint(); } else wheel.scrollTo({ left: x, behavior: 'smooth' });
        }
        var cur = 0;                                                         // the event in front: only another one in front changes the day
        function bring(i, now) {
            if (i < 0 || !list.length) return;
            cur = i; if (Math.abs(rail.scrollLeft - place(i)) < 2) return;
            byWheel.start(now ? 80 : 1200);
            if (now || reduce) { glide.jump(place(i)); still(); } else glide.to(place(i));
        }
        var raf = 0, settle = 0;
        wheel.addEventListener('scroll', function () {
            if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); });
            clearTimeout(settle); if (byRail.led) return;
            settle = setTimeout(function () { var ds = days[dayAt()].dataset.d; if (byRail.led || ds === sel) return; sel = ds; mark(); bring(cardOf(ds)); }, 140);
        }, { passive: true });
        var raf2 = 0;
        rail.addEventListener('scroll', function () {
            if (!raf2) raf2 = requestAnimationFrame(function () {
                raf2 = 0; still(); if (byWheel.led || !list.length) return;
                var i = front(); if (i === cur) return;
                cur = i; if (list[i].date === sel) return;
                sel = list[i].date; mark(); turn();
            });
        }, { passive: true });
        function cardOf(ds) { for (var i = 0; i < list.length; i++) if (list[i].date >= ds) return i; return list.length - 1; }

        function tell(ds, k) {
            var l = on(ds); if (!l.length) l = E.on(ds); if (!l.length) return;
            if (opts.onOpen) opts.onOpen(ds, k ? [l[k]].concat(l.filter(function (x, i) { return i !== k; })) : l); else open(ds, k);
        }
        function select(ds, openIt, now) {
            sel = ds;
            if (nth(ds) < 0 || nth(ds) >= days.length) { build(); now = true; }
            mark(); turn(now); bring(cardOf(ds), now);
            if (openIt) tell(ds, 0);
        }
        // Drawn anew ("I'm going" may have changed, or the search): the cards stay where they are.
        function draw() { list = coming(); byWheel.start(80); cards(); cur = front(); mark(); }

        wheel.addEventListener('click', function (e) {
            var b = e.target.closest('.ecal-d'); if (!b) return;
            tapped = null;
            if (b.dataset.d !== sel) select(b.dataset.d); else if (on(sel).length) tell(sel, 0);
        });
        wheel.addEventListener('keydown', function (e) {
            var k = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, b = k && days[nth(sel) + k]; if (!b) return;
            e.preventDefault(); select(b.dataset.d); b.focus({ preventScroll: true });
        });
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.ecal-card'); if (!c) return;
            var i = +c.dataset.i, v = list[i], mid = i === front(); sel = v.date; mark(); turn();
            if (mid) { tapped = c; tell(v.date, on(v.date).indexOf(v)); } else bring(i);   // one at the side comes to the middle first
        });
        ndGo.addEventListener('click', function () { select(ndGo.dataset.go); });
        el.querySelector('.ecal-none-day').addEventListener('click', function (e) {
            var b = e.target.closest('[data-id]'), v = b && E.byId(b.dataset.id); if (!v) return;
            tapped = b === nxCard ? b.firstChild : null; tell(v.date, on(v.date).map(function (x) { return x.id; }).indexOf(v.id));
        });
        el.querySelector('.ecal-arr').addEventListener('click', function (e) { var b = e.target.closest('[data-w]'), v = b && beside(+b.dataset.w); if (v) select(v.date); });
        onClose.push(draw);   // "I'm going" may have changed in the sheet

        build(); cards(); select(sel, false, true); paint();
        // The width is known once it is on the page, and changes when the screen turns.
        var w0 = wheel.clientWidth;
        var fit = function () { if (wheel.clientWidth === w0) return; w0 = wheel.clientWidth; if (!w0) return; DW = days[0].offsetWidth || DW; bind(); turn(true); bring(cardOf(sel), true); };
        if ('ResizeObserver' in window) new ResizeObserver(fit).observe(wheel); else window.addEventListener('resize', fit);
        // The photos are fetched when the calendar is a couple of screens away; the cards rise in the first time they are seen.
        if ('IntersectionObserver' in window) {
            var far = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { far.disconnect(); warm = true; load(); } }, { rootMargin: '1600px 0px' }); far.observe(el);
            if (!reduce && !window.__veroReturn) { var io = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; io.disconnect(); S.rise(items, front()); fadeWords(); }, { threshold: .22 }); io.observe(rail); }
        } else { warm = true; load(); }
        return {
            select: select,
            setQuery: function (t) { q = String(t || '').trim(); list = coming(); byWheel.start(200); cards(); select((list[0] || {}).date || sel, false, true); },
            next: function () { return (list.filter(function (e) { return e.date >= todayIso; })[0] || {}).date; },
            redraw: draw,
            get selected() { return sel; }
        };
    };
})();
