/* ------------------------------------------------------------------
   moravchick — a piece's place as a small map card that opens (after
   "Expand Map" by @jatin-yadav05, 21st.dev, in plain JS). Closed: the
   place's name, and how far it is from you. A tap opens it over the rows
   under it: streets are drawn and the pin drops, and then the real map of
   the place fades in over the drawing (OpenStreetMap, drawn by Leaflet in
   assets/leaflet/), to drag and pinch. The address is looked up and the map
   fetched only when a card is opened; offline, the drawing stays.

     var card = veroPlaceMap(row, opts)      makes the card inside `row` ({ fixed: stays as it is told, onOpen })
     card.set({ place: 'Haifa', xy: [32.79, 34.98], away: '12 km away' }); card.open(true)
     veroPlaceXY('Haifa, Israel')            the coordinates of a known city, or null
     veroPlaceAway(xy, fn, ask)              fn('12 km away' or '') (ask: may ask the device where it is)
     veroPlaceWindow({ place: 'Haifa' })     the card, open, in a window of its own
     veroPlaceFull({ host, from, place, radius })  the real map as large as `host` (an event's card), opening from `from`

   Styles: assets/place-map.css.
------------------------------------------------------------------ */
(function () {
    'use strict';
    // name in English | in Hebrew | latitude, longitude (the city's centre)
    var CITIES = {};
    ('tel aviv,tel aviv yafo,tel aviv jaffa|תל אביב,תל אביב יפו|32.0853,34.7818;jerusalem|ירושלים|31.7683,35.2137;haifa|חיפה|32.794,34.9896;' +
     "modiin,modi'in,modiin maccabim reut|מודיעין,מודיעין מכבים רעות|31.8969,35.0104;ramat gan|רמת גן|32.0684,34.8248;herzliya,herzelia|הרצליה|32.1663,34.8436;" +
     'jaffa,yafo|יפו|32.0504,34.7506;netanya|נתניה|32.3215,34.8532;rishon lezion,rishon le zion|ראשון לציון|31.973,34.7925;petah tikva,petach tikva|פתח תקווה,פתח תקוה|32.0871,34.8878;' +
     "holon|חולון|32.0158,34.7874;beer sheva,be'er sheva,beersheba|באר שבע|31.253,34.7915;ashdod|אשדוד|31.8044,34.6553;ashkelon|אשקלון|31.6688,34.5743;rehovot|רחובות|31.8928,34.8113;" +
     "raanana,ra'anana|רעננה|32.1848,34.8713;kfar saba|כפר סבא|32.1858,34.9077;givatayim|גבעתיים|32.0722,34.8125;bat yam|בת ים|32.0231,34.7503;bnei brak|בני ברק|32.0807,34.8338;" +
     'hod hasharon|הוד השרון|32.1593,34.8932;ramat hasharon|רמת השרון|32.1461,34.8394;ness ziona,nes ziona|נס ציונה|31.9293,34.7987;lod|לוד|31.9516,34.8953;ramla|רמלה|31.9293,34.8656;' +
     "rosh haayin,rosh ha'ayin|ראש העין|32.0956,34.9566;hadera|חדרה|32.434,34.9196;caesarea|קיסריה|32.5,34.9;nahariya|נהריה|33.0059,35.0941;acre,akko|עכו|32.9281,35.0818;karmiel|כרמיאל|32.9171,35.295;" +
     'afula|עפולה|32.6091,35.2892;nazareth|נצרת|32.6996,35.3035;tiberias|טבריה|32.7959,35.5312;safed,tzfat|צפת|32.9646,35.496;kiryat shmona|קריית שמונה,קרית שמונה|33.2073,35.5695;' +
     'zichron yaakov|זכרון יעקב,זיכרון יעקב|32.5731,34.9535;beit shemesh,bet shemesh|בית שמש|31.7497,34.9886;kiryat gat|קריית גת,קרית גת|31.61,34.7642;dimona|דימונה|31.0691,35.0333;eilat|אילת|29.5577,34.9519;' +
     'london|לונדון|51.5074,-0.1278;paris|פריז|48.8566,2.3522;new york,new york city,nyc|ניו יורק|40.7128,-74.006;los angeles|לוס אנג׳לס|34.0522,-118.2437;san francisco|סן פרנסיסקו|37.7749,-122.4194;' +
     'milan,milano|מילאנו|45.4642,9.19;rome,roma|רומא|41.9028,12.4964;berlin|ברלין|52.52,13.405;amsterdam|אמסטרדם|52.3676,4.9041;barcelona|ברצלונה|41.3874,2.1686;madrid|מדריד|40.4168,-3.7038;' +
     'athens|אתונה|37.9838,23.7275;vienna|וינה|48.2082,16.3738;copenhagen|קופנהגן|55.6761,12.5683;lisbon|ליסבון|38.7223,-9.1393')
        .split(';').forEach(function (row) {
            var p = row.split('|'), xy = p[2].split(',').map(Number);
            (p[0] + ',' + p[1]).split(',').forEach(function (n) { CITIES[key(n)] = xy; });
        });
    function key(t) { return String(t || '').toLowerCase().replace(/[-\u2010-\u2014\u05be]/g, ' ').replace(/[\u2018\u2019\u05f3`]/g, "'").replace(/\s+/g, ' ').trim(); }
    window.veroPlaceXY = function (text) {
        var parts = String(text || '').split(/[,;|/·•\n]+/).map(key).filter(Boolean);
        for (var i = parts.length - 1; i >= 0; i--) if (CITIES[parts[i]]) return CITIES[parts[i]];      // "Dizengoff 50, Tel Aviv, Israel"
        return null;
    };
    function coords(xy) {
        return Math.abs(xy[0]).toFixed(4) + '\u00b0 ' + (xy[0] < 0 ? 'S' : 'N') + ', ' + Math.abs(xy[1]).toFixed(4) + '\u00b0 ' + (xy[1] < 0 ? 'W' : 'E');
    }

    function line(x1, y1, x2, y2, w, o, delay) {
        return '<line x1="' + x1 + '%" y1="' + y1 + '%" x2="' + x2 + '%" y2="' + y2 + '%" pathLength="1" stroke-width="' + w + '" style="--o:' + o + ';--d:' + delay.toFixed(2) + 's"/>';
    }
    function streets() {
        var s = line(0, 35, 100, 35, 4, .25, .1) + line(0, 65, 100, 65, 4, .25, .18) + line(30, 0, 30, 100, 3, .2, .26) + line(70, 0, 70, 100, 3, .2, .34);
        [20, 50, 80].forEach(function (y, i) { s += line(0, y, 100, y, 1.5, .1, .42 + i * .07); });
        [15, 45, 55, 85].forEach(function (x, i) { s += line(x, 0, x, 100, 1.5, .1, .48 + i * .07); });
        return '<svg class="pm-streets">' + s + '</svg>';
    }
    // left, top, width, height (in % of the card), how dark
    var HOUSES = [[10, 40, 15, 20, .3], [35, 15, 12, 15, .25], [75, 70, 18, 18, .28], [80, 20, 10, 25, .22], [5, 55, 8, 12, .2], [75, 8, 14, 10, .22]];
    function houses() {
        return HOUSES.map(function (h, i) {
            return '<i class="pm-house" style="left:' + h[0] + '%;top:' + h[1] + '%;width:' + h[2] + '%;height:' + h[3] + '%;--o:' + h[4] + ';--d:' + (.4 + i * .06).toFixed(2) + 's"></i>';
        }).join('');
    }
    var ICON = '<svg class="pm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg>';
    var PIN = '<svg class="pm-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>';

    // A tap anywhere else, or Escape, closes the cards that are open (a card in its own window stays).
    var down = null;            // where the press began: a drag of the map that ends outside is not a tap elsewhere
    function shutOthers(target) { [].forEach.call(document.querySelectorAll('.pm.is-open'), function (b) { if (b._shut && !b.contains(target) && !(down && b.contains(down))) b._shut(); }); }
    document.addEventListener('pointerdown', function (e) { down = e.target; }, true);
    document.addEventListener('click', function (e) { shutOthers(e.target); down = null; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { down = null; shutOthers(null); } });

    // The real spot of a written place (an address, a neighbourhood, a city): asked of OpenStreetMap's search
    // (Nominatim) when a map is opened, one question a second at most, and kept on the device so it is asked once.
    var GEO = 'vero_geo', asking = {}, turn = Promise.resolve();
    function kept() { try { return JSON.parse(localStorage.getItem(GEO)) || {}; } catch (e) { return {}; } }
    function known(place) { return kept()[key(place)] || null; }
    function find(place) {
        var k = key(place), have = known(place);
        if (!k || have) return Promise.resolve(have);
        if (asking[k]) return asking[k];
        function ask(q) {
            var limit = window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {};
            // a place in Israel is preferred (the viewbox is a preference, not a fence: abroad still answers)
            return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&viewbox=34.2,33.4,35.9,29.4&q=' + encodeURIComponent(q), limit)
                .then(function (r) { return r.ok ? r.json() : []; });
        }
        var one = turn.then(function () {
            // "Some Hall, Florentin, Tel Aviv": when the whole line is unknown, ask once more without its first part
            var rest = String(place).split(',').slice(1).join(',').trim();
            return ask(place).then(function (list) {
                if (list.length || !rest || CITIES[key(rest)]) return list;      // a bare city is already the fallback
                return new Promise(function (go) { setTimeout(go, 1100); }).then(function () { return ask(rest); });
            })
                .then(function (list) {
                    var p = list && list[0]; if (!p) return null;
                    var spot = { xy: [+p.lat, +p.lon], bb: (p.boundingbox || []).map(Number) }, all = kept();
                    all[k] = spot; try { localStorage.setItem(GEO, JSON.stringify(all)); } catch (e) {}
                    return spot;
                });
        }).catch(function () { return null; });
        turn = one.then(function () { return new Promise(function (go) { setTimeout(go, 1100); }); });
        asking[k] = one; one.then(function () { delete asking[k]; });
        return one;
    }
    // The map library, fetched the first time a card is opened.
    var BASE = ((document.currentScript || {}).src || 'assets/place-map.js').replace(/[^\/]*$/, ''), lib = null;
    function leaflet() {
        if (lib) return lib;
        function load(tag, attrs) {
            return new Promise(function (ok, no) {
                var el = document.createElement(tag);
                for (var a in attrs) el[a] = attrs[a];
                el.onload = ok; el.onerror = function () { el.remove(); no(); };
                document.head.appendChild(el);
            });
        }
        lib = Promise.all([load('link', { rel: 'stylesheet', href: BASE + 'leaflet/leaflet.css' }), load('script', { src: BASE + 'leaflet/leaflet.js' })])
            .then(function () { return window.L; }, function (e) { lib = null; throw e; });
        return lib;
    }
    // Where the viewer is: their device (once it has said), else the city on their profile.
    function viewer() {
        try { var here = JSON.parse(sessionStorage.getItem('vero_xy')); if (here) return here; } catch (e) {}
        try { var me = JSON.parse(localStorage.getItem('vero_profile')) || {}; return window.veroPlaceXY(me.city) || window.veroPlaceXY(me.location); } catch (e) { return null; }
    }

    // What is known of a place now: its spot (the looked-up one rather than the city's centre) and how far it is.
    function facts(data) {
        var spot = !(data.exact && data.xy) && data.place && known(data.place), xy = spot ? spot.xy : data.xy, from = viewer();
        return { xy: xy, away: spot && from ? km(from, xy) : data.away || '' };
    }
    function mapsHref(data) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(data.exact && data.xy ? data.xy.join(',') : data.place || ''); }
    // The real map of the place, drawn into `el` (already in the page, with its size). Resolves what was made, or
    // null when there is nowhere to point at; `onTile` is called once there is something to see.
    function mapInto(el, data, onTile) {
        return Promise.all([data.exact && data.xy ? { xy: data.xy } : find(data.place), leaflet()]).then(function (got) {
            var L = got[1], spot = got[0] || (data.xy ? { xy: data.xy } : null);
            if (!spot || !el.isConnected) return null;
            var map = L.map(el, { attributionControl: false, zoomControl: false, trackResize: false });
            L.control.attribution({ position: 'topleft', prefix: false }).addTo(map);
            var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
            var bb = spot.bb, near = 13;                        // an address close up, a whole city from higher
            if (bb && bb.length === 4) near = Math.max(11, Math.min(17, map.getBoundsZoom([[bb[0], bb[2]], [bb[1], bb[3]]])));
            var home = [spot.xy, data.exact && !bb ? 16 : near];
            map.setView(home[0], home[1], { animate: false });
            tiles.once('tileload', onTile);
            tiles.addTo(map);
            L.marker(spot.xy, { interactive: false, keyboard: false,
                icon: L.divIcon({ className: 'pm-mark', html: PIN.replace('pm-pin', 'pm-dot'), iconSize: [32, 32], iconAnchor: [16, 29] }) }).addTo(map);
            return { map: map, home: home };
        });
    }

    // The map as large as the card it is asked from (an event's popup or sheet), opening as a circle from the button.
    var full = null;
    function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    function shutFull(instant) {
        var f = full; if (!f) return; full = null;
        document.removeEventListener('keydown', f.key, true); window.removeEventListener('resize', f.fit);
        function gone() { if (f.map) f.map.remove(); f.box.remove(); }
        if (instant || !f.box.animate || calm()) return gone();
        f.box.style.pointerEvents = 'none';
        f.box.animate([{ clipPath: f.circle(f.far) }, { clipPath: f.circle(0) }], { duration: 380, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).onfinish = gone;
    }
    window.veroPlaceFull = function (o) {
        shutFull(true);
        var host = o.host, data = { place: o.place, xy: o.xy || window.veroPlaceXY(o.place), exact: !!o.xy, away: '' };
        var box = document.createElement('div');
        box.className = 'pm-full'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Location: ' + o.place);
        box.innerHTML = '<div class="pm-full-wait" aria-hidden="true">' + PIN.replace('pm-pin', 'pm-dot') + '</div><div class="pm-full-map"></div>' +
            '<button type="button" class="pm-full-x" aria-label="Close map">&times;</button>' +
            '<div class="pm-full-info"><span class="pm-full-label">Location</span><span class="pm-full-name" dir="auto"></span><span class="pm-full-xy"></span>' +
            '<a class="pm-full-open" target="_blank" rel="noopener">Open in Maps</a></div>';
        host.parentNode.appendChild(box);
        var $ = function (c) { return box.querySelector(c); };
        $('.pm-full-wait').style.paddingBottom = $('.pm-full-info').offsetHeight + 'px';      // where the map's pin will stand
        function fit() {                                        // exactly over the card
            var r = host.getBoundingClientRect();
            box.style.left = r.left + 'px'; box.style.top = r.top + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
            box.style.setProperty('border-radius', o.radius || getComputedStyle(host).borderRadius, 'important');
        }
        fit();
        var r = host.getBoundingClientRect(), b = (o.from || host).getBoundingClientRect();
        var x = b.left + b.width / 2 - r.left, y = b.top + b.height / 2 - r.top;
        var mine = full = { box: box, fit: fit, map: null, far: Math.ceil(Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))),
            circle: function (px) { return 'circle(' + px + 'px at ' + x + 'px ' + y + 'px)'; },
            key: function (e) { if (e.key === 'Escape') { e.stopImmediatePropagation(); shutFull(); } } };     // the map first, then what is under it
        document.addEventListener('keydown', mine.key, true); window.addEventListener('resize', fit);
        $('.pm-full-x').addEventListener('click', function (e) { e.stopPropagation(); shutFull(); });
        function paint() {
            var f = facts(data);
            $('.pm-full-name').textContent = data.place;
            $('.pm-full-xy').textContent = [f.xy ? coords(f.xy) : '', f.away].filter(Boolean).join(' \u00b7 ');
            $('.pm-full-open').href = mapsHref(data);
        }
        window.veroPlaceAway(data.xy, function (away) { data.away = away; paint(); }, true);
        if (box.animate && !calm()) {
            box.animate([{ clipPath: mine.circle(18) }, { clipPath: mine.circle(mine.far) }], { duration: 560, easing: 'cubic-bezier(.65,0,.15,1)' });
            $('.pm-full-info').animate([{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 0' }], { duration: 520, delay: 220, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        }
        mapInto($('.pm-full-map'), data, function () { box.classList.add('is-live'); }).then(function (made) {
            if (full !== mine) { if (made) made.map.remove(); return; }
            if (!made) return;
            mine.map = made.map;
            made.map.panBy([0, Math.round($('.pm-full-info').offsetHeight / 2)], { animate: false });      // the pin in the clear part
            paint();
        }, function () {});
    };
    window.veroPlaceFull.shut = shutFull;

    window.veroPlaceMap = function (row, opts) {
        opts = opts || {};
        row.classList.add('pm-row'); row.classList.remove('is-empty');
        row.innerHTML = '<div class="pm"><div class="pm-card">' +
            '<div class="pm-grid" aria-hidden="true"></div><div class="pm-map" aria-hidden="true">' + streets() + houses() + PIN + '<div class="pm-fade"></div></div>' +
            '<button class="pm-hit" type="button" aria-expanded="false"></button>' + ICON +
            '<span class="pm-away" hidden><i></i><b></b></span>' +
            '<div class="pm-text"><span class="pm-label">Location</span><span class="pm-name" dir="auto"></span><span class="pm-xy"></span><span class="pm-rule"></span></div>' +
            '<a class="pm-open" target="_blank" rel="noopener" tabindex="-1">Open in Maps</a></div></div>';
        var $ = function (c) { return row.querySelector(c); }, box = $('.pm'), card = $('.pm-card'), hit = $('.pm-hit'), link = $('.pm-open');
        var data = {}, map = null, home = null, wanted = 0, loading = false;
        // Its words: with the spot looked up, its own coordinates and distance rather than the city's.
        function paint() {
            var f = facts(data), xy = f.xy, away = f.away;
            $('.pm-name').textContent = data.place || '';
            $('.pm-xy').textContent = xy ? coords(xy) : '';
            $('.pm-away').hidden = !away; $('.pm-away b').textContent = away || '';
            link.href = mapsHref(data);
            hit.setAttribute('aria-label', 'Location: ' + data.place + (away ? ', ' + away : '') + '. Map');
        }
        // The real map, over the drawn one.
        function live() {
            var id = wanted;
            if (map) { map.invalidateSize(false); map.setView(home[0], home[1], { animate: false }); return; }
            if (!data.place || loading) return;
            loading = true;
            var el = document.createElement('div'); el.className = 'pm-live';
            card.insertBefore(el, hit);
            mapInto(el, data, function () { if (id === wanted) { box.classList.add('is-live'); level(); } }).then(function (made) {
                loading = false;
                if (id !== wanted) { if (made) made.map.remove(); el.remove(); if (box.classList.contains('is-open')) live(); return; }      // another place meanwhile
                if (!made) { el.remove(); return; }                  // nowhere to point at: the drawing stays
                map = made.map; home = made.home; paint();
            }, function () { loading = false; el.remove(); });
        }
        function drop() {
            wanted++; box.classList.remove('is-live');
            if (map) { map.remove(); map = null; }
            var el = $('.pm-live'); if (el) el.remove();
        }
        function open(yes) {
            box.classList.toggle('is-open', yes);
            hit.setAttribute('aria-expanded', yes ? 'true' : 'false');
            link.tabIndex = yes ? 0 : -1;
            if (yes) { level(); live(); if (opts.onOpen) opts.onOpen(); }
        }
        if (!opts.fixed) {
            hit.addEventListener('click', function () { open(!box.classList.contains('is-open')); });
            box._shut = function () { open(false); };
        }
        // The card leans a little toward the pointer (not over the real map: that stays flat under the finger).
        function lean(e) {
            if (box.classList.contains('is-live') && box.classList.contains('is-open')) return level();
            var r = box.getBoundingClientRect(), h = card.getBoundingClientRect().height, c = function (v) { return Math.max(-8, Math.min(8, v)); };
            card.style.setProperty('--rx', c(-(e.clientY - r.top - h / 2) * .16 * Math.min(1, 100 / h)).toFixed(2) + 'deg');
            card.style.setProperty('--ry', c((e.clientX - r.left - r.width / 2) * .05).toFixed(2) + 'deg');
            card.classList.add('is-lean');
        }
        function level() { card.classList.remove('is-lean'); }
        card.addEventListener('pointermove', lean); card.addEventListener('pointerdown', lean);
        ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (n) { card.addEventListener(n, function (e) { if (n !== 'pointerup' || e.pointerType !== 'mouse') level(); }); });
        var api = {
            open: open,
            set: function (o) {
                if (data.place !== undefined && data.place !== o.place) drop();
                data = o; paint();
                if (!map && box.classList.contains('is-open')) live();
            }
        };
        return (row._pm = api);
    };

    // How far a place is from the viewer: from their device (asked only when `ask`), else from the city on their profile.
    function km(a, b) {
        var r = function (x) { return x * Math.PI / 180; }, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]);
        var h = Math.pow(Math.sin(dLa / 2), 2) + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.pow(Math.sin(dLo / 2), 2);
        var d = 12742 * Math.asin(Math.sqrt(h));
        return d < 1 ? 'under 1 km away' : (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km away';
    }
    window.veroPlaceAway = function (xy, fn, ask) {
        var here = null; try { here = JSON.parse(sessionStorage.getItem('vero_xy')); } catch (e) {}
        var from = viewer();
        fn(xy && from ? km(from, xy) : '');
        if (ask && xy && !here && navigator.geolocation) navigator.geolocation.getCurrentPosition(function (pos) {
            var at = [pos.coords.latitude, pos.coords.longitude];
            try { sessionStorage.setItem('vero_xy', JSON.stringify(at)); } catch (e) {}
            fn(km(at, xy));
        }, function () {}, { maximumAge: 600000, timeout: 6000 });
    };

    // The same card in a window of its own, opening as it arrives: for a place that is written as a line of words.
    var win = null, winCard = null;
    function shutWindow() { if (win) { win.classList.remove('on'); winCard.open(false); } }
    window.veroPlaceWindow = function (o) {
        if (!win) {
            win = document.createElement('div'); win.className = 'pm-win';
            win.innerHTML = '<div class="pm-win-bg" data-pm-x></div><div class="pm-win-box" role="dialog" aria-modal="true" aria-label="Location">' +
                '<button type="button" class="pm-win-x" data-pm-x aria-label="Close">&times;</button><div class="pm-win-row"></div></div>';
            document.body.appendChild(win);
            winCard = window.veroPlaceMap(win.querySelector('.pm-win-row'), { fixed: true });
            win.addEventListener('click', function (e) { if (e.target.closest('[data-pm-x]')) shutWindow(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shutWindow(); });
        }
        var xy = o.xy || window.veroPlaceXY(o.place);
        winCard.open(false);
        window.veroPlaceAway(xy, function (away) { winCard.set({ place: o.place, xy: xy, exact: !!o.xy, away: away }); }, true);
        void win.offsetWidth; win.classList.add('on');
        setTimeout(function () { if (win.classList.contains('on')) winCard.open(true); }, 240);
    };
})();
