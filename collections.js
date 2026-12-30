/* ------------------------------------------------------------------
   moravchick — seasonal collections + end-of-season sales.

   ONE source of truth for the four seasonal collections (Spring, Summer,
   Autumn, Winter), which one is "in season" right now (by calendar
   month), which one is running its end-of-season sale, and how a
   product's effective discount is worked out.

   Every feed surface reads through here so the same product shows the same
   collection and the same price everywhere:
       feed.html          — the single site feed (All / New / Sale, by category)

   Usage:
     <script src="product-overrides.js"></script>   (optional, folds in seller edits)
     <script src="collections.js"></script>

   A product's collection is resolved in this order:
     1. an explicit `collection` chosen by the seller on upload
     2. inferred from the legacy `season` chip (Summer/Winter/Transitional)
     3. inferred from the month it was listed
     4. the collection that is currently in season
------------------------------------------------------------------ */
(function () {
    'use strict';

    // ---- The four collections -------------------------------------------------
    // months: 1-12 that belong to the season. eos: end-of-season discount (%)
    // applied to the whole collection while it is the season that just ended.
    var COLLECTIONS = {
        spring: { key: 'spring', he: 'Spring',  en: 'Spring', emoji: '🌸', months: [3, 4, 5],    hero: 'women-hero.jpg',    accent: '#6f8f6a', eos: 40 },
        summer: { key: 'summer', he: 'Summer',   en: 'Summer', emoji: '☀️', months: [6, 7, 8],    hero: 'hero-beach.jpg',    accent: '#c99a3a', eos: 50 },
        autumn: { key: 'autumn', he: 'Autumn',  en: 'Autumn', emoji: '🍂', months: [9, 10, 11],  hero: 'clothing-hero.jpg', accent: '#a5622e', eos: 40 },
        winter: { key: 'winter', he: 'Winter',  en: 'Winter', emoji: '❄️', months: [12, 1, 2],   hero: 'men-hero.jpg',      accent: '#4a6c8f', eos: 45 }
    };
    var ORDER = ['spring', 'summer', 'autumn', 'winter'];

    // ---- Art mode: one collection, not seasonal ------------------------------
    // Home decor picked for interior designers. For now it is the only art-mode
    // collection; every art listing belongs to it.
    var ART_COLLECTIONS = {
        interiors: { key: 'interiors', he: 'Interior Design', en: 'Interior Design', emoji: '🛋️', months: [],
                     hero: 'art-hero.jpg', accent: '#8a7559', eos: 0, art: true,
                     tagline: 'Home decor, curated for interior designers' }
    };
    var ART_ORDER = ['interiors'];

    function list() { return ORDER.map(function (k) { return COLLECTIONS[k]; }); }
    function artList() { return ART_ORDER.map(function (k) { return ART_COLLECTIONS[k]; }); }
    function get(key) { return COLLECTIONS[key] || ART_COLLECTIONS[key] || null; }

    // ---- Calendar ------------------------------------------------------------
    // Which collection owns the current month.
    function currentKey(now) {
        var m = (now ? new Date(now) : new Date()).getMonth() + 1;   // 1-12
        for (var i = 0; i < ORDER.length; i++) {
            if (COLLECTIONS[ORDER[i]].months.indexOf(m) !== -1) return ORDER[i];
        }
        return 'spring';
    }
    // The season that just ended runs the end-of-season sale — "summer's over,
    // the summer sale is on". It is the season before the current one.
    function saleKey(now) {
        var idx = ORDER.indexOf(currentKey(now));
        return ORDER[(idx + ORDER.length - 1) % ORDER.length];
    }

    // ---- Price helpers -------------------------------------------------------
    function toNum(v) {
        if (typeof v === 'number') return v;
        var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, ''));
        return isNaN(n) ? 0 : n;
    }
    function money(n) { return '₪' + Math.round(Number(n)).toLocaleString('en-US'); }

    // Map a legacy season chip to a collection.
    var SEASON_MAP = {
        summer: 'summer', winter: 'winter',
        spring: 'spring', autumn: 'autumn', fall: 'autumn',
        transitional: 'autumn', 'all-season': null
    };

    // Resolve a product's collection key.
    function collectionOf(p) {
        if (!p) return currentKey();
        if (p.collection && COLLECTIONS[p.collection]) return p.collection;
        // Art listings all sit in the art-mode collection.
        if (p.collection === 'interiors' || p.type === 'art' || String(p.category || '').toLowerCase() === 'art') return 'interiors';
        var s = String(p.season || '').trim().toLowerCase();
        if (s && SEASON_MAP.hasOwnProperty(s) && SEASON_MAP[s]) return SEASON_MAP[s];
        var at = p.createdAt || p.listedAt;
        if (at) return currentKey(at);
        return currentKey();
    }

    // The seller's own discount, as a percent (0 when none). Reads a stored
    // salePercent/discount, or derives it from a salePrice vs. price pair, and
    // folds in any seller override from product-overrides.js.
    function ownPercent(p) {
        var price = toNum(p.price);
        var pct = 0;
        if (p.salePercent != null) pct = toNum(p.salePercent);
        else if (p.discount != null) pct = toNum(p.discount);
        var sp = p.salePrice;
        if (window.veroApplyOverride) {
            try {
                var m = window.veroApplyOverride(p);
                if (m && m.onSale && m.originalPrice) {
                    var was = toNum(m.originalPrice), now = toNum(m.price);
                    if (was > 0) { pct = Math.max(pct, Math.round((1 - now / was) * 100)); price = was; }
                }
            } catch (e) {}
        }
        if (!pct && sp != null && price > 0) {
            var s = toNum(sp);
            if (s > 0 && s < price) pct = Math.round((1 - s / price) * 100);
        }
        return Math.max(0, Math.min(95, Math.round(pct)));
    }

    // The effective discount on a product = the deeper of its own sale and the
    // end-of-season sale on its collection (when that collection's sale is on).
    function discountOf(p, now) {
        var price = toNum(p.price);
        // Own sale can carry the real "was" price up in ownPercent; recompute base.
        var own = ownPercent(p);
        var base = price;
        if (window.veroApplyOverride) {
            try {
                var m = window.veroApplyOverride(p);
                if (m && m.onSale && m.originalPrice) base = toNum(m.originalPrice);
            } catch (e) {}
        }
        var col = collectionOf(p);
        var eos = (col === saleKey(now)) ? (COLLECTIONS[col] ? COLLECTIONS[col].eos : 0) : 0;
        var pct = Math.max(own, eos);
        var salePrice = pct > 0 ? Math.round(base * (1 - pct / 100)) : base;
        return {
            percent: pct,
            onSale: pct > 0,
            eos: eos > 0 && eos >= own,             // this cut is the collection sale
            original: base,
            price: salePrice,
            collection: col
        };
    }

    // ---- Catalogue -----------------------------------------------------------
    function readJSON(k, fb) {
        try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; }
        catch (e) { return fb; }
    }

    // A spread of demo pieces so every collection and the sale hub always have
    // something to show on a fresh device. Each carries the same details a real
    // listing does (gender, style, fabric, colour) so the search filter can use them.
    function demoSeed() {
        var D = 864e5, now = Date.now();
        return [
            { id: 'c_sp1', collection: 'spring', name: 'Linen shirt',      seller: 'Studio Noir',       category: 'Shirts',    price: 220, icon: '👔', salePercent: 20, gender: 'Men', style: ['Classic', 'Minimalist'], fabric: 'Linen', color: 'White' },
            { id: 'c_sp2', collection: 'spring', name: 'Floral midi',      seller: 'Designer Collection', category: 'Dresses', price: 340, icon: '👗', gender: 'Women', style: ['Bohemian', 'Vintage'], fabric: 'Cotton', color: 'Pink' },
            { id: 'c_sp3', collection: 'spring', name: 'Trench coat',      seller: 'Luxe Atelier',      category: 'Outerwear', price: 480, icon: '🧥', salePercent: 15, gender: 'Women', style: ['Classic', 'Quiet Luxury'], fabric: 'Cotton', color: 'Beige', size: 'M', promoted: true, description: 'A trench cut long and easy, in dense cotton that holds its shape through rain and wind. Made to be worn open over everything.', gallery: ['assets/hero/women-editorial.jpg', 'women-hero.jpg', 'clothing-hero.jpg'] },
            { id: 'c_su1', collection: 'summer', name: 'Straw hat',        seller: 'Sole Society',      category: 'Accessories', price: 90, icon: '👒', salePercent: 35, gender: 'Unisex', style: ['Bohemian'], fabric: 'Linen', color: 'Cream' },
            { id: 'c_su2', collection: 'summer', name: 'Beach linen set',  seller: 'Studio Vero',       category: 'Sets',      price: 260, icon: '🩳', salePercent: 45, gender: 'Women', style: ['Minimalist', 'Bohemian'], fabric: 'Linen', color: 'White' },
            { id: 'c_su3', collection: 'summer', name: 'Leather sandals',  seller: 'Sole Society',      category: 'Shoes',     price: 180, icon: '👡', gender: 'Women', style: ['Classic', 'Minimalist'], fabric: 'Leather', color: 'Brown' },
            { id: 'c_au1', collection: 'autumn', name: 'Wool cardigan',    seller: 'Vintage Vault',     category: 'Knitwear',  price: 300, icon: '🧶', salePercent: 25, gender: 'Women', style: ['Vintage', 'Classic'], fabric: 'Wool', color: 'Grey' },
            { id: 'c_au2', collection: 'autumn', name: 'Suede boots',      seller: 'Sole Society',      category: 'Shoes',     price: 420, icon: '👢', gender: 'Men', style: ['Classic', 'Streetwear'], fabric: 'Leather', color: 'Camel', size: '43', promoted: true, description: 'Soft suede on a stacked heel, lined in leather and finished by hand. The pair that goes with every pair of jeans you own.', gallery: ['men-hero.jpg', 'assets/hero/autumn-hero.jpg', 'hero-beach.jpg'] },
            { id: 'c_au3', collection: 'autumn', name: 'Plaid scarf',      seller: 'Art House',         category: 'Accessories', price: 120, icon: '🧣', salePercent: 30, gender: 'Unisex', style: ['Vintage', 'Classic'], fabric: 'Wool', color: 'Red' },
            { id: 'c_wi1', collection: 'winter', name: 'Down parka',       seller: 'Studio Noir',       category: 'Outerwear', price: 640, icon: '🧥', salePercent: 10, gender: 'Men', style: ['Streetwear', 'Minimalist'], fabric: 'Synthetic', color: 'Black', promoted: true },
            { id: 'c_wi2', collection: 'winter', name: 'Cashmere sweater', seller: 'Luxe Atelier',      category: 'Knitwear',  price: 390, icon: '🧶', salePercent: 50, gender: 'Women', style: ['Quiet Luxury', 'Minimalist'], fabric: 'Cashmere', color: 'Cream', size: 'S', promoted: true, description: 'Pure cashmere, knitted loose and warm, with a neckline that sits just right. The one you will reach for all winter.', gallery: ['assets/hero/autumn-hero.jpg', 'assets/hero/women-editorial.jpg', 'sale-hero.jpg'] },
            { id: 'c_wi3', collection: 'winter', name: 'Leather gloves',   seller: 'Vintage Vault',     category: 'Accessories', price: 150, icon: '🧤', gender: 'Men', style: ['Classic', 'Quiet Luxury'], fabric: 'Leather', color: 'Black' },
            // Interior Design — home decor for interior designers (art mode).
            { id: 'c_in1', collection: 'interiors', type: 'art', name: 'Travertine side table', seller: 'Atelier Pierre',  category: 'Furniture', price: 2400, icon: '🪨', style: ['Minimalist'], fabric: 'Stone', color: 'Beige' },
            { id: 'c_in2', collection: 'interiors', type: 'art', name: 'Linen pleated floor lamp', seller: 'Lumen Studio', category: 'Lighting',  price: 1350, icon: '💡', style: ['Classic'], fabric: 'Linen', color: 'Cream' },
            { id: 'c_in3', collection: 'interiors', type: 'art', name: 'Hand-thrown stoneware vase', seller: 'Clay & Co',  category: 'Ceramics',  price: 480,  icon: '🏺', style: ['Minimalist'], fabric: 'Ceramic', color: 'Grey' },
            { id: 'c_in4', collection: 'interiors', type: 'art', name: 'Large abstract canvas',   seller: 'Studio Noir',      category: 'Wall Art',  price: 3200, icon: '🖼️', style: ['Minimalist'], fabric: 'Canvas', color: 'Multi', size: '120 × 90 cm', promoted: true, description: 'A large abstract in layered acrylic, painted in one sitting and signed on the back. It carries a whole wall on its own.', gallery: ['art-hero.jpg', 'gallery-hero.jpg'] },
            { id: 'c_in5', collection: 'interiors', type: 'art', name: 'Arched oak mirror',        seller: 'Nord Atelier',     category: 'Mirrors',   price: 1100, icon: '🪞', style: ['Classic'], fabric: 'Wood', color: 'Brown', promoted: true },
            { id: 'c_in6', collection: 'interiors', type: 'art', name: 'Hand-knotted wool rug',    seller: 'Loom House',       category: 'Rugs',      price: 4600, icon: '🧶', style: ['Bohemian'], fabric: 'Wool', color: 'Beige' },
            { id: 'c_in7', collection: 'interiors', type: 'art', name: 'Bronze figure sculpture',  seller: 'Art House',        category: 'Sculpture', price: 2900, icon: '🗿', style: ['Classic'], fabric: 'Bronze', color: 'Gold' },
            { id: 'c_in8', collection: 'interiors', type: 'art', name: 'Bouclé accent chair',      seller: 'Atelier Noir',      category: 'Furniture', price: 3800, icon: '🪑', style: ['Quiet Luxury'], fabric: 'Wool', color: 'Cream', size: 'One size', promoted: true, description: 'Bouclé over a solid oak frame, deep enough to sink into. A quiet centrepiece for a reading corner.', gallery: ['gallery-hero.jpg', 'art-hero.jpg'] },
            { id: 'c_in9', collection: 'interiors', type: 'art', name: 'Alabaster table lamp',     seller: 'Lumen Studio',     category: 'Lighting',  price: 890,  icon: '🕯️', style: ['Quiet Luxury'], fabric: 'Stone', color: 'White' },
            { id: 'c_in10', collection: 'interiors', type: 'art', name: 'Wool & cashmere throw',   seller: 'Loom House',       category: 'Textiles',  price: 620,  icon: '🧣', style: ['Minimalist'], fabric: 'Cashmere', color: 'Grey' }            ,
            // More pieces, so a home-feed block (five promoted, ten regular) fills up.
            { id: 'c_sp4', collection: 'spring', name: 'Blue jeans',       seller: 'Denim Lab',         category: 'Denim',     price: 250, icon: '👖', gender: 'Women', style: ['Classic', 'Streetwear'], fabric: 'Denim', color: 'Blue', size: '27', promoted: true, description: 'Straight-leg denim in a deep indigo wash, cut high on the waist and left raw at the hem. Softens with every wear.', gallery: ['women-hero.jpg', 'assets/hero/women-editorial.jpg', 'clothing-hero.jpg'] },
            { id: 'c_au4', collection: 'autumn', name: 'Leather tote',     seller: 'Milano Feet',       category: 'Bags',      price: 560, icon: '👜', gender: 'Unisex', style: ['Quiet Luxury', 'Classic'], fabric: 'Leather', color: 'Brown', size: 'One size', promoted: true, description: 'Full-grain leather, one roomy compartment and a strap that sits flat on the shoulder. Built to carry a working day.', gallery: ['hero-beach.jpg', 'men-hero.jpg', 'sale-hero.jpg'] },
            { id: 'c_su4', collection: 'summer', name: 'Cotton tee',       seller: 'Basics Co.',        category: 'Tops',      price: 80,  icon: '👕', gender: 'Unisex', style: ['Minimalist'], fabric: 'Cotton', color: 'White' },
            { id: 'c_in11', collection: 'interiors', type: 'art', name: 'Ceramic table lamp',   seller: 'Maison Lumiere',      category: 'Lighting',  price: 740,  icon: '💡', style: ['Minimalist'], fabric: 'Ceramic', color: 'White', size: '48 cm', promoted: true, description: 'A hand-thrown base under a linen shade, glazed matte so the light falls soft. Each one comes out a little different.', gallery: ['gallery-hero.jpg', 'art-hero.jpg'] },
            { id: 'c_in12', collection: 'interiors', type: 'art', name: 'Marble bust',          seller: 'Atelier Noir', category: 'Sculpture', price: 5200, icon: '🗿', style: ['Classic'], fabric: 'Stone', color: 'White', size: '60 cm', promoted: true, description: 'Carved from a single block of white marble and finished by hand. A classical study, made for a plinth or a deep shelf.', gallery: ['art-hero.jpg', 'gallery-hero.jpg'] },
            { id: 'c_in13', collection: 'interiors', type: 'art', name: 'Oak console table',    seller: 'Nord Atelier',   category: 'Furniture', price: 2100, icon: '🪵', style: ['Minimalist'], fabric: 'Wood', color: 'Brown', size: '140 cm', promoted: true, description: 'Solid oak, oiled not lacquered, on legs set just inside the edge. Narrow enough for a hallway, long enough to matter.', gallery: ['gallery-hero.jpg', 'magazine-hero.jpg'] },
            { id: 'c_in14', collection: 'interiors', type: 'art', name: 'Framed botanical print', seller: 'Print Lab',    category: 'Wall Art',  price: 260,  icon: '🖼️', style: ['Classic'], fabric: 'Paper', color: 'Green' },
            { id: 'c_in15', collection: 'interiors', type: 'art', name: 'Brass candle holders', seller: 'Maison Lumiere',   category: 'Lighting',  price: 190,  icon: '🕯️', style: ['Classic'], fabric: 'Brass', color: 'Gold' }
        ].map(function (p, i) { p.status = 'active'; p.createdAt = now - (i + 1) * D; p.demo = true; return p; });
    }

    // Real listings + demo pieces, merged at read time. The demo spread is kept
    // in memory only — never written into vero_listings — so it fills the
    // collections and sale hub without ever polluting a seller's own inventory.
    function catalogue() {
        var listings = readJSON('vero_listings', null);
        if (!Array.isArray(listings)) listings = [];
        return listings.concat(demoSeed());
    }

    // The photos that accompany a piece: its own gallery, or the upload form's
    // extra shots (detail, label, angle) — never the cover itself.
    function galleryOf(p) {
        var out = Array.isArray(p.gallery) ? p.gallery.slice() : [];
        var ph = p.photos || {};
        var first = firstPhoto(p);
        ['detail', 'label', 'angle'].forEach(function (k) { if (ph[k] && ph[k] !== first && ph[k] !== p.cover && out.indexOf(ph[k]) === -1) out.push(ph[k]); });
        return out;
    }

    // Every active piece, normalised to the shape the card renderer expects.
    // The first photo the seller added: the first filled slot (cover, detail, label, angle).
    function firstPhoto(p) {
        var ph = p && p.photos, ks = ['cover', 'detail', 'label', 'angle'];
        if (Array.isArray(ph)) { for (var i = 0; i < ph.length; i++) if (ph[i]) return ph[i]; return ''; }
        if (ph) for (var k = 0; k < ks.length; k++) if (ph[ks[k]]) return ph[ks[k]];
        return '';
    }
    function allProducts() {
        var listings = catalogue();
        return listings
            .filter(function (p) { return p && (p.status === 'active' || p.status == null); })
            .map(function (p) {
                return {
                    id: p.id,
                    name: p.name || p.title || 'Untitled',
                    seller: p.seller || p.brand || 'moravchick',
                    category: p.category || p.itemType || '',
                    price: toNum(p.price),
                    icon: p.icon || p.emoji || '🛍️',
                    // Prefer the background-removed cut-out (processed_cover) so a
                    // product card shows only the piece on the card ground — the same
                    // treatment as the product page's first image. Fall back to the
                    // plain photo when no cut-out was produced.
                    cover: firstPhoto(p) || p.processed_cover || p.cover || '',   // the seller's first photo, always first
                    collection: collectionOf(p),
                    // Art or clothing: the art pages (Wall Art, Sculpture…) pick their pieces by it.
                    type: p.type || (collectionOf(p) === 'interiors' ? 'art' : 'clothing'),
                    // Promoted pieces get the wide slide on the home feed: the cut-out,
                    // then the piece's other photos (everything but the cover).
                    promoted: !!p.promoted,
                    description: p.description || '',
                    gallery: galleryOf(p),
                    season: p.season || '',
                    createdAt: p.createdAt || p.listedAt || 0,
                    _raw: p
                };
            });
    }

    function byCollection(key) {
        return allProducts().filter(function (p) { return p.collection === key; });
    }

    // Every discounted piece, deepest cut first.
    function onSale(now) {
        return allProducts()
            .map(function (p) { p._d = discountOf(p._raw, now); return p; })
            .filter(function (p) { return p._d.onSale; })
            .sort(function (a, b) { return b._d.percent - a._d.percent; });
    }

    // ---- Card renderer -------------------------------------------------------
    // Emits the site's shared .product-card markup (see product-card.css), with
    // the sale price block when a discount is on.
    function priceBlock(d) {
        if (!d.onSale) return '<span class="vprice">' + money(d.original) + '</span>';
        return '<span class="vprice-wrap">' +
                    '<span class="vprice-off">-' + d.percent + '%</span>' +
                    '<span class="vprice-was">' + money(d.original) + '</span>' +
                    '<span class="vprice vprice-sale">' + money(d.price) + '</span>' +
                '</span>';
    }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

    // The editorial feed tile (matches index.html .cv-card and the rest of the
    // site): a clean image square, then a name + price row and the brand below.
    // The shared product-card.css editorial layer lays this markup out; no flip
    // face, size mark or press-and-hold overlay (the feed card carries none).
    function cardHTML(p, now) {
        var d = p._d || discountOf(p._raw, now);
        var media = p.cover
            ? '<img class="pc-photo" src="' + esc(p.cover) + '" alt="' + esc(p.name) + '">'
            : esc(p.icon);
        var priceNum = toNum(d.onSale ? d.price : d.original);
        // Carry the product itself in the link so the product page renders it,
        // rather than falling back to its "Product name" placeholder. Same
        // target and payload shape the home feed uses (product-showcase.html).
        var productData = JSON.stringify({
            name: p.name, price: priceNum, icon: p.icon, cover: p.cover || '',
            category: p.category || '', seller: p.seller, rating: p.rating || 4.5,
            type: p.type || (p.collection === 'interiors' ? 'art' : 'clothing')
        });
        var href = 'product-showcase.html?product=' + encodeURIComponent(productData);
        var data = ' data-name="' + esc(p.name) + '" data-seller="' + esc(p.seller) + '"' +
                   ' data-price="' + priceNum + '" data-icon="' + esc(p.icon) + '" data-cover="' + esc(p.cover || '') + '"' +
                   " data-product='" + esc(productData) + "'";
        return '<a class="product-card' + (d.onSale ? ' is-sale' : '') + '" href="' + esc(href) + '" title="' + esc(p.name) + '"' + data + '>' +
                    '<div class="product-image">' + media + '</div>' +
                    '<div class="product-info">' +
                        '<div class="pc-left"><div class="product-price">' + priceBlock(d) + '</div></div>' +
                        '<div class="pc-right">' +
                            '<div class="product-name">' + esc(p.name) + '</div>' +
                            '<div class="product-seller">' + esc(p.seller) + '</div>' +
                        '</div>' +
                    '</div>' +
                '</a>';
    }

    window.veroCollections = {
        list: list, artList: artList, get: get, order: ORDER,
        currentKey: currentKey, saleKey: saleKey,
        collectionOf: collectionOf, discountOf: discountOf, ownPercent: ownPercent,
        allProducts: allProducts, byCollection: byCollection, onSale: onSale,
        cardHTML: cardHTML, priceBlock: priceBlock, money: money, toNum: toNum
    };
})();
