/* ------------------------------------------------------------------
   moravchick — the events board (events page hero, home's What's on).
   Styles: assets/event-board.css. Needs assets/events-data.js.

     VeroEventBoard(el, {
         kicker: 'Markets · fairs · pop-ups',   // optional small line on top
         onPick: function (event) {}            // a card was tapped
     });
   On the dark fabric: hello, "Discover events near you", a search field, then
   the upcoming events as cards (photo, I'm-going heart, date, place, who's
   coming) half over the dark, and the categories as chips under them.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var IC = {
        search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
        heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
        cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
        pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>'
    };
    function firstName() {
        try {
            var p = JSON.parse(localStorage.getItem('vero_profile')) || {};
            var n = p.firstName || p.name || p.fullName || '';
            return String(n).trim().split(/\s+/)[0] || '';
        } catch (e) { return ''; }
    }

    window.VeroEventBoard = function (el, opts) {
        opts = opts || {};
        var E = window.veroEvents; if (!E || !el) return null;
        var type = '', q = '', name = firstName();
        var cats = Object.keys(E.TYPES);
        el.classList.add('eb');
        el.innerHTML =
            '<div class="eb-top">' +
                '<video class="eb-vid" src="assets/hero/whats-on.mp4?v=1" poster="assets/hero/whats-on.jpg?v=1" autoplay muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>' +
                '<div class="eb-in">' +
                    (opts.kicker ? '<p class="eb-kick">' + esc(opts.kicker) + '</p>' : '') +
                    '<p class="eb-hi">Hello' + (name ? ' ' + esc(name) : '') + '</p>' +
                    '<h2 class="eb-title">Discover events near you</h2>' +
                    '<label class="eb-search">' + IC.search + '<input type="search" placeholder="Find markets, fairs, pop-ups" aria-label="Find events" enterkeyhint="search"></label>' +
                    '<div class="eb-head"><h3>Upcoming events</h3><span class="eb-count"></span></div>' +
                '</div>' +
            '</div>' +
            '<div class="eb-rail" role="list"></div>' +
            '<div class="eb-head eb-head-light"><h3>Categories</h3></div>' +
            '<div class="eb-chips" role="group" aria-label="Categories">' +
                '<button type="button" class="eb-chip on" data-t="">All</button>' +
                cats.map(function (k) { return '<button type="button" class="eb-chip" data-t="' + k + '"><i style="background:' + E.TYPES[k].color + '"></i>' + esc(E.TYPES[k].plural) + '</button>'; }).join('') +
            '</div>';
        var rail = el.querySelector('.eb-rail'), input = el.querySelector('.eb-search input'), count = el.querySelector('.eb-count');

        function card(e) {
            var d = E.parse(e.date), going = E.isGoing(e.id), pic = E.hostPic(e), ppl = E.attendees(e).slice(0, 3);
            return '<article class="eb-card" role="listitem" data-id="' + esc(e.id) + '" tabindex="0" aria-label="' + esc(e.title + ', ' + E.DOWF[d.getDay()] + ' ' + d.getDate() + ' ' + E.MONF[d.getMonth()]) + '">' +
                '<div class="eb-pic"' + (pic ? ' style="background-image:url(\'' + esc(pic) + '\')"' : '') + '><span class="eb-type">' + esc((E.TYPES[e.type] || {}).name || 'Event') + '</span></div>' +
                '<button type="button" class="eb-heart' + (going ? ' on' : '') + '" aria-pressed="' + going + '" aria-label="I\'m going">' + IC.heart + '</button>' +
                '<h4>' + esc(e.title) + '</h4>' +
                '<div class="eb-row">' + IC.cal + '<span>' + E.DOW[d.getDay()] + ', ' + d.getDate() + ' ' + E.MON[d.getMonth()] + (e.time ? ' · ' + esc(e.time) : '') + '</span></div>' +
                '<div class="eb-row">' + IC.pin + '<span>' + esc(e.place || '') + '</span></div>' +
                '<div class="eb-ppl"><span class="eb-av">' + ppl.map(function (p, i) { return '<i class="c' + i + '">' + esc((p.name || '?').charAt(0)) + '</i>'; }).join('') +
                    '<i class="eb-n">+' + E.goingCount(e) + '</i></span><small>going</small></div>' +
            '</article>';
        }
        function render() {
            var t = q.toLowerCase();
            var list = E.upcoming().filter(function (e) {
                if (type && e.type !== type) return false;
                return !t || [e.title, e.place, e.host, (E.TYPES[e.type] || {}).name].join(' ').toLowerCase().indexOf(t) > -1;
            });
            count.textContent = list.length + (list.length === 1 ? ' event' : ' events');
            rail.innerHTML = list.length ? list.map(card).join('') : '<p class="eb-none">Nothing matches — try another word or category.</p>';
            rail.scrollLeft = 0;
        }
        input.addEventListener('input', function () { q = input.value.trim(); render(); });
        el.querySelector('.eb-chips').addEventListener('click', function (ev) {
            var c = ev.target.closest('.eb-chip'); if (!c) return;
            type = c.getAttribute('data-t');
            [].forEach.call(el.querySelectorAll('.eb-chip'), function (x) { x.classList.toggle('on', x === c); });
            render();
        });
        function pick(c) { var e = E.byId(c.getAttribute('data-id')); if (e && opts.onPick) opts.onPick(e); }
        rail.addEventListener('click', function (ev) {
            var h = ev.target.closest('.eb-heart');
            if (h) {
                var id = h.closest('.eb-card').getAttribute('data-id'), on = !E.isGoing(id);
                E.setGoing(id, on); h.classList.toggle('on', on); h.setAttribute('aria-pressed', on);
                var e = E.byId(id), n = h.closest('.eb-card').querySelector('.eb-n'); if (e && n) n.textContent = '+' + E.goingCount(e);
                return;
            }
            var c = ev.target.closest('.eb-card'); if (c) pick(c);
        });
        rail.addEventListener('keydown', function (ev) {
            if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList.contains('eb-card')) { ev.preventDefault(); pick(ev.target); }
        });
        render();
        return { refresh: render };
    };
})();
