/* ------------------------------------------------------------------
   moravchick — the day under the calendar (styles: assets/event-day.css).
   Needs assets/events-data.js; collections.js for the host's pieces.

     var dayView = VeroEventDay(el);   // builds the day's line, card and slider in el
     dayView.show('2026-12-05');       // the chosen day: its event, or "No events on this day"
------------------------------------------------------------------ */
(function () {
    'use strict';
    window.VeroEventDay = function (el) {
        var E = window.veroEvents; if (!E || !el) return null;
        var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
        var TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        var IC = {
            plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
            cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
            pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/></svg>',
            more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/></svg>'
        };
        function circ(tag, attrs, on, icon, label) {
            return '<' + tag + ' class="ev-cb' + (on ? ' on' : '') + '" ' + attrs + '><span class="ev-cb-c">' + icon + '</span><span class="ev-cb-t">' + label + '</span></' + tag + '>';
        }
        var todayIso = E.iso(E.today());
        var day = todayIso, pick = 0, shown = '', shopTimer = 0;

        el.classList.add('evd', 'evd-h');   // evd-h: the day as circles (assets/event-day.css)
        el.setAttribute('data-no-motion', '');
        el.innerHTML =
            '<p class="cal-lead" hidden></p>' +
            '<p class="ev-none" hidden></p>' +
            '<div class="ev-slot" hidden>' +
                '<div class="ev-pick" role="group" aria-label="Events on this day" hidden></div>' +
                '<article class="ev-card" aria-live="polite"></article>' +
                // Who's coming, right under the card: round profile pictures, the name under each; a tap opens that seller's pieces.
                '<section class="ev-ppl" hidden><div class="ev-shop-head"><h2>Who’s coming</h2><span></span></div>' +
                    '<div class="ev-ppl-rail" role="list"></div><div class="ev-ppl-dots" aria-hidden="true"></div>' +
                    '<div class="ev-ppl-shop" hidden><div class="ev-shop-head"><h2></h2><button type="button" class="ev-ppl-x" data-ppl-close aria-label="Close">×</button></div><div class="ev-rail"></div></div>' +
                '</section>' +
                '<section class="ev-shop"><div class="ev-shop-head"><h2>From the host</h2><span></span></div><div class="ev-rail"></div></section>' +
            '</div>';
        var q = function (c) { return el.querySelector(c); };

        function relDay(ds) {
            var n = Math.round((E.parse(ds) - E.today()) / 864e5);
            return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 ? 'In ' + n + ' days' : '';
        }
        function dayLabel(ds) { var d = E.parse(ds); return E.DOWF[d.getDay()] + ', ' + E.MONF[d.getMonth()] + ' ' + d.getDate(); }

        // ---- The host's pieces: theirs first, then the closest others, ten in all ----
        function hostPieces(e) { return piecesOf(E.hostOf(e), e.own); }
        function piecesOf(host, yours, onlyTheirs) {
            var vc = window.veroCollections; if (!vc) return [];
            var all = vc.allProducts() || [];
            var own = all.filter(function (p) { return p.seller === host; });
            if (yours) {   // your shop: your own listings
                var mine = []; try { mine = JSON.parse(localStorage.getItem('vero_listings')) || []; } catch (x) {}
                var ids = {}; (Array.isArray(mine) ? mine : []).forEach(function (m) { if (m) ids[m.id] = 1; });
                own = all.filter(function (p) { return ids[p.id] || p.seller === host; });
            }
            if (onlyTheirs) return own.slice(0, 10);
            var art = own.length ? own.filter(function (p) { return p._raw && p._raw.type === 'art'; }).length * 2 >= own.length : false;
            var seen = {}; own.forEach(function (p) { seen[p.id] = 1; });
            var rest = all.filter(function (p) { return !seen[p.id] && (!!(p._raw && p._raw.type === 'art')) === art; })
                .sort(function (a, b) { return ((b._raw && b._raw.rating) || 0) - ((a._raw && a._raw.rating) || 0); });
            return own.concat(rest).slice(0, 10);
        }
        // A piece as on the home slider: the picture, then name, brand and price.
        function money(n) { return '₪' + Math.round(Number(n) || 0).toLocaleString('en-US'); }
        function pieceCard(vc, p, i) {
            var d = vc.discountOf(p._raw) || {};
            var img = p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="rc-emoji" aria-hidden="true">' + esc(p.icon || '🛍️') + '</span>';
            var price = d.onSale ? '<s>' + money(d.original) + '</s>' + money(d.price) : money(vc.toNum(p.price));
            var art = !!(p._raw && p._raw.type === 'art');
            var data = JSON.stringify({ name: p.name, price: vc.toNum(d.onSale ? d.price : (d.original || p.price)), icon: p.icon, cover: p.cover || '',
                category: p.category || '', seller: p.seller, rating: (p._raw && p._raw.rating) || 4.5, type: art ? 'art' : 'clothing' });
            return '<a class="rc in" style="--i:' + (i % 2) + '" href="product-showcase.html?product=' + esc(encodeURIComponent(data)) + '" title="' + esc(p.name) + '">' +
                '<div class="rc-img">' + img + '</div>' +
                '<div class="rc-name">' + esc(p.name) + '</div>' +
                '<div class="rc-brand">' + esc(p.seller) + '</div>' +
                '<div class="rc-price">' + price + '</div></a>';
        }
        function fillRail(rail, list) {
            var vc = window.veroCollections, pages = [];
            for (var i = 0; i < list.length; i += 2) pages.push('<div class="rp">' + pieceCard(vc, list[i], 0) + (list[i + 1] ? pieceCard(vc, list[i + 1], 1) : '') + '</div>');
            rail.innerHTML = pages.length ? pages.join('') : '<p class="ev-none">No pieces listed yet.</p>';
            rail.scrollLeft = 0;
        }
        function renderShop(e) {
            var list = hostPieces(e);
            q('.ev-shop > .ev-shop-head h2').textContent = 'From ' + E.hostOf(e);
            q('.ev-shop > .ev-shop-head span').textContent = list.length ? list.length + ' pieces' : '';
            fillRail(q('.ev-shop .ev-rail'), list);
        }

        // ---- Who's coming: the sellers who said they'd be there ----
        var people = [], openP = -1;
        function renderPeople(e) {
            people = E.attendees ? E.attendees(e).filter(function (a) { return a && a.name !== E.hostOf(e); }) : [];
            people.unshift({ name: E.hostOf(e), you: !!e.own, host: true });   // the host first, among the circles
            openP = -1;
            var box = q('.ev-ppl');
            box.hidden = !people.length;
            q('.ev-ppl > .ev-shop-head span').textContent = people.length > 1 ? (people.length - 1) + (people.length === 2 ? ' seller' : ' sellers') + ' + host' : 'host';
            var cells = people.map(function (a, i) {
                var pic = a.you ? E.hostPic({ own: true }) : E.hostPic({ host: a.name });
                return '<button type="button" class="ev-p" role="listitem" data-ppl="' + i + '" aria-pressed="false" style="--i:' + i + '">' +
                    '<span class="ev-av"' + (pic ? '' : ' style="' + avBg(a.name) + '"') + '>' +
                        (pic ? '<img src="' + esc(pic) + '" alt="" loading="lazy">' : esc(initials(a.name))) + '</span>' +
                    '<span class="ev-p-n">' + esc(a.you ? 'You' : a.name) + '</span>' + (a.host ? '<span class="ev-p-h">Host</span>' : '') + '</button>';
            });
            // Two sellers to a slide, snapping slide by slide; dots under it when there's more than one.
            var pages = [];
            for (var k = 0; k < cells.length; k += 2) pages.push('<div class="ev-pp">' + cells[k] + (cells[k + 1] || '') + '</div>');
            q('.ev-ppl-rail').innerHTML = pages.join('');
            q('.ev-ppl-dots').innerHTML = pages.length > 1 ? pages.map(function (x, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join('') : '';
            q('.ev-ppl-rail').scrollLeft = 0;
            q('.ev-ppl-shop').hidden = true;
        }
        function openPerson(i) {
            openP = openP === i ? -1 : i;
            [].forEach.call(el.querySelectorAll('.ev-p'), function (b, k) { b.classList.toggle('on', k === openP); b.setAttribute('aria-pressed', k === openP); });
            var panel = q('.ev-ppl-shop');
            if (openP < 0) { panel.hidden = true; return; }
            var a = people[openP];
            panel.querySelector('h2').textContent = 'From ' + (a.you ? E.hostOf({ own: true }) : a.name);
            fillRail(panel.querySelector('.ev-rail'), piecesOf(a.you ? E.hostOf({ own: true }) : a.name, !!a.you, true));
            panel.hidden = false;
            panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
        }

        // ---- The card ----
        function initials(n) { return String(n || '').replace(/&/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
        function avBg(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return 'background:hsl(' + (h % 360) + ' 12% 34%)'; }
        function renderCard(e, animate) {
            var card = q('.ev-card'), d = E.parse(e.date), t = E.TYPES[e.type] || {};
            var going = E.isGoing(e.id), n = E.goingCount(e), past = e.date < todayIso;
                        card.innerHTML =
                '<div class="ev-hero"><img src="' + esc(E.pic(e)) + '" alt=""></div>' +
                // The day as one big circle, as the event days in the strip above.
                '<div class="ev-day"><b>' + d.getDate() + '</b><span>' + E.MON[d.getMonth()] + ' · ' + E.DOW[d.getDay()] + '</span></div>' +
                '<div class="ev-k">' + esc(t.name || e.type) + (relDay(e.date) ? ' · ' + esc(relDay(e.date)) : '') + '</div>' +
                '<h2 class="ev-title"><a href="event.html?id=' + encodeURIComponent(e.id) + '">' + esc(e.title) + '</a></h2>' +
                '<div class="ev-meta">' + (e.time ? esc(e.time) : 'All day') + (e.place ? ' · ' + esc(e.place) : '') + '</div>' +
                (e.place ? '<div class="ev-place"></div>' : '') +
                (e.blurb ? '<p class="ev-blurb">' + esc(e.blurb) + '</p>' : '') +
                '<p class="ev-going"><b>' + n + '</b> going' + (going ? ' · including you' : e.own ? ' · your event' : '') + '</p>' +
                // The actions as circles too, a word under each.
                '<div class="ev-acts">' +
                    (e.own || past ? '' : circ('button', 'type="button" data-going="' + esc(e.id) + '" aria-pressed="' + going + '"', going, going ? TICK : IC.plus, 'Going')) +
                    (past ? '' : circ('button', 'type="button" data-ics="' + esc(e.id) + '"', false, IC.cal, 'Calendar')) +
                    (e.place ? circ('button', 'type="button" data-open-place', false, IC.pin, 'Map') : '') +
                    circ('a', 'href="event.html?id=' + encodeURIComponent(e.id) + '"', false, IC.more, 'More') +
                '</div>';
            if (animate) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }
            var row = card.querySelector('.ev-place');
            if (row && window.veroPlaceMap) placeCard(row, e.place);
        }
        // Where it is, as a map card that opens (assets/place-map.js), with the distance from the viewer.
        function placeCard(row, place) {
            var xy = veroPlaceXY(place);
            var card = veroPlaceMap(row, { onOpen: function () {
                setTimeout(function () { row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 500);      // once it has grown
                veroPlaceAway(xy, show, true);
            } });
            function show(away) { card.set({ place: place, xy: xy, away: away }); }
            veroPlaceAway(xy, show);
        }

        // ---- The chosen day: its event; on a day without one, the space stays empty
        // but for a line saying so ----
        function render() {
            var evs = E.on(day), slot = q('.ev-slot'), none = el.querySelector(':scope > .ev-none'), lead = q('.cal-lead');
            lead.hidden = false;
            lead.textContent = relDay(day) || dayLabel(day);
            if (!evs.length) {
                slot.hidden = true; shown = '';
                none.hidden = false; none.textContent = 'No events on this day';
                return;
            }
            none.hidden = true; slot.hidden = false;
            if (evs.length > 1) lead.textContent += ' · ' + evs.length + ' events';
            if (pick >= evs.length) pick = 0;
            var e = evs[pick], pk = q('.ev-pick');
            pk.hidden = evs.length < 2;
            pk.innerHTML = evs.length < 2 ? '' : evs.map(function (x, i) {
                return '<button type="button" class="' + (i === pick ? 'on' : '') + '" data-pick="' + i + '" aria-pressed="' + (i === pick) + '">' + esc(x.title) + '</button>';
            }).join('');
            var changed = shown !== e.id;
            renderCard(e, changed);
            if (changed) {
                shown = e.id;
                clearTimeout(shopTimer);
                shopTimer = setTimeout(function () { renderShop(e); renderPeople(e); }, 120);
            }
        }
        q('.ev-ppl-rail').addEventListener('scroll', function () {
            var r = this, n = Math.round(r.scrollLeft / (r.clientWidth || 1));
            [].forEach.call(el.querySelectorAll('.ev-ppl-dots i'), function (d, k) { d.classList.toggle('on', k === n); });
        }, { passive: true });
        el.addEventListener('click', function (ev) {
            var t;
            if (ev.target.closest('[data-open-place]')) {          // after this tap has passed: a tap elsewhere closes the card
                var row = el.querySelector('.ev-place');
                if (row && row._pm) setTimeout(function () { row._pm.open(true); }, 0);
                return;
            }
            if ((t = ev.target.closest('[data-ppl]'))) { openPerson(+t.getAttribute('data-ppl')); return; }
            if (ev.target.closest('[data-ppl-close]')) { openPerson(openP); return; }
            if ((t = ev.target.closest('[data-pick]'))) { pick = +t.getAttribute('data-pick'); render(); return; }
            if ((t = ev.target.closest('[data-going]'))) { var id = t.getAttribute('data-going'); E.setGoing(id, !E.isGoing(id)); render(); return; }
            if ((t = ev.target.closest('[data-ics]'))) { var x = E.byId(t.getAttribute('data-ics')); if (x) E.downloadIcs(x); }
        });
        return { show: function (ds) { if (ds !== day) pick = 0; day = ds; render(); } };
    };
})();
