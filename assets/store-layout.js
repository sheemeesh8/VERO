/* ------------------------------------------------------------------
   moravchick — the parts of a shop's page: which there are, in what
   order, and which are hidden. The shop page (buyer-profile.html) lays
   itself out by it; the seller sets it in store-edit.html.

   Four parts every shop has:
     events   where to find us (the events the seller is going to)
     new      the promoted pieces, or the newest
     gender   the slides (vero_store_slides; `off` there hides them)
     grid     all the pieces — moves, never hidden
   and the ones the seller added (vero_store_blocks):
     { id, type: 'banner'|'slider', slides: [{ img, title, text, link, to }] }
     { id, type: 'text',   title, text, align }
     { id, type: 'pieces', title, items: [key, …] }

   vero_store_layout keeps { order: [id, …], off: { id: 1 }, plain: true }.
   A picture is an address, a data: URL, or 'idb:<key>' (media-store.js).
------------------------------------------------------------------ */
(function () {
    'use strict';
    var BLOCKS = 'vero_store_blocks', LAYOUT = 'vero_store_layout', SLIDES = 'vero_store_slides';
    var urls = {};

    function read(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
    function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

    function blocks() {
        var l = read(BLOCKS, []);
        return Array.isArray(l) ? l.filter(function (b) { return b && b.id && b.type; }) : [];
    }
    function layout() {
        var l = read(LAYOUT, {});
        if (!l || typeof l !== 'object') l = {};
        if (!Array.isArray(l.order)) l.order = [];
        l.off = l.off || {};
        return l;
    }
    // The saved order; a part it doesn't know yet goes after the one it follows by default.
    function order() {
        var all = ['events', 'new', 'gender'].concat(blocks().map(function (b) { return b.id; }), 'grid');
        var out = layout().order.filter(function (id, i, a) { return all.indexOf(id) > -1 && a.indexOf(id) === i; });
        all.forEach(function (id, i) {
            if (out.indexOf(id) > -1) return;
            var at = 0;
            for (var k = i - 1; k >= 0; k--) { var p = out.indexOf(all[k]); if (p > -1) { at = p + 1; break; } }
            out.splice(at, 0, id);
        });
        return out;
    }
    function isOff(id) {
        if (id === 'grid') return false;
        return id === 'gender' ? !!read(SLIDES, {}).off : !!layout().off[id];
    }

    window.veroStoreLayout = {
        blocks: blocks,
        // [{ id, kind, off, block }] from the top of the page down.
        list: function () {
            var by = {}; blocks().forEach(function (b) { by[b.id] = b; });
            return order().map(function (id) { return { id: id, kind: by[id] ? by[id].type : id, off: isOff(id), block: by[id] || null }; });
        },
        setOrder: function (ids) { var l = layout(); l.order = ids; return write(LAYOUT, l); },
        setOff: function (id, off) {
            if (id === 'gender') { var s = read(SLIDES, {}); if (off) s.off = true; else delete s.off; return write(SLIDES, s); }
            var l = layout(); if (off) l.off[id] = 1; else delete l.off[id];
            return write(LAYOUT, l);
        },
        // The banners the page itself sets between the pieces.
        plain: function (on) { var l = layout(); if (on == null) return !!l.plain; l.plain = !!on; return write(LAYOUT, l); },
        putBlock: function (b) {
            var l = blocks(), i = l.findIndex(function (x) { return x.id === b.id; });
            if (i < 0) l.push(b); else l[i] = b;
            return write(BLOCKS, l);
        },
        dropBlock: function (id) { return write(BLOCKS, blocks().filter(function (b) { return b.id !== id; })); },

        // ---- Pictures ----
        // An address to paint with. Known ones answer at once from `urls`.
        pic: function (v) {
            if (!v) return Promise.resolve('');
            if (v.indexOf('idb:') !== 0) return Promise.resolve(v);
            if (urls[v]) return Promise.resolve(urls[v]);
            return Promise.resolve(window.veroMediaURL ? veroMediaURL(v.slice(4)) : null).then(function (u) { if (u) urls[v] = u; return u || ''; });
        },
        known: function (v) { return !v ? '' : v.indexOf('idb:') !== 0 ? v : urls[v] || ''; },
        keep: function (blob) {
            var key = 'shop-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            return veroMediaSet(key, blob).then(function () { urls['idb:' + key] = URL.createObjectURL(blob); return 'idb:' + key; });
        },
        forget: function (v) { if (v && v.indexOf('idb:') === 0 && window.veroMediaDelete) { delete urls[v]; veroMediaDelete(v.slice(4)); } }
    };
})();
