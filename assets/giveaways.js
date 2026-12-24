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
    function mine() { var l = read(KEY, []); return Array.isArray(l) ? l : []; }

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
            return off.then(function (x) { if (!write(KEY, [x].concat(mine()))) throw new Error('full'); return x; });
        },
        setGiven: function (id, on) { return write(KEY, mine().map(function (g) { if (g.id === id) g.status = on ? 'given' : 'free'; return g; })); },
        remove: function (id) { return write(KEY, mine().filter(function (g) { return g.id !== id; })); },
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
