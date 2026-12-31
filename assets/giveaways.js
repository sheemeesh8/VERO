/* ------------------------------------------------------------------
   moravchick — donations: pieces people pass on for free, clothing and
   art alike. Kept apart from the listings (vero_giveaways), so a free
   piece never reaches the cart, the sales or the shop's figures.
     donations.html  the page          give.html  the form
------------------------------------------------------------------ */
(function () {
    'use strict';
    var KEY = 'vero_giveaways', ASK = 'vero_giveaway_asks', D = 864e5;
    function read(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
    function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
    function raw() { var l = read(KEY, []); return Array.isArray(l) ? l : []; }

    /* ---- the shop's own pieces (vero_listings) ----
       A donated listing keeps its place there under status "donated", which takes it off sale;
       the free piece only points at it, so its photos are never kept twice. */
    var SHOP = 'vero_listings', BASKET = 'vero_giveaway_basket', BAGS = 'vero_giveaway_bags';
    function shop() { var l = read(SHOP, []); return Array.isArray(l) ? l.filter(Boolean) : []; }
    function shots(p) {
        var ph = p.photos || {}, out = Array.isArray(ph) ? ph.slice() : ['cover', 'detail', 'label', 'angle'].map(function (k) { return ph[k]; });
        out = out.filter(Boolean);
        if (!out.length) out = [p.processed_cover || p.image || p.cover].filter(Boolean);
        return out;
    }
    function text(v) { return Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? '' : String(v == null ? '' : v); }
    function fromListing(p) {
        var art = p.category === 'art' || p.type === 'art' || p.collection === 'interiors';
        return { listingId: String(p.id), side: art ? 'art' : 'fashion', name: p.name || p.title || 'Untitled', type: text(p.itemType) || (/^(art|clothing)$/i.test(text(p.category)) ? '' : text(p.category)),
            size: text(p.size), condition: text(p.condition), note: text(p.description), icon: p.icon || p.emoji || '', photos: shots(p) };
    }
    function fill(g) {
        if (!g.listingId) return g;
        var p = shop().filter(function (x) { return String(x.id) === g.listingId; })[0];
        return Object.assign({}, g, { photos: p ? shots(p) : [] });
    }
    function setStatus(ids, from, to) {
        var l = read(SHOP, []); if (!Array.isArray(l)) return true;
        l.forEach(function (p) { if (p && ids.indexOf(String(p.id)) >= 0 && (p.status || 'active') === from) p.status = to; });
        return write(SHOP, l);
    }
    function mine() { return raw().map(fill); }
    function basket() {                                                    // what is still for sale, and the new pieces
        var b = read(BASKET, []), live = {};
        shop().forEach(function (p) { if ((p.status || 'active') === 'active') live[String(p.id)] = p; });
        return (Array.isArray(b) ? b : []).map(function (x) { return x.listingId ? (live[x.listingId] ? Object.assign(fromListing(live[x.listingId]), { id: x.id }) : null) : x; }).filter(Boolean);
    }
    function keep(l) { return write(BASKET, l.map(function (x) { return x.listingId ? { id: x.id, listingId: x.listingId } : x; })); }

    // A few examples, in memory only, so the page is never empty (as in collections.js).
    var DEMO = [
        ['fashion', 'Wool overcoat', 'Outerwear', '🧥', 'M', 'Very good', 'Tel Aviv', ['Pick-up'], 'Warm and barely worn. The lining was redone last winter.', 'Noa R.'],
        ['fashion', 'Straight blue jeans', 'Denim', '👖', '30', 'Good', 'Modi’in', ['Pick-up', 'Post'], 'Soft with wear, no holes.', 'Daniel K.'],
        ['fashion', 'Knitted scarf', 'Accessories', '🧣', 'One size', 'Like new', 'Haifa', ['Post'], 'Hand-knitted, never found its neck.', 'Yael M.'],
        ['fashion', 'Summer dress', 'Dresses', '👗', 'S', 'Very good', 'Jerusalem', ['Pick-up'], 'Light cotton, washed and ready.', 'Tamar S.'],
        ['fashion', 'White cotton shirt', 'Shirts', '👔', 'L', 'Good', 'Herzliya', ['Pick-up', 'Post'], 'A small mark inside the cuff.', 'Omri B.'],
        ['fashion', 'Leather boots', 'Shoes', '👢', '39', 'Worn', 'Ramat Gan', ['Pick-up'], 'Good leather, the heels need a cobbler.', 'Lior A.'],
        ['art', 'Framed harbour print', 'Prints', '🖼️', '40 × 50 cm', 'Very good', 'Jaffa', ['Pick-up'], 'Moving to a smaller flat. The frame comes with it.', 'Maya L.'],
        ['art', 'Stoneware vase', 'Ceramics', '🏺', '28 cm', 'Good', 'Modi’in', ['Pick-up'], 'A hairline in the glaze, still holds water.', 'Amit G.'],
        ['art', 'Small plaster bust', 'Sculpture', '🗿', '22 cm', 'Good', 'Tel Aviv', ['Pick-up', 'Post'], 'A student cast from the studio.', 'Shira P.'],
        ['art', 'Oval mirror', 'Home', '🪞', '60 cm', 'Very good', 'Haifa', ['Pick-up'], 'Heavy, bring a friend.', 'Eitan N.'],
        ['art', 'Brass candlestick', 'Home', '🕯️', '18 cm', 'Worn', 'Jerusalem', ['Post'], 'Lovely old patina.', 'Ruth C.'],
        ['art', 'Unframed study in oil', 'Paintings', '🎨', '30 × 30 cm', 'Like new', 'Netanya', ['Pick-up', 'Post'], 'From my first year of painting. Glad to see it on a wall.', 'Gil T.']
    ];
    function demo() {
        var now = Date.now();
        return DEMO.map(function (a, i) {
            return { id: 'g_demo' + i, demo: true, side: a[0], name: a[1], type: a[2], icon: a[3], size: a[4], condition: a[5], city: a[6], how: a[7], note: a[8], giver: a[9], photos: [], status: 'free', at: now - (i % 6 + 1) * D };
        });
    }
    function me() {
        var biz = false; try { biz = localStorage.getItem('vero_active_account') === 'seller'; } catch (e) {}
        var p = read(biz ? 'vero_seller_profile' : 'vero_profile', {}) || {}, q = read('vero_profile', {}) || {};
        return String(p.storeName || p.shopName || p.name || p.fullName || p.username || q.name || q.username || 'You').slice(0, 40);
    }

    function bagList() { var l = read(BAGS, []); return Array.isArray(l) ? l : []; }
    // The bag's pieces leave it together, each as `as` says (free in Donations, or in a charity's bag). How many went, 0 if there was no room.
    function pack(as) {
        var t = Date.now(), who = me(), b = basket(), old = raw();
        var out = b.map(function (x, i) {
            var g = Object.assign({}, x, { id: 'g' + t.toString(36) + i, at: t - i, giver: who }, as);
            if (g.listingId) delete g.photos;
            return g;
        });
        // Emptied first: its photos and the donated ones never need room at the same time.
        var was = read(BASKET, []);
        write(BASKET, []);
        if (!write(KEY, out.concat(old))) { write(BASKET, was); return 0; }
        if (!setStatus(b.map(function (x) { return x.listingId; }).filter(Boolean), 'active', 'donated')) { write(KEY, old); write(BASKET, was); return 0; }
        return out.length;
    }

    window.veroGiveaways = {
        mine: mine, me: me,
        // Everything still free on one side, the newest first.
        open: function (side) {
            return mine().map(function (g) { return Object.assign({ own: true }, g); }).concat(demo())
                .filter(function (g) { return g.side === side && g.status === 'free'; }).sort(function (a, b) { return b.at - a.at; });
        },
        find: function (id) {
            var m = mine().filter(function (g) { return g.id === id; })[0];
            return m ? Object.assign({ own: true }, m) : demo().filter(function (g) { return g.id === id; })[0] || null;
        },
        // The photos go to the photo store when it is there (media-offload.js), else stay in the piece.
        add: function (g) {
            g.id = 'g' + Date.now().toString(36); g.at = Date.now(); g.status = 'free'; g.giver = me();
            var off = window.veroMediaOffload ? veroMediaOffload.offloadItem(g, g.id) : Promise.resolve(g);
            return off.then(function (x) { if (!write(KEY, [x].concat(raw()))) throw new Error('full'); return x; });
        },
        setGiven: function (id, on) { return write(KEY, raw().map(function (g) { if (g.id === id) g.status = on ? 'given' : 'free'; return g; })); },
        // A piece that came from the shop goes back on sale.
        remove: function (id) {
            var g = raw().filter(function (x) { return x.id === id; })[0];
            if (!write(KEY, raw().filter(function (x) { return x.id !== id; }))) return false;
            if (g && g.listingId) setStatus([g.listingId], 'donated', 'active');
            return true;
        },
        /* ---- the donation bag ---- */
        basket: basket,
        // What the shop has for sale, each marked if it is already in the basket.
        shop: function () {
            var l = read(SHOP, []), dirty = false; if (!Array.isArray(l)) return [];
            l.forEach(function (p, i) { if (p && p.id == null) { p.id = 'l' + Date.now().toString(36) + i; dirty = true; } });
            if (dirty) write(SHOP, l);
            var b = {}; basket().forEach(function (x) { if (x.listingId) b[x.listingId] = 1; });
            return l.filter(function (p) { return p && (p.status || 'active') === 'active'; }).map(function (p) { return Object.assign(fromListing(p), { on: !!b[String(p.id)] }); });
        },
        toggle: function (listingId) {
            listingId = String(listingId);
            var b = basket(), had = b.some(function (x) { return x.listingId === listingId; });
            return keep(had ? b.filter(function (x) { return x.listingId !== listingId; }) : b.concat({ id: 'b' + listingId, listingId: listingId }));
        },
        put: function (g) {
            g.id = 'n' + Date.now().toString(36);
            var off = window.veroMediaOffload ? veroMediaOffload.offloadItem(g, g.id) : Promise.resolve(g);
            return off.then(function (x) { if (!keep(basket().concat(x))) throw new Error('full'); return x; });
        },
        take: function (id) { return keep(basket().filter(function (x) { return x.id !== id; })); },
        // Everything in the bag becomes a free piece in Donations, and the shop's own come off sale.
        donate: function (city, how) { return pack({ status: 'free', city: city, how: how }); },
        /* ---- a bag for people in need, collected by a charity (vero_giveaway_bags) ----
           Its pieces wait under status "bag": never listed in Donations, off sale. at: { city, street, phone, day, part } */
        sendBag: function (at) {
            var id = 'c' + Date.now().toString(36), l = bagList(), n = basket().length;
            if (!n || !write(BAGS, [Object.assign({ id: id, at: Date.now(), n: n, status: 'waiting' }, at)].concat(l))) return 0;
            var done = pack({ status: 'bag', bag: id, city: at.city, how: ['Charity'] });
            if (!done) write(BAGS, l);
            return done;
        },
        bags: function () { return bagList().filter(function (b) { return b.status === 'waiting'; }); },
        // The bag was collected: its pieces are given. Called off: they go back into the bag, and the shop's own back on sale.
        collected: function (id) {
            return write(KEY, raw().map(function (g) { if (g.bag === id && g.status === 'bag') g.status = 'given'; return g; }))
                && write(BAGS, bagList().map(function (b) { if (b.id === id) b.status = 'collected'; return b; }));
        },
        unpack: function (id) {
            var old = raw(), its = old.filter(function (g) { return g.bag === id && g.status === 'bag'; }), was = read(BASKET, []);
            if (!write(KEY, old.filter(function (g) { return its.indexOf(g) < 0; }))) return false;
            var back = its.map(function (g) { if (g.listingId) return { id: 'b' + g.listingId, listingId: g.listingId }; var x = Object.assign({}, g); ['status', 'bag', 'giver', 'city', 'how', 'at'].forEach(function (k) { delete x[k]; }); x.id = 'n' + g.id; return x; });
            if (!write(BASKET, (Array.isArray(was) ? was : []).concat(back))) { write(KEY, old); return false; }
            setStatus(its.map(function (g) { return g.listingId; }).filter(Boolean), 'donated', 'active');
            return write(BAGS, bagList().filter(function (b) { return b.id !== id; }));
        },
        asked: function (id) { return !!(read(ASK, {}) || {})[id]; },
        // Ask for a piece: a message in the giver's conversation (chats.html).
        ask: function (g) {
            var all = read('vero_chats', {}) || {}, t = Date.now(), a = read(ASK, {}) || {};
            (all[g.giver] = all[g.giver] || []).push({ sender: 'buyer', content: 'Hi, is “' + g.name + '” from Donations still free? I would love to give it a home.', at: t });
            if (!write('vero_chats', all)) return false;
            a[g.id] = t; write(ASK, a); return true;
        }
    };
})();
