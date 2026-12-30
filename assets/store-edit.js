/* ------------------------------------------------------------------
   store-edit.html — edit the shop's page. Everything saves as it is
   changed, to the keys the shop page and the seller area already read:
     vero_seller_profile   name, username, about, location, links, break
     vero_store_config     cover, opening hours
     vero_store_blocks / vero_store_layout   the parts of the page and
                           their order (assets/store-layout.js)
   Each save reads the record again first, so another open page of the
   seller's never has its changes written over.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var L = window.veroStoreLayout, $ = function (id) { return document.getElementById(id); };
    var read = function (k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
    var host = document.documentElement.classList.contains('ph-embedded') ? window.parent : window;   // inside the seller area: links open in its place
    var go = function (u) { flush(); host.location.href = u; };
    var PROFILE = 'vero_seller_profile', CONFIG = 'vero_store_config';
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var P = {   // the drawings, 24 × 24
        grip: '<path d="M5 9h14M5 15h14"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
        shut: '<path d="M4 4l16 16M9.900 5.800A9.700 9.700 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 7.600C3.700 9.300 2.500 12 2.500 12S6 18.500 12 18.500a9.300 9.300 0 0 0 4-.9M9.900 9.900a2.800 2.800 0 0 0 4.100 4.100"/>',
        up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
        photo: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.500" r="3.200"/><path d="M8.500 6l1-2h5l1 2"/>', plus: '<path d="M12 5v14M5 12h14"/>',
        cal: '<rect x="3.500" y="5" width="17" height="15" rx="2"/><path d="M3.500 10h17M8 3v4M16 3v4"/>'
    };
    var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };

    // ---------- The shop's pieces ----------
    var cover = function (p) { var ph = p.photos || {}; return p.processed_cover || p.cover || ph.cover || ph.detail || ''; };
    var items = (read('vero_listings', []) || []).filter(function (p) { return p && (p.status === 'active' || p.status == null) && (p.owner || 'store') === 'store'; }).map(function (p) {
        var name = p.name || p.title || 'Item', ty = p.itemType || p.type || (p.category && !/^(clothing|art)$/i.test(p.category) ? p.category : '') || '';
        return { key: String(p.id || p.listingId || name), name: name, img: cover(p), type: String(ty).trim(), up: !!(p.promoted || p.pushed || p.boosted) };
    });
    var piece = function (k) { return items.filter(function (p) { return p.key === k; })[0]; };
    var types = items.map(function (p) { return p.type; }).filter(function (t, i, a) { return t && a.indexOf(t) === i; });
    var GENDERS = [['all', 'All', 'women-editorial.jpg'], ['women', 'Women', 'women-dress.jpg?v=20261227a'], ['men', 'Men', 'men-blazer.jpg?v=20261227a'], ['unisex', 'Unisex', 'unisex-tee.jpg?v=20261227a'], ['kids', 'Kids', 'kids-sweater.jpg?v=20261227a']];
    function slides() {
        var c = read('vero_store_slides', {}), hid = c.hidden || {}, im = c.images || {}, lb = c.labels || {};
        return GENDERS.filter(function (g) { return !hid[g[0]]; }).map(function (g) { return { id: g[0], name: String(lb[g[0]] || '').trim() || g[1], img: im[g[0]] || 'assets/hero/' + g[2] }; });
    }
    function booths() {
        var m = read('vero_event_booths', {}) || {}, d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
        var now = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
        return Object.keys(m).map(function (k) { return m[k]; }).filter(function (e) { return e && e.date >= now; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 4);
    }
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); };

    // ---------- Saving ----------
    var okT, wait = {}, sayT, onUndo;
    function saved(ok) {
        if (ok === false) return say('There isn’t room on this phone for more. Remove a part and try again.');
        var o = $('seOk'); o.classList.add('on'); clearTimeout(okT); okT = setTimeout(function () { o.classList.remove('on'); }, 1100);
    }
    // Typing is saved a moment after the last letter, and at once when the page is left.
    function soon(k, fn) { if (wait[k]) clearTimeout(wait[k].t); wait[k] = { fn: fn, t: setTimeout(function () { delete wait[k]; fn(); }, 260) }; }
    function flush() { Object.keys(wait).forEach(function (k) { var w = wait[k]; clearTimeout(w.t); delete wait[k]; w.fn(); }); }
    function patch(key, fn) {
        var o = read(key, {}); if (!o || typeof o !== 'object') o = {};
        fn(o);
        var ok = true; try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) { ok = false; }
        saved(ok);
    }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    function say(text, undo) {
        var s = $('seSay'); s.firstElementChild.textContent = text; s.lastElementChild.hidden = !undo; onUndo = undo;
        s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(function () { s.classList.remove('on'); onUndo = null; }, undo ? 5200 : 3200);
    }
    $('seSay').lastElementChild.addEventListener('click', function () { var u = onUndo; onUndo = null; $('seSay').classList.remove('on'); if (u) u(); });

    // ---------- The small phone ----------
    // It hears the changes to the parts by itself (storage events); what stands on the
    // cover is drawn once, so for that a new copy takes its place.
    var fr = $('seScr').querySelector('iframe'), SHOP = 'buyer-profile.html?for=seller&preview=1', spot = 'top', newT;
    function fitPhone() { $('seScr').style.setProperty('--k', ($('seScr').clientWidth / 390).toFixed(4)); }
    function show(id, now) {
        spot = id;
        setTimeout(function () { try { fr.contentWindow.veroShowSection(id); } catch (e) {} }, now ? 0 : 160);
    }
    function redraw() {
        clearTimeout(newT);
        newT = setTimeout(function () { veroFrameSwap(fr, SHOP + '&_ts=' + Date.now(), function (n) { fr = n; n.setAttribute('aria-hidden', 'true'); n.tabIndex = -1; show(spot, true); }); }, 500);
    }
    fitPhone(); window.addEventListener('resize', fitPhone);
    fr.src = SHOP;
    $('sePhone').addEventListener('click', function () { go('buyer-profile.html?for=seller'); });

    // ---------- What stands on the cover ----------
    var NETS = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['pinterest', 'Pinterest'], ['twitter', 'X'], ['website', 'Website']];
    var NIC = {
        instagram: '<rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><circle cx="12" cy="12" r="4"/><circle cx="16.800" cy="7.200" r=".6"/>', tiktok: '<path d="M14 3.500v11.300a3.700 3.700 0 1 1-3.700-3.700M14 3.500c.4 2.700 2.200 4.500 5 4.800"/>',
        whatsapp: '<path d="M4 20l1.200-4A8.200 8.200 0 1 1 8.300 19z"/><path d="M9 8.500c0 4 2.500 6.500 6.500 6.500v-2l-2-.7-1 1a6 6 0 0 1-2.300-2.300l1-1L10.500 8z"/>', facebook: '<path d="M14 21v-8h2.800l.5-3.300H14V7.800c0-1 .5-1.700 1.700-1.700h1.700V3.300c-3.700-.6-6.400.5-6.400 4.300v2.100H8.200V13H11v8"/>',
        youtube: '<rect x="2.500" y="5.500" width="19" height="13" rx="4"/><path d="M10 9.300v5.400l4.700-2.700z"/>', pinterest: '<circle cx="12" cy="12" r="8.700"/><path d="M10 19.500l2.200-9M9.300 13.300c-1.500-3.300.9-5.500 3.200-5.300 2.800.2 3.700 3 2.300 5.400-1 1.700-3 1.700-3.600.3"/>',
        twitter: '<path d="M4.500 4.500l15 15M19 4.500l-14.500 15"/>', website: '<circle cx="12" cy="12" r="8.700"/><path d="M3.300 12h17.400M12 3.300c2.500 2.500 3.700 5.400 3.700 8.700s-1.200 6.200-3.700 8.700c-2.500-2.500-3.700-5.400-3.700-8.700s1.200-6.200 3.700-8.700z"/>'
    };
    var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    function quick() {
        var p = read(PROFILE, {}), c = read(CONFIG, {}), h = (c.hours || {})[new Date().getDay()], any = Object.keys(c.hours || {}).some(function (d) { return c.hours[d]; });
        var on = NETS.filter(function (n) { return (p.socials || {})[n[0]] && (p.show || {})[n[0]] !== false; });
        var row = function (id, b, s) { return '<button type="button" class="se-q" data-q="' + id + '"><b>' + b + '</b><small>' + esc(s) + '</small></button>'; };
        $('seQuick').innerHTML = row('cover', 'Cover', c.hero ? 'Your photo' : 'Add a photo') + row('about', 'Details', p.name || 'Name, about, location') +
            row('hours', 'Hours', !any ? 'Not set' : h ? 'Today ' + h.open + '–' + h.close : 'Closed today') + row('links', 'Links', on.length ? on.map(function (n) { return n[1]; }).join(', ') : 'None yet') +
            '<div class="se-q"><b>On a break</b><small>' + (p.vacation ? 'Buyers see it' : 'Off') + '</small><label class="sw"><input type="checkbox" id="seBreak" aria-label="On a break"' + (p.vacation ? ' checked' : '') + '><i></i></label></div>';
    }
    $('seQuick').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) QUICK[b.dataset.q](); });
    $('seQuick').addEventListener('change', function (e) {
        if (e.target.id !== 'seBreak') return;
        var on = e.target.checked;
        patch(PROFILE, function (p) { p.vacation = on; });
        e.target.closest('.se-q').querySelector('small').textContent = on ? 'Buyers see it' : 'Off';
        spot = 'top'; redraw();
    });

    // ---------- The parts, as a list ----------
    var bg = function (u) { return u ? ' style="background-image:url(&quot;' + esc(u) + '&quot;)"' : ''; };
    // A picture kept on the phone is looked up after the row is drawn.
    var bgOf = function (v) { var u = L.known(v); return u ? bg(u) : v ? ' data-pic="' + esc(v) + '"' : ''; };
    function pics(el) { [].forEach.call(el.querySelectorAll('[data-pic]'), function (x) { L.pic(x.dataset.pic).then(function (u) { if (u) x.style.backgroundImage = 'url("' + u + '")'; }); }); }
    var KIND = { events: 'Events', 'new': 'New in', gender: 'Slides', grid: 'All pieces', banner: 'Banner', slider: 'Slider', text: 'Text', pieces: 'Chosen pieces' };
    var firstOf = function (b, f) { var s = (b.slides || []).filter(function (x) { return x[f]; })[0]; return s ? s[f] : ''; };
    function look(s) {   // → [picture, line under the name]
        var b = s.block, two = function (list, n) { return '<span class="se-th is-' + n + '">' + list.slice(0, n).map(function (u) { return '<em' + bg(u) + '></em>'; }).join('') + '</span>'; };
        var imgs = items.map(function (p) { return p.img; }).filter(Boolean);
        if (s.kind === 'events') {
            var e = booths(), d = e[0] && e[0].date.split('-');
            return ['<span class="se-th">' + (d ? '<i>' + +d[2] + '<small>' + MON[+d[1] - 1] + '</small></i>' : svg(P.cal)) + '</span>', e.length ? many(e.length, 'event') + ' coming up' : 'Shows once you join an event'];
        }
        if (s.kind === 'new') {
            var up = items.filter(function (p) { return p.up; });
            return [two((up.length ? up : items).map(function (p) { return p.img; }).filter(Boolean), 2), up.length ? many(up.length, 'promoted piece') : 'Your newest pieces'];
        }
        if (s.kind === 'gender') { var g = slides(); return ['<span class="se-th"' + bg((g[1] || g[0] || {}).img) + '></span>', g.map(function (x) { return x.name; }).join(', ') || 'No slides left']; }
        if (s.kind === 'grid') return [two(imgs, 4), many(items.length, 'piece')];
        if (s.kind === 'text') return ['<span class="se-th"><i>Aa</i></span>', b.title || b.text || 'Empty'];
        if (s.kind === 'pieces') { var own = (b.items || []).map(piece).filter(Boolean); return [two(own.map(function (p) { return p.img; }), own.length > 1 ? 2 : 1).replace('is-1"', '"' + bg(own[0] && own[0].img)), (b.title ? b.title + ' · ' : '') + many(own.length, 'piece')]; }
        var im = firstOf(b, 'img');
        return ['<span class="se-th' + (im ? '' : ' is-dark') + '"' + bgOf(im) + '>' + (im ? '' : '<i>' + esc((firstOf(b, 'title') || '–').charAt(0)) + '</i>') + '</span>',
                firstOf(b, 'title') || firstOf(b, 'text') || (b.type === 'slider' ? many(b.slides.length, 'picture') : 'No words on it')];
    }
    var list = $('seList');
    function draw() {
        list.innerHTML = L.list().map(function (s) {
            var k = look(s), n = KIND[s.kind] || 'Part';
            return '<li class="se-r' + (s.off ? ' is-off' : '') + '" data-id="' + esc(s.id) + '"><button type="button" class="se-grip" aria-label="Move ' + n + '. Arrow keys move it up or down.">' + svg(P.grip) + '</button>' +
                '<button type="button" class="se-go">' + k[0] + '<span class="se-tx"><b>' + n + '</b><small>' + esc(s.off ? 'Hidden from your page' : k[1]) + '</small></span></button>' +
                (s.id === 'grid' ? '' : '<button type="button" class="se-eye" aria-pressed="' + !s.off + '" aria-label="' + (s.off ? 'Show ' : 'Hide ') + n + '">' + svg(s.off ? P.shut : P.eye) + '</button>') + '</li>';
        }).join('');
        pics(list);
    }
    var ids = function () { return L.list().map(function (s) { return s.id; }); };
    function toggle(id) {
        var off = !L.list().filter(function (s) { return s.id === id; })[0].off;
        saved(L.setOff(id, off)); draw(); show(off ? spot : id);
        return off;
    }
    function moveTo(id, i) { var o = ids().filter(function (x) { return x !== id; }); o.splice(i, 0, id); saved(L.setOrder(o)); draw(); show(id); }
    list.addEventListener('click', function (e) {
        var r = e.target.closest('.se-r'); if (!r) return;
        if (e.target.closest('.se-eye')) toggle(r.dataset.id);
        else if (e.target.closest('.se-go')) part(r.dataset.id);
    });
    list.addEventListener('keydown', function (e) {
        var g = e.target.closest('.se-grip'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return;
        e.preventDefault();
        var id = g.closest('.se-r').dataset.id, i = ids().indexOf(id), to = i + (e.key === 'ArrowUp' ? -1 : 1);
        if (to < 0 || to >= ids().length) return;
        moveTo(id, to); list.children[to].querySelector('.se-grip').focus();
    });
    // Drag by the two lines: the row follows the finger, the others make room for it.
    list.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.se-grip'); if (!g || e.button) return;
        e.preventDefault();
        var row = g.closest('.se-r'), rows = [].slice.call(list.children), from = rows.indexOf(row), to = from, y0 = e.clientY, y = y0, s0 = window.scrollY, raf = 0;
        var tops = rows.map(function (r) { return r.offsetTop; }), h = row.offsetHeight;
        try { g.setPointerCapture(e.pointerId); } catch (x) {}
        list.classList.add('is-moving'); row.classList.add('is-up');
        function place() {
            var dy = y - y0 + window.scrollY - s0; dy = Math.max(-tops[from], Math.min(tops[rows.length - 1] - tops[from], dy));
            var mid = tops[from] + dy + h / 2; to = from;
            rows.forEach(function (r, i) { var m = tops[i] + r.offsetHeight / 2; if (i < from && mid < m) to = Math.min(to, i); if (i > from && mid > m) to = Math.max(to, i); });
            row.style.transform = 'translateY(' + dy + 'px)';
            rows.forEach(function (r, i) { if (r !== row) r.style.transform = i > from && i <= to ? 'translateY(' + -h + 'px)' : i < from && i >= to ? 'translateY(' + h + 'px)' : ''; });
        }
        // Near the top or the foot of the screen the page moves along.
        (function edge() {
            var v = y < 110 ? -(110 - y) / 9 : y > innerHeight - 130 ? (y - innerHeight + 130) / 9 : 0;
            if (v) { window.scrollBy(0, v); place(); }
            raf = requestAnimationFrame(edge);
        })();
        function move(ev) { y = ev.clientY; place(); }
        function end(ev) {
            cancelAnimationFrame(raf); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end);
            if (ev.type === 'pointercancel') to = from;
            row.classList.add('is-down');
            row.style.transform = 'translateY(' + (tops[to] + (to > from ? rows[to].offsetHeight - h : 0) - tops[from]) + 'px)';
            if (to === from) rows.forEach(function (r) { if (r !== row) r.style.transform = ''; });
            setTimeout(function () { list.classList.remove('is-moving'); if (to !== from) moveTo(row.dataset.id, to); else draw(); }, calm ? 0 : 230);
        }
        g.addEventListener('pointermove', move); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    });

    // ---------- The panel ----------
    var pan = $('seP'), body = $('sePb'), onShut = null, lastFocus = null;
    function open(title, html, shut) {
        if (onShut) { var f = onShut; onShut = null; f(); }
        flush();
        $('sePt').textContent = title; body.innerHTML = html; body.scrollTop = 0; onShut = shut || null; pics(body);
        if (!pan.classList.contains('on')) { lastFocus = document.activeElement; pan.classList.add('on'); pan.inert = false; pan.setAttribute('aria-hidden', 'false'); $('se').inert = true; $('seAdd').inert = true; pan.focus({ preventScroll: true }); }
    }
    function shut() {
        if (!pan.classList.contains('on')) return;
        flush(); var f = onShut; onShut = null;
        pan.classList.remove('on'); pan.inert = true; pan.setAttribute('aria-hidden', 'true'); $('se').inert = false; $('seAdd').inert = false;
        if (f) f();
        quick(); draw();
        if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    }
    $('seBack').addEventListener('click', shut);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });

    var field = function (f, label, val, more) {
        more = more || {};
        var a = ' dir="auto" id="f-' + f + '" data-f="' + f + '" maxlength="' + (more.max || 60) + '" placeholder="' + esc(more.ph || '') + '"';
        return '<div class="se-f"><span><label for="f-' + f + '">' + label + '</label>' +
            (more.sw ? '<label class="sw"><input type="checkbox" data-sw="' + more.sw + '"' + (more.on ? ' checked' : '') + ' aria-label="Show ' + label.toLowerCase() + '"><i></i></label>' : '') + '</span>' +
            (more.area ? '<textarea' + a + '>' + esc(val) + '</textarea>' : '<input type="text"' + a + ' value="' + esc(val) + '" autocomplete="off">') + '</div>';
    };
    var chips = function (f, opts, val) { return '<div class="se-chips" data-chips="' + f + '" role="group">' + opts.map(function (o) { return '<button type="button" data-v="' + esc(o[0]) + '" aria-pressed="' + (o[0] === val) + '"' + (o[0] === val ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    function pickChip(b) { [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }

    // ---------- Pictures ----------
    // From the phone (made smaller first), from the shop's own pieces, or one of the site's.
    var STOCK = ['women-editorial.jpg', 'women-dress.jpg', 'men-blazer.jpg', 'unisex-tee.jpg'];
    function shelf() {
        var own = items.map(function (p) { return p.img; }).filter(function (u, i, a) { return u && a.indexOf(u) === i; }).slice(0, 24);
        return '<div class="se-cap">Or use a photo you have</div><div class="se-strip" data-shelf>' + own.concat(STOCK.map(function (f) { return 'assets/hero/' + f; })).map(function (u) { return '<button type="button" data-u="' + esc(u) + '"' + bg(u) + ' aria-label="Use this photo"></button>'; }).join('') + '</div>';
    }
    var picker = function (has) { return '<label class="se-pick">' + svg(P.photo) + '<span>' + (has ? 'Change' : 'Add a photo') + '</span><input type="file" accept="image/*" aria-label="Choose a photo"></label>'; };
    function shrink(file, max) {
        return new Promise(function (ok, no) {
            var u = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
                c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
                c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
                c.toBlob(function (b) { b ? ok(b) : no(); }, 'image/jpeg', .84);
            };
            im.onerror = function () { URL.revokeObjectURL(u); no(); };
            im.src = u;
        });
    }
    // The photo a tap chose, as something to keep: a blob from the phone, or an address.
    function chosen(e, max) {
        if (e.type === 'change') { var f = e.target.files && e.target.files[0]; e.target.value = ''; return f ? shrink(f, max) : null; }
        var u = e.target.closest('[data-u]'); if (!u) return null;
        u = u.dataset.u;
        return /^data:/.test(u) ? fetch(u).then(function (r) { return r.blob(); }) : Promise.resolve(u);
    }
    var badPhoto = function () { say('This photo couldn’t be opened. Try another one.'); };

    // ---------- Cover, details, hours, links ----------
    var QUICK = {
        cover: function () {
            var c = read(CONFIG, {}), p = read(PROFILE, {});
            var shape = function (u) { return '<div class="se-pic is-cover"' + bg(u) + '><div class="se-on"><b>' + esc(p.name || 'Your store') + '</b><span>' + esc(p.bio || '') + '</span></div>' + picker(c.hero) + '</div>'; };
            open('Cover', shape(c.hero && c.hero !== 'idb' ? c.hero : c.hero ? '' : 'women-hero.jpg') + shelf() + '<button type="button" class="se-big is-soft" data-act="plain"' + (c.hero ? '' : ' hidden') + '>Back to the plain cover</button>');
            if (c.hero === 'idb') veroMediaURL('hero').then(function (u) { var d = body.querySelector('.is-cover'); if (u && d) d.style.backgroundImage = 'url("' + u + '")'; });
            var put = function (v) {   // a blob or an address
                var d = body.querySelector('.is-cover'), paint = function (u) { if (d) { d.style.backgroundImage = 'url("' + u + '")'; d.querySelector('.se-pick span').textContent = 'Change'; body.querySelector('[data-act=plain]').hidden = false; } };
                return (typeof v === 'string' ? Promise.resolve(v) : veroMediaSet('hero', v).then(function () { return 'idb'; })).then(function (val) {
                    patch(CONFIG, function (o) { o.hero = val; o.heroAt = Date.now(); delete o.heroVideo; });
                    paint(val === 'idb' ? URL.createObjectURL(v) : val); spot = 'top'; redraw();
                });
            };
            body.onchange = body.onclick = function (e) {
                if (e.type === 'click' && e.target.closest('[data-act=plain]')) {
                    patch(CONFIG, function (o) { delete o.hero; delete o.heroVideo; }); patch(PROFILE, function (o) { delete o.hero; });
                    body.querySelector('.is-cover').style.backgroundImage = 'url("women-hero.jpg")'; e.target.hidden = true; spot = 'top'; redraw(); return;
                }
                var w = (e.type === 'change') === !!e.target.files && chosen(e, 1800); if (w) w.then(put).catch(badPhoto);
            };
        },
        about: function () {
            var p = read(PROFILE, {}), sh = p.show || {};
            open('Details', field('name', 'Store name', p.name, { ph: 'Your store’s name', max: 40 }) + field('handle', 'Username', p.handle, { ph: 'yourstore', max: 30 }) +
                field('bio', 'About', p.bio, { area: true, ph: 'A line or two about your store', max: 220, sw: 'bio', on: sh.bio !== false }) +
                field('location', 'Location', p.location, { ph: 'City or full address', sw: 'location', on: sh.location !== false }) +
                '<p class="se-note">All of it stands on your cover. The switches choose what buyers see.</p>');
            body.onclick = null;
            body.oninput = function (e) {
                var f = e.target.dataset.f, v = e.target.value; if (!f) return;
                if (f === 'handle') v = v.replace(/^@+/, '').trim();
                soon(f, function () { patch(PROFILE, function (o) { o[f] = v; }); spot = 'top'; redraw(); });
            };
            body.onchange = function (e) { var k = e.target.dataset.sw; if (!k) return; var on = e.target.checked; patch(PROFILE, function (o) { o.show = o.show || {}; o.show[k] = on; }); spot = 'top'; redraw(); };
        },
        hours: function () {
            var hrs = read(CONFIG, {}).hours || {};
            open('Hours', DAY.map(function (d, i) {
                var h = hrs[i];
                return '<div class="se-row' + (h ? '' : ' is-shut') + '" data-d="' + i + '"><b><span>' + d + '</span><abbr>' + d.slice(0, 3) + '</abbr></b><span class="se-shut">Closed</span><span class="se-t"><input type="time" aria-label="' + d + ' opens" value="' + esc(h ? h.open : '09:00') + '">–<input type="time" aria-label="' + d + ' closes" value="' + esc(h ? h.close : '18:00') + '"></span>' +
                    '<label class="sw"><input type="checkbox" aria-label="Open on ' + d + '"' + (h ? ' checked' : '') + '><i></i></label></div>';
            }).join('') + '<button type="button" class="se-line" data-act="same">Use the first open day’s hours for all open days</button><p class="se-note">Your store shows Open or Closed by these hours.</p>');
            var keep = function () {
                var out = {};
                [].forEach.call(body.querySelectorAll('.se-row'), function (r) {
                    var t = r.querySelectorAll('input[type=time]'), on = r.querySelector('input[type=checkbox]').checked;
                    r.classList.toggle('is-shut', !on);
                    out[r.dataset.d] = on ? { open: t[0].value || '09:00', close: t[1].value || '18:00' } : null;
                });
                patch(CONFIG, function (o) { o.hours = out; }); spot = 'top'; redraw();
            };
            body.oninput = null; body.onchange = keep;
            body.onclick = function (e) {
                if (!e.target.closest('[data-act=same]')) return;
                var on = body.querySelectorAll('.se-row:not(.is-shut)'); if (!on.length) return;
                var a = [].map.call(on[0].querySelectorAll('input[type=time]'), function (x) { return x.value; });
                [].forEach.call(on, function (r) { [].forEach.call(r.querySelectorAll('input[type=time]'), function (x, i) { x.value = a[i]; }); });
                keep();
            };
        },
        links: function () {
            var p = read(PROFILE, {}), so = p.socials || {}, sh = p.show || {};
            open('Links', NETS.map(function (n) {
                var v = so[n[0]] || '';
                return '<div class="se-lk' + (v ? '' : ' is-empty') + '">' + svg(NIC[n[0]]) + '<input type="' + (n[0] === 'whatsapp' ? 'tel' : 'text') + '" inputmode="' + (n[0] === 'whatsapp' ? 'tel' : 'url') + '" autocapitalize="off" autocomplete="off" data-n="' + n[0] + '" aria-label="' + n[1] + '" placeholder="' + n[1] + (n[0] === 'whatsapp' ? ' number' : '') + '" value="' + esc(v) + '">' +
                    '<label class="sw"><input type="checkbox" data-sw="' + n[0] + '" aria-label="Show ' + n[1] + '"' + (sh[n[0]] !== false ? ' checked' : '') + '><i></i></label></div>';
            }).join('') + '<p class="se-note">Paste a link. The ones switched on stand under your store’s name.</p>');
            body.onclick = null;
            body.oninput = function (e) {
                var n = e.target.dataset.n; if (!n) return; var v = e.target.value.trim();
                e.target.parentNode.classList.toggle('is-empty', !v);
                soon('l' + n, function () { patch(PROFILE, function (o) { o.socials = o.socials || {}; o.socials[n] = v; }); spot = 'top'; redraw(); });
            };
            body.onchange = function (e) { var k = e.target.dataset.sw; if (!k) return; var on = e.target.checked; patch(PROFILE, function (o) { o.show = o.show || {}; o.show[k] = on; }); spot = 'top'; redraw(); };
        }
    };

    // ---------- A part of the page ----------
    function foot(id) {
        var o = ids(), i = o.indexOf(id), s = L.list()[i], b = function (act, ic, t, more) { return '<button type="button" data-act="' + act + '"' + (more || '') + '>' + svg(P[ic]) + t + '</button>'; };
        return '<div class="se-ft">' + b('up', 'up', 'Move up', i ? '' : ' disabled') + b('down', 'down', 'Move down', i < o.length - 1 ? '' : ' disabled') +
            (id === 'grid' ? '' : b('eye', s.off ? 'shut' : 'eye', s.off ? 'Show' : 'Hide')) + (s.block ? b('del', 'bin', 'Delete', ' class="is-red"') : '') + '</div>';
    }
    // The four buttons every part has. True when the tap was theirs.
    function footTap(e, id) {
        var a = e.target.closest('.se-ft [data-act]'); if (!a) return false;
        var act = a.dataset.act, i = ids().indexOf(id);
        if (act === 'del') { remove(id); return true; }
        if (act === 'eye') toggle(id); else moveTo(id, i + (act === 'up' ? -1 : 1));
        a.parentNode.outerHTML = foot(id);
        var same = body.querySelector('.se-ft [data-act="' + act + '"]'); if (same && !same.disabled) same.focus({ preventScroll: true });
        return true;
    }
    var picsOf = function (b) { return (b.slides || []).map(function (s) { return s.img; }); };
    function remove(id) {
        flush();
        var b = L.blocks().filter(function (x) { return x.id === id; })[0], at = ids(), off = L.list().filter(function (s) { return s.id === id; })[0].off;
        L.dropBlock(id); L.setOff(id, false); onShut = null; shut();
        say(KIND[b.type] + ' deleted', function () { L.putBlock(b); L.setOrder(at); if (off) L.setOff(id, true); draw(); show(id); });
        setTimeout(function () { if (!L.blocks().some(function (x) { return x.id === id; })) picsOf(b).forEach(L.forget); }, 6000);   // past the undo
    }
    var empty = function (b) { return b.type === 'text' ? !b.title && !b.text : b.type === 'pieces' ? !(b.items || []).length : !(b.slides || []).some(function (s) { return s.img || s.title || s.text; }); };
    // One that was added and left empty goes away by itself.
    function shutPart(b) { return function () { if (empty(b)) { L.dropBlock(b.id); L.setOff(b.id, false); } else show(b.id); }; }
    function keepPart(b) { saved(L.putBlock(b)); }
    var tidy = function () { body.onclick = body.oninput = body.onchange = null; };

    function part(id) {
        var s = L.list().filter(function (x) { return x.id === id; })[0]; if (!s) return;
        tidy();
        if (EDIT[s.kind]) EDIT[s.kind](s.block, id);
    }
    var links = { grid: 'my-products.html?from=seller', gender: 'store-slides.html', events: 'events.html', host: 'event-host.html' };
    var big = function (to, t, soft) { return '<button type="button" class="se-big' + (soft ? ' is-soft' : '') + '" data-go="' + to + '">' + t + '</button>'; };
    function fixed(title, html, id, extra) {
        open(title, html + foot(id));
        body.onclick = function (e) {
            var g = e.target.closest('[data-go]'); if (g) { if (g.dataset.go === 'new') return newPiece(); return go(links[g.dataset.go]); }
            footTap(e, id);
        };
        body.onchange = extra || null;
    }
    function newPiece() { try { sessionStorage.setItem('vero_upload_owner', 'store'); } catch (e) {} go('upload-start.html'); }
    function row(list, n) { return '<div class="se-strip">' + list.slice(0, n || 12).map(function (u) { return '<button type="button" tabindex="-1" aria-hidden="true"' + bg(u) + '></button>'; }).join('') + '</div>'; }

    var EDIT = {
        events: function (b, id) {
            var e = booths();
            fixed('Events', (e.length ? e.map(function (x) { var d = x.date.split('-'); return '<div class="se-ev"><i>' + +d[2] + '<small>' + MON[+d[1] - 1] + '</small></i><b>' + esc(x.title) + '<small>' + esc([x.time, x.place].filter(Boolean).join(' · ')) + '</small></b></div>'; }).join('') : '') +
                '<p class="se-note">' + (e.length ? 'The events you take part in, so buyers know where to find you.' : 'Join an event and it shows here, so buyers know where to find you.') + '</p>' + big('events', 'Find an event') + big('host', 'Host your own', true), id);
        },
        'new': function (b, id) {
            var up = items.filter(function (p) { return p.up; }), l = (up.length ? up : items.slice(0, 8)).map(function (p) { return p.img; }).filter(Boolean);
            fixed('New in', row(l) + '<p class="se-note">' + (up.length ? 'The pieces you promote, two at a time.' : 'Your eight newest pieces, two at a time. When you promote a piece, the promoted ones take their place.') + '</p>' + big('new', 'Add a piece'), id);
        },
        gender: function (b, id) {
            fixed('Slides', row(slides().map(function (g) { return g.img; })) + '<p class="se-note">' + esc(slides().map(function (g) { return g.name; }).join(', ')) + '. Each slide filters the pieces under it.</p>' + big('gender', 'Edit names, photos and pieces'), id);
        },
        grid: function (b, id) {
            fixed('All pieces', row(items.map(function (p) { return p.img; }).filter(Boolean)) +
                '<div class="se-row" style="margin-top:14px"><b>Banners between the pieces<small>New in and Sale, after every six</small></b><label class="sw"><input type="checkbox" data-plain aria-label="Banners between the pieces"' + (L.plain() ? '' : ' checked') + '><i></i></label></div>' +
                big('grid', 'Edit your pieces') + big('new', 'Add a piece', true), id, function (e) { if (e.target.hasAttribute('data-plain')) { saved(L.plain(!e.target.checked)); show('grid'); } });
        },
        text: function (b) {
            var face = function () { return '<b dir="auto">' + esc(b.title || (b.text ? '' : 'Your title')) + '</b>' + (b.text ? '<p dir="auto">' + esc(b.text) + '</p>' : ''); };
            open('Text', '<div class="se-say-it' + (b.align === 'left' ? '' : ' is-mid') + '" id="face">' + face() + '</div>' + field('title', 'Title', b.title, { ph: 'e.g. Made to be kept' }) + field('text', 'Text', b.text, { area: true, max: 600, ph: 'A few lines about your store, your pieces, shipping…' }) +
                '<div class="se-cap">Set</div>' + chips('align', [['mid', 'Centre'], ['left', 'To the side']], b.align === 'left' ? 'left' : 'mid') + foot(b.id), shutPart(b));
            body.oninput = function (e) { var f = e.target.dataset.f; if (!f) return; b[f] = e.target.value; $('face').innerHTML = face(); soon(b.id, function () { keepPart(b); }); };
            body.onclick = function (e) {
                if (footTap(e, b.id)) return;
                var c = e.target.closest('[data-v]'); if (c) { b.align = c.dataset.v; pickChip(c); $('face').classList.toggle('is-mid', b.align !== 'left'); keepPart(b); }
            };
        },
        pieces: function (b) {
            b.items = (b.items || []).filter(piece);
            var grid = function () { return items.map(function (p) { var i = b.items.indexOf(p.key); return '<button type="button" data-k="' + esc(p.key) + '" aria-pressed="' + (i > -1) + '"' + (i > -1 ? ' class="on"' : '') + '><i data-n="' + (i > -1 ? i + 1 : '') + '"' + bg(p.img) + '></i><span>' + esc(p.name) + '</span></button>'; }).join(''); };
            open('Chosen pieces', field('title', 'Title', b.title, { ph: 'e.g. Our favourites' }) + (items.length ? '<div class="se-cap">Pieces<small>in the order you tap them</small></div><div class="se-gr" id="gr">' + grid() + '</div>' : '<p class="se-note">There are no pieces in your store yet.</p>' + big('new', 'Add a piece')) + foot(b.id), shutPart(b));
            body.oninput = function (e) { if (e.target.dataset.f) { b.title = e.target.value; soon(b.id, function () { keepPart(b); }); } };
            body.onclick = function (e) {
                if (footTap(e, b.id)) return;
                if (e.target.closest('[data-go]')) return newPiece();
                var k = e.target.closest('[data-k]'); if (!k) return;
                var i = b.items.indexOf(k.dataset.k); if (i > -1) b.items.splice(i, 1); else b.items.push(k.dataset.k);
                [].forEach.call($('gr').children, function (x) { var n = b.items.indexOf(x.dataset.k); x.classList.toggle('on', n > -1); x.setAttribute('aria-pressed', n > -1); x.firstElementChild.dataset.n = n > -1 ? n + 1 : ''; });
                keepPart(b);
            };
        },
        banner: function (b) { pictures(b, 0); },
        slider: function (b) { pictures(b, 0); }
    };

    // A banner (one picture) or a slider (several): the picture as it stands on the page,
    // its words, and where a tap on it leads.
    function pictures(b, at) {
        var s = b.slides[at], slid = b.type === 'slider';
        var words = function () { return (s.title ? '<b dir="auto">' + esc(s.title) + '</b>' : '') + (s.text ? '<span dir="auto">' + esc(s.text) + '</span>' : '') + (s.link ? '<u>' + esc(s.link) + '</u>' : ''); };
        var to = String(s.to || ''), one = to.indexOf('p:') === 0;
        var opts = [['', 'All pieces']].concat(slides().filter(function (g) { return g.id !== 'all' && !read('vero_store_slides', {}).off; }).map(function (g) { return ['g:' + g.id, g.name]; }), types.slice(0, 8).map(function (t) { return ['c:' + t, t]; }), items.length ? [['p:', 'One piece']] : [], [['events', 'Events']]);
        var goods = function () { return '<div class="se-strip" data-goods>' + items.slice(0, 40).map(function (p) { return '<button type="button" data-k="' + esc(p.key) + '"' + (s.to === 'p:' + p.key ? ' class="on"' : '') + bg(p.img) + ' aria-label="' + esc(p.name) + '"></button>'; }).join('') + '</div>'; };
        var top = body.scrollTop, again = onShut && body.dataset.part === b.id;
        if (again) onShut = null;      // the same part drawn again, not another one opened
        open(slid ? 'Slider' : 'Banner', (slid ? '<div class="se-strip" data-slides>' + b.slides.map(function (x, i) { return '<button type="button" data-i="' + i + '" class="' + (i === at ? 'on' : '') + (x.img ? '' : ' no-pic') + '"' + bgOf(x.img) + ' aria-label="Picture ' + (i + 1) + '">' + (x.img ? '' : i + 1) + '</button>'; }).join('') +
                '<button type="button" data-act="more" aria-label="Add a picture">' + svg(P.plus) + '</button></div>' : '') +
            '<div class="se-pic' + (s.img ? '' : ' no-pic') + '" id="face"' + bgOf(s.img) + '><div class="se-on">' + words() + '</div>' + picker(s.img) + '</div>' + shelf() +
            field('title', 'Title', s.title, { ph: 'e.g. New season', max: 40 }) + field('text', 'Line under it', s.text, { ph: 'e.g. The first pieces are here', max: 90 }) + field('link', 'Link word', s.link, { ph: 'e.g. Shop now', max: 24 }) +
            '<div class="se-cap">Leads to</div>' + chips('to', opts, one ? 'p:' : to) + '<div id="goods">' + (one ? goods() : '') + '</div>' +
            (slid && b.slides.length > 1 ? '<button type="button" class="se-line" data-act="less">Remove this picture</button>' : '') + foot(b.id), shutPart(b));
        body.dataset.part = b.id;
        if (again) body.scrollTop = top;
        var put = function (v) {
            return (typeof v === 'string' ? Promise.resolve(v) : L.keep(v)).then(function (ptr) { var was = s.img; s.img = ptr; if (was && was !== ptr) L.forget(was); keepPart(b); pictures(b, at); });
        };
        body.oninput = function (e) { var f = e.target.dataset.f; if (!f) return; s[f] = e.target.value; $('face').firstElementChild.innerHTML = words(); soon(b.id, function () { keepPart(b); }); };
        body.onchange = function (e) { var w = e.target.files && chosen(e, 1300); if (w) w.then(put).catch(badPhoto); };
        body.onclick = function (e) {
            if (footTap(e, b.id)) return;
            var t = e.target, a = t.closest('[data-act]'), i = t.closest('[data-i]'), c = t.closest('[data-chips] [data-v]'), k = t.closest('[data-goods] [data-k]');
            if (t.closest('[data-shelf] [data-u]')) chosen(e).then(put).catch(badPhoto);
            else if (i) { flush(); pictures(b, +i.dataset.i); }
            else if (a && a.dataset.act === 'more') { flush(); b.slides.push({ img: '', title: '', text: '', link: '', to: '' }); keepPart(b); pictures(b, b.slides.length - 1); }
            else if (a && a.dataset.act === 'less') { flush(); L.forget(b.slides.splice(at, 1)[0].img); keepPart(b); pictures(b, Math.max(0, at - 1)); }
            else if (c) { pickChip(c); if (c.dataset.v === 'p:') { $('goods').innerHTML = goods(); if (!/^p:/.test(s.to || '')) return; } else $('goods').innerHTML = ''; if (c.dataset.v !== 'p:') { s.to = c.dataset.v; keepPart(b); } }
            else if (k) { s.to = 'p:' + k.dataset.k; pickChip(k); keepPart(b); }
        };
    }

    // ---------- Adding ----------
    var ADD = [
        ['banner', 'Banner', 'A picture and words', '<rect x="1" y="1" width="60" height="42" rx="6"/><path d="M10 27h26M10 34h16"/>'],
        ['slider', 'Slider', 'A few pictures to swipe', '<rect x="1" y="1" width="42" height="42" rx="6"/><path d="M49 4h7a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5h-7M9 34h14"/>'],
        ['text', 'Text', 'A title and a few lines', '<path d="M1 7h32M1 19h58M1 28h58M1 37h38"/>'],
        ['pieces', 'Chosen pieces', 'A row you put together', '<rect x="1" y="1" width="26" height="34" rx="5"/><rect x="34" y="1" width="26" height="34" rx="5"/><path d="M1 42h16M34 42h16"/>'],
        ['piece', 'New piece', 'Something to sell', '<path d="M11 2h25a7 7 0 0 1 7 7v12a7 7 0 0 1-2 5L25 42a5 5 0 0 1-7 0L2.500 27a5 5 0 0 1 0-7L6.500 4"/><circle cx="33" cy="12" r="3"/>'],
        ['event', 'Event', 'Where to meet you', '<rect x="1" y="5" width="50" height="38" rx="6"/><path d="M1 17h50M14 1v8M38 1v8M12 28h8M12 35h16"/>']
    ];
    function add() {
        tidy();
        open('Add to your store', '<div class="se-new">' + ADD.map(function (a) { return '<button type="button" data-a="' + a[0] + '"><svg viewBox="0 0 62 46" aria-hidden="true">' + a[3] + '</svg><span><b>' + a[1] + '</b><small>' + a[2] + '</small></span></button>'; }).join('') + '</div>');
        body.onclick = function (e) {
            var a = e.target.closest('[data-a]'); if (!a) return; a = a.dataset.a;
            if (a === 'piece') return newPiece();
            if (a === 'event') { onShut = null; return part('events'); }
            var one = function () { return { img: '', title: '', text: '', link: '', to: '' }; };
            var b = { id: 'b' + Date.now(), type: a };
            if (a === 'text') { b.title = b.text = ''; b.align = 'mid'; } else if (a === 'pieces') { b.title = ''; b.items = []; } else b.slides = a === 'slider' ? [one(), one()] : [one()];
            if (!L.putBlock(b)) return saved(false);
            // It joins the page just above all the pieces.
            var o = ids().filter(function (x) { return x !== b.id; }); o.splice(o.indexOf('grid'), 0, b.id); L.setOrder(o);
            part(b.id);
        };
    }
    $('seAdd').addEventListener('click', add);

    // ---------- Start ----------
    quick(); draw();
    // Another page of the seller's changed something, or this one is shown again.
    window.addEventListener('storage', function (e) { if (/^vero_(seller_profile|store_|event_booths)/.test(e.key || '') && !pan.classList.contains('on') && !list.classList.contains('is-moving')) { quick(); draw(); } });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { quick(); draw(); redraw(); } });
    if (location.hash === '#add') add();
    if (location.hash === '#about') QUICK.about();   // "Add location" on the store's page comes here
})();
