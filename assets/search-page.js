/* ------------------------------------------------------------------
   moravchick — the full search page: one field, a starting point
   (trending words, six sellers, a slider for every category), live results under Products /
   Users, and the filter, one question per page.
   Styles: assets/search-page.css.

     veroOpenSearchPage({ q, filter, dock })   veroOpenFilter()   veroCloseSearchPage()
------------------------------------------------------------------ */
(function () {
    'use strict';
    // ================= SEARCH (one field, live results) =================
    // The sheet, the field, the two tabs and the results. Products come from the site catalogue (collections.js — real
    // listings plus the demo spread), loaded on first open when the page doesn't
    // already carry it. Users are the sellers found in that catalogue plus a few
    // standing storefronts.
    const VSP_POPULAR = {
        clothing: ['Coat', 'Knitwear', 'Linen', 'Boots', 'Shirt', 'Leather', 'Scarf', 'Sandals'],
        art: ['Lamp', 'Vase', 'Canvas', 'Sculpture', 'Mirror', 'Rug', 'Chair', 'Ceramics']
    };
    const VSP_USERS = [
        'Studio Vero', 'Studio Noir', 'Atelier Nord', 'Denim Lab', 'Milano Feet', 'Sole Society',
        'Basics Co.', 'Urban Thread', 'Horology Co.', 'Gallery Nine', 'Art House',
        'Designer Collection', 'Vintage Vault', 'Luxe Atelier', 'Forge Studio', 'Pixel Works'
    ];
    const VS_PAGE = 24;                       // results shown before "Show more"
    const VS_SORTS = [['rel', 'Best match'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['new', 'Newest']];
    const VS_ICON = {
        search: '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>'
    };
    // The filter is a process: one question per page, in this order. A question
    // with nothing to choose from is passed over, and "who is it for" is never
    // asked when the profile already says.
    const VS_STEPS = [
        { key: 'product',  title: 'What are you looking for?', any: 'Anything' },
        { key: 'gender',   title: 'Who is it for?',            any: 'Everyone' },
        { key: 'style',    title: 'Which style?',              any: 'Any style' },
        { key: 'material', title: 'Which material?',           any: 'Any material' },
        { key: 'color',    title: 'Which colour?',             any: 'Any colour' },
        { key: 'size',     title: 'Which size?',               any: 'Any size' },
        { key: 'price',    title: 'What is your budget?',      any: 'Any price' }
    ];
    const VS_GENDERS = ['Women', 'Men', 'Unisex', 'Kids'];
    const VS_BANDS = [['u200', 'Under ₪200', 0, 200], ['200', '₪200 – ₪500', 200, 500],
                      ['500', '₪500 – ₪1,500', 500, 1500], ['1500', 'Over ₪1,500', 1500, Infinity]];
    // Art or Clothing: the page's own mode, or, on a page without one, the mode last chosen at home.
    function vsArt() {
        const m = document.body.dataset.mode;
        try { return m ? m === 'art' : localStorage.getItem('vero_category') === 'art'; } catch (e) { return false; }
    }
    function vsNoFilter() { return { product: '', gender: '', style: '', material: '', color: '', size: '', price: '' }; }
    function vsFresh() { return { q: '', tab: 'product', f: vsNoFilter(), step: '', gOff: false, sort: 'rel', hi: -1, limit: VS_PAGE }; }
    let vs = vsFresh();
    function vsFilterOn(f) { return VS_STEPS.some(st => !!f[st.key]); }
    // The gender set in the personal area: '' when none was chosen there.
    function vsProfileGender() {
        try { return (JSON.parse(localStorage.getItem('vero_profile')) || {}).gender || ''; } catch (e) { return ''; }
    }
    // A profile gender stands in for the skipped question (Other narrows nothing),
    // until the shopper removes it from the results.
    function vsUseProfileGender() {
        if (vs.gOff || vs.f.gender) return;
        const g = { male: 'Men', female: 'Women' }[vsProfileGender()];
        if (g) vs.f.gender = g;
    }
    // What a piece says about itself for one question.
    function vsAttr(p, key) {
        const r = p._raw || {};
        if (key === 'product') { const c = r.itemType || p.category || ''; return /^(clothing|art)$/i.test(c) ? '' : c; }
        if (key === 'gender') return r.gender || '';
        if (key === 'style') return Array.isArray(r.style) ? r.style : (r.style ? [r.style] : []);
        if (key === 'material') return r.fabric || r.material || '';
        if (key === 'color') return r.color || '';
        if (key === 'size') return r.size || '';
        return '';
    }
    // Does a piece pass the filter? `skip` leaves one question out, to list its options.
    function vsPass(p, f, skip) {
        for (const k of ['product', 'material', 'color', 'size']) {
            if (skip !== k && f[k] && vsAttr(p, k) !== f[k]) return false;
        }
        if (skip !== 'gender' && f.gender) {
            const g = vsAttr(p, 'gender');             // unisex and ungendered pieces suit everyone
            if (g && g !== f.gender && g !== 'Unisex') return false;
        }
        if (skip !== 'style' && f.style && !vsAttr(p, 'style').includes(f.style)) return false;
        if (skip !== 'price' && f.price) {
            const band = VS_BANDS.find(b => b[0] === f.price), n = vsPrice(p).price;
            if (band && !(n >= band[2] && n < band[3])) return false;
        }
        return true;
    }
    function vsLabel(key, val) { return key === 'price' ? (VS_BANDS.find(b => b[0] === val) || [])[1] || val : val; }
    // The choices one question offers right now, given the answers so far —
    // only ones that still lead to at least one piece.
    function vsOptions(key, hits) {
        const f = vs.f;
        const pool = hits.map(h => h.p).filter(p => vsPass(p, f, key));
        let vals;
        if (key === 'price') vals = VS_BANDS.map(b => b[0]);
        else if (key === 'gender') vals = VS_GENDERS;
        else {
            const seen = new Set();
            pool.forEach(p => [].concat(vsAttr(p, key)).forEach(v => { if (v) seen.add(v); }));
            vals = [...seen];
        }
        let opts = vals.map(v => ({ val: v, label: vsLabel(key, v), n: pool.filter(p => vsPass(p, Object.assign({}, f, { [key]: v }))).length }))
            .filter(o => o.n > 0);
        if (key === 'gender') opts = opts.filter(o => pool.some(p => vsAttr(p, 'gender') === o.val));
        if (key !== 'price' && key !== 'gender') opts.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
        return opts;
    }
    // The questions that will actually be asked, in order.
    function vsAsked() { return VS_STEPS.filter(st => !(st.key === 'gender' && vsProfileGender())); }
    // The next (dir 1) or previous (dir -1) question that has something to choose; '' when none.
    function vsNeighbour(key, dir, hits) {
        const asked = vsAsked();
        let i = key ? asked.findIndex(st => st.key === key) + dir : (dir > 0 ? 0 : -1);
        for (; i >= 0 && i < asked.length; i += dir) {
            if (vsOptions(asked[i].key, hits).length) return asked[i].key;
        }
        return '';
    }
    function vsPieces(n) { return n + (n === 1 ? ' piece' : ' pieces'); }

    // Deterministic 4.0–5.0 rating per seller, stable across searches.
    function vspSellerRating(s) {
        let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
        return (4 + (h % 10) / 10).toFixed(1);
    }
    // Deterministic two-tone avatar for a seller with no photo on file.
    function vspAvatarStyle(name) {
        let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
        const hue = h % 360, hue2 = (hue + 42) % 360;
        return `background:linear-gradient(135deg,hsl(${hue} 58% 56%),hsl(${hue2} 62% 40%));`;
    }

    function vspEscape(t) {
        return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    function vsTokens(q) { return String(q || '').toLowerCase().split(/\s+/).filter(Boolean); }
    // Escape the text and make the typed words bold inside it.
    function vsMark(text, tokens) {
        text = String(text == null ? '' : text);
        if (!tokens.length) return vspEscape(text);
        const re = new RegExp('(' + tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
        return text.split(re).map((part, i) => i % 2 ? '<mark>' + vspEscape(part) + '</mark>' : vspEscape(part)).join('');
    }

    // ---- Data ----
    function vsProducts() {
        const vc = window.veroCollections;
        if (!vc) return [];
        try { return vc.allProducts(); } catch (e) { return []; }
    }
    // Pages that don't carry the catalogue get it on first open.
    function vsEnsureData(done) {
        if (window.veroCollections) return;
        if (document.getElementById('vsCatalogueScript')) return;
        const s = document.createElement('script');
        s.id = 'vsCatalogueScript'; s.src = 'collections.js';
        s.onload = done;
        document.head.appendChild(s);
    }
    function vsUsers(products) {
        const count = {};
        products.forEach(p => { if (p.seller) count[p.seller] = (count[p.seller] || 0) + 1; });
        const names = [...new Set(Object.keys(count).concat(VSP_USERS))];
        return names.map(n => ({ name: n, items: count[n] || 0 }));
    }
    function vsPrice(p) {
        const vc = window.veroCollections;
        let d = null;
        try { d = vc.discountOf(p._raw); } catch (e) {}
        return d || { onSale: false, price: p.price, original: p.price };
    }
    function vsMoney(n) {
        const vc = window.veroCollections;
        try { return vc.money(n); } catch (e) { return '₪' + n; }
    }
    function vsProductHref(p, price) {
        const data = JSON.stringify({
            name: p.name, price: price, icon: p.icon, cover: p.cover || '',
            category: p.category || '', seller: p.seller, rating: p.rating || 4.5,
            type: (p._raw && p._raw.type) || (p.collection === 'interiors' ? 'art' : 'clothing')
        });
        return 'product-showcase.html?product=' + encodeURIComponent(data);
    }

    // Every typed word has to appear somewhere in the piece; a hit in the name
    // (best of all at its start) ranks above one in the seller or category.
    function vsMatchProducts(all, tokens) {
        if (!tokens.length) return all.map(p => ({ p, score: 0 }));
        const out = [];
        all.forEach(p => {
            const name = (p.name || '').toLowerCase();
            const hay = name + ' ' + (p.seller || '').toLowerCase() + ' ' + (p.category || '').toLowerCase() + ' ' + (p.collection || '');
            let score = 0;
            for (const t of tokens) {
                if (!hay.includes(t)) return;
                if (name.startsWith(t)) score += 4;
                else if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(name)) score += 3;
                else if (name.includes(t)) score += 2;
                else score += 1;
            }
            out.push({ p, score });
        });
        return out;
    }
    function vsSort(hits) {
        const price = h => vsPrice(h.p).price;
        const by = {
            rel: (a, b) => b.score - a.score || (b.p.createdAt || 0) - (a.p.createdAt || 0),
            low: (a, b) => price(a) - price(b),
            high: (a, b) => price(b) - price(a),
            new: (a, b) => (b.p.createdAt || 0) - (a.p.createdAt || 0)
        };
        return hits.slice().sort(by[vs.sort] || by.rel);
    }
    function vsMatchUsers(users, tokens) {
        if (!tokens.length) return users;
        return users.filter(u => tokens.every(t => u.name.toLowerCase().includes(t)))
            .sort((a, b) => a.name.toLowerCase().indexOf(tokens[0]) - b.name.toLowerCase().indexOf(tokens[0]));
    }

    // ---- Rows ----
    function vsProductRow(p, tokens) {
        const d = vsPrice(p);
        const thumb = p.cover ? `<img src="${vspEscape(p.cover)}" alt="" loading="lazy">` : vspEscape(p.icon || '');
        const sub = [p.seller, p.category].filter(Boolean).map(x => vsMark(x, tokens)).join(' · ');
        const price = d.onSale
            ? `<s>${vsMoney(d.original)}</s><em>${vsMoney(d.price)}</em>`
            : vsMoney(d.original);
        return `<a class="vs-row vs-hit" href="${vspEscape(vsProductHref(p, d.price))}">
                    <span class="vs-thumb">${thumb}</span>
                    <span class="vs-row-main"><b>${vsMark(p.name, tokens)}</b><small>${sub}</small></span>
                    <span class="vs-row-end">${price}</span>
                </a>`;
    }
    // Under each seller: a product card of one of their pieces (the newest).
    function vsUserCard(p) {
        if (!p) return '';
        const d = vsPrice(p);
        const pic = p.cover ? `<img src="${vspEscape(p.cover)}" alt="" loading="lazy">` : `<span class="vs-ucard-ic" aria-hidden="true">${vspEscape(p.icon || '🛍️')}</span>`;
        const price = d.onSale ? `<s>${vsMoney(d.original)}</s> <em>${vsMoney(d.price)}</em>` : vsMoney(d.original);
        return `<a class="vs-ucard vs-hit" href="${vspEscape(vsProductHref(p, d.price))}" data-icon="${vspEscape(p.icon || '🛍️')}">
                    <span class="vs-ucard-img">${pic}</span>
                    <span class="vs-ucard-name">${vspEscape(p.name)}</span>
                    <span class="vs-ucard-price">${price}</span>
                </a>`;
    }
    function vsUserRow(u, tokens, piece) {
        return `<div class="vs-ucell"><a class="vs-user vs-hit" href="#" data-vs="term" data-term="${vspEscape(u.name)}">
                    <span class="vs-ava" style="${vspAvatarStyle(u.name)}">${vspEscape(u.name[0] || '?')}</span>
                    <b>${vsMark(u.name, tokens)}</b>
                    <small>★ ${vspSellerRating(u.name)}</small>
                    <small>${u.items ? vsPieces(u.items) : 'No pieces yet'}</small>
                </a>${vsUserCard(piece)}</div>`;
    }
    function vsUsersHTML(list, tokens) {
        const newest = {};
        vsProducts().forEach(p => {
            if (!p.seller) return;
            const cur = newest[p.seller];
            if (!cur || (p.createdAt || 0) > (cur.createdAt || 0)) newest[p.seller] = p;
        });
        return `<div class="vs-users">` + list.map(u => vsUserRow(u, tokens, newest[u.name])).join('') + `</div>`;
    }
    function vsEmpty(q, what, picks) {
        const chips = picks.length
            ? `<div class="vs-chips">${picks.map(t => `<button class="vs-chip" type="button" data-vs="term" data-term="${vspEscape(t)}">${vspEscape(t)}</button>`).join('')}</div>` : '';
        return `<div class="vs-empty">
                    <div class="vs-empty-t">Nothing found</div>
                    <div class="vs-empty-m">No ${what} match “${vspEscape(q)}”.${picks.length ? '<br>Try another word, or one of these:' : '<br>Try another word.'}</div>
                    ${chips}
                </div>`;
    }

    // ---- Render ----
    function vsRender() {
        const page = document.getElementById('veroSearchPage');
        const body = document.getElementById('vsBody');
        if (!page || !body) return;
        const tokens = vsTokens(vs.q);
        const all = vsProducts();
        const users = vsUsers(all);
        const active = tokens.length > 0 || vsFilterOn(vs.f);   // showing results, not the starting point
        const popular = (VSP_POPULAR[vsArt() ? 'art' : 'clothing'] || [])
            .filter(t => !all.length || vsMatchProducts(all, [t.toLowerCase()]).length);

        const hits = vsMatchProducts(all, tokens);
        const narrowed = hits.filter(h => vsPass(h.p, vs.f));
        const userHits = vsMatchUsers(users, tokens);

        const landing = !active && !vs.step;
        if (landing) vs.tab = 'product';                        // the starting point has no tabs
        page.classList.toggle('landing', landing);
        page.classList.toggle('has-q', !!vs.q);
        page.classList.toggle('filtering', !!vs.step);
        const hdrName = document.getElementById('vsHdrName');
        if (hdrName) hdrName.textContent = vs.step ? 'Filter' : 'Search';
        page.querySelectorAll('.vs-tab').forEach(t => {
            const mine = t.dataset.tab;
            t.classList.toggle('on', mine === vs.tab);
            t.setAttribute('aria-selected', mine === vs.tab ? 'true' : 'false');
            t.querySelector('i').textContent = tokens.length ? (mine === 'product' ? narrowed.length : userHits.length) : '';
        });

        if (vs.step) { body.innerHTML = vsStepHTML(hits, narrowed.length); vs.hi = -1; return; }

        // The filter line: the Filter link, then each answer given (tap to remove).
        const f = vs.f;
        const applied = VS_STEPS.filter(st => f[st.key]).map(st => [st.key, '', vsLabel(st.key, f[st.key])]);
        const filterLine = `<div class="vs-chips vs-narrow">`
            + `<button class="vs-chip on" type="button" data-vs="f-open">Filter</button>`
            + applied.map(x => `<button class="vs-chip vs-applied" type="button" data-vs="f-drop" data-key="${x[0]}" data-val="${vspEscape(x[1])}" aria-label="Remove ${vspEscape(x[2])}">${vspEscape(x[2])}</button>`).join('')
            + `</div>`;

        let html = '', rails = [];
        if (vs.tab === 'user') {
            if (!tokens.length) {
                const top = users.slice().sort((a, b) => b.items - a.items).slice(0, 8);
                html = `<div class="vs-head">Suggested</div>` + vsUsersHTML(top, []);
            } else if (userHits.length) {
                html = `<div class="vs-head">Users <span>${userHits.length}</span></div>` + vsUsersHTML(userHits, tokens);
            } else {
                html = vsEmpty(vs.q, 'users', users.slice(0, 5).map(u => u.name));
            }
        } else if (!active) {
            html = vsLandingHTML(all, popular);
            rails = window.veroTopRail ? vsRails(all) : [];
        } else if (!hits.length) {
            html = vsEmpty(vs.q, 'pieces', popular.slice(0, 5));
        } else if (!narrowed.length) {
            html = filterLine + `<div class="vs-empty">
                    <div class="vs-empty-t">Nothing found</div>
                    <div class="vs-empty-m">No pieces match these choices.</div>
                    <div class="vs-chips"><button class="vs-chip" type="button" data-vs="f-clear">Clear filter</button></div>
                </div>`;
        } else {
            const sortLabel = (VS_SORTS.find(x => x[0] === vs.sort) || VS_SORTS[0])[1];
            const sorted = vsSort(narrowed);
            html += filterLine + `<div class="vs-head">${vsPieces(narrowed.length)}
                        <button class="vs-link" type="button" data-vs="sort">${sortLabel} ↕</button></div>`
                + vsCardsHTML(sorted.slice(0, vs.limit), tokens);
            if (sorted.length > vs.limit) html += `<button class="vs-more" type="button" data-vs="more">Show more</button>`;
        }
        body.innerHTML = html;
        body.querySelectorAll('.vs-rail').forEach((box, i) => window.veroTopRail(box, rails[i].list.slice(0, 12).map(vsRailPiece)));
        vs.hi = -1;
    }

    const SEARCH_MARKUP = `
        <div class="vsp-overlay" id="veroSearchPage" aria-hidden="true" role="dialog" aria-label="Search">
            <div class="vs-wrap">
                <div class="vs-top">
                    <div class="vs-hdr">
                        <button class="vs-hdr-back" type="button" data-vs="back" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
                    </div>
                    <div class="vs-barrow">
                        <label class="vs-bar">
                            ${VS_ICON.search}
                            <input id="vspInput" type="text" inputmode="search" enterkeyhint="search" data-usearch="done"
                                   placeholder="Search pieces, brands, people" autocomplete="off" autocapitalize="off" spellcheck="false">
                            <button class="vs-clear" type="button" data-vs="clear">Clear</button>
                        </label>
                    </div>
                    <div class="vs-tabs" role="tablist">
                        <button class="vs-tab on" type="button" role="tab" data-vs="tab" data-tab="product">Products<i></i></button>
                        <button class="vs-tab" type="button" role="tab" data-vs="tab" data-tab="user">Users<i></i></button>
                    </div>
                </div>
                <div class="vs-body" id="vsBody" aria-live="polite"></div>
            </div>
        </div>`;

    // The starting point: the trending words, six sellers, and the pieces by category.
    // [name, picture, how the picture sits in its circle]
    const VS_SELLERS = [
        ['Studio Noir', 'assets/hero/men-blazer.jpg', 'center'],
        ['Sole Society', 'assets/hero/slide-gender-men.jpg', 'center 90%'],
        ['Luxe Atelier', 'assets/hero/women-dress.jpg', 'center'],
        ['Vintage Vault', 'assets/hero/hero-clothing-film-poster.jpg', 'center 18%'],
        ['Atelier Noir', 'assets/hero/women-editorial.jpg', 'center'],
        ['Maison Lumiere', 'assets/hero/art-home.jpg', 'center']
    ];
    // Under them a slider for every category, the side on screen first. Small neighbours share one
    // ([title, side, the item types of the upload form in it]); a category that isn't here gets a slider of its own.
    const VS_RAILS = [
        ['Outerwear', 'clothing', 'Outerwear|Jackets|Blazers|Suit jackets|Leather jackets|Biker jackets|Bomber jackets|Denim jackets|Varsity jackets|Track jackets|Field jackets|Overshirts|Windbreakers|Gilets|Puffer jackets|Parkas|Coats|Trench coats'],
        ['Knitwear', 'clothing', 'Knitwear|Sweaters|Cardigans|Hoodies & sweatshirts'],
        ['Shirts, tops &amp; denim', 'clothing', 'Tops|T-shirts|Shirts|Blouses|Bodysuits|Corsets|Vests|Denim|Jeans'],
        ['Pants &amp; suits', 'clothing', 'Pants|Leggings|Wide-leg pants|Flared pants|Cargo pants|Chinos|Joggers|Culottes|Shorts|Bike shorts|Suits|Suit trousers|Tailored trousers'],
        ['Dresses &amp; sets', 'clothing', 'Dresses|Evening wear|Bridal|Skirts|Sets|Sets & co-ords|Jumpsuits & rompers|Kimonos|Activewear|Swimwear|Lingerie|Sleepwear & loungewear'],
        ['Shoes', 'clothing', 'Shoes|Sneakers|Boots|Ankle boots|Heels|Flats|Loafers|Sandals|Mules|Slides & slippers'],
        ['Bags &amp; accessories', 'clothing', 'Bags|Handbags|Shoulder bags|Crossbody bags|Tote bags|Clutches|Backpacks|Belt bags|Travel bags|Wallets|Cardholders|Accessories|Sunglasses|Optical frames|Hats|Caps|Beanies|Belts|Scarves|Gloves|Ties & bow ties|Hair accessories|Umbrellas|Keychains|Phone cases|Socks & tights'],
        ['Watches &amp; jewelry', 'clothing', 'Watches|Jewelry|Rings|Necklaces|Bracelets|Earrings|Brooches|Cufflinks'],
        ['Lighting', 'art', 'Lighting|Lamps|Candle holders'],
        ['Furniture', 'art', 'Furniture|Chairs|Tables'],
        ['Wall art', 'art', 'Wall Art|Painting|Oil painting|Acrylic painting|Watercolor|Gouache|Ink painting|Abstract painting|Portrait|Drawing|Charcoal & pencil|Pastel|Collage|Print|Screen print|Lithograph|Etching|Linocut & woodcut|Poster|Photography|Fine-art photo print|Vintage photograph|Mixed media|Digital art|Street art|NFT & digital print'],
        ['Sculpture', 'art', 'Sculpture|Bronze|Wood carving|Installation'],
        ['Ceramics &amp; mirrors', 'art', 'Ceramics|Porcelain|Glass|Vases|Mirrors|Decorative objects|Bookends'],
        ['Rugs &amp; textiles', 'art', 'Rugs|Textiles|Textile|Tapestry|Embroidery|Weaving']
    ];
    // The filled sliders: { title, list }.
    function vsRails(all) {
        const out = VS_RAILS.map(r => ({ title: r[0], side: r[1], names: r[2].toLowerCase().split('|'), list: [] }));
        all.forEach(p => {
            const name = String(vsAttr(p, 'product') || '').trim();
            if (!name) return;
            const side = p.collection === 'interiors' ? 'art' : 'clothing';
            let rail = out.find(r => r.side === side && r.names.includes(name.toLowerCase()));
            if (!rail) out.push(rail = { title: vspEscape(name), side: side, names: [name.toLowerCase()], list: [] });
            rail.list.push(p);
        });
        const mine = vsArt() ? 'art' : 'clothing';
        return out.filter(r => r.list.length).sort((a, b) => (b.side === mine) - (a.side === mine));
    }
    // A piece as the site's slider wants it (assets/top-rail.js).
    function vsRailPiece(p) {
        const d = vsPrice(p);
        return { href: vsProductHref(p, d.price), name: p.name, seller: p.seller, cover: p.cover, icon: p.icon,
            price: vsMoney(d.price), was: d.onSale ? vsMoney(d.original) : '', off: d.onSale ? d.percent : '' };
    }
    function vsSection(title, inner) { return `<section class="vs-sec"><h2 class="vs-sec-t">${title}</h2>${inner}</section>`; }
    function vsLandingHTML(all, popular) {
        let html = '';
        if (popular.length) html += vsSection('Trending', `<div class="vs-pills">`
            + popular.map(t => `<button class="vs-pill vs-hit" type="button" data-vs="term" data-term="${vspEscape(t)}">${vspEscape(t)}</button>`).join('') + `</div>`);
        html += vsSection('Sellers for you', `<div class="vs-sellers">` + VS_SELLERS.map(x =>
            `<button class="vs-seller vs-hit" type="button" data-vs="term" data-term="${vspEscape(x[0])}">
                <span class="vs-face" style="background-image:url('${x[1]}');background-position:${x[2]}"></span><b>${vspEscape(x[0])}</b>
            </button>`).join('') + `</div>`);
        if (window.veroTopRail) html += vsRails(all).map(r => vsSection(r.title, '<div class="vs-rail"></div>')).join('');
        return `<div class="vs-land">` + html + `</div>`;
    }
    function vsCardsHTML(list, tokens) {
        const vc = window.veroCollections;
        if (!vc || typeof vc.cardHTML !== 'function') return list.map(h => vsProductRow(h.p, tokens)).join('');
        if (!document.querySelector('link[href*="product-card.css"]')) {
            const l = document.createElement('link');
            l.rel = 'stylesheet'; l.href = 'product-card.css';
            document.head.appendChild(l);
        }
        return `<div class="vs-cards">` + list.map(h => vc.cardHTML(h.p)).join('') + `</div>`;
    }

    // One filter question as a page of capsules: the "any" answer first, then
    // the choices that still lead somewhere. The chosen one is filled in.
    function vsStepHTML(hits, total) {
        const asked = vsAsked();
        const step = asked.find(st => st.key === vs.step) || asked[0], key = step.key, cur = vs.f[key];
        const opts = [{ val: '', label: step.any }].concat(vsOptions(key, hits));
        const last = !vsNeighbour(key, 1, hits);
        return `<div class="vs-step" role="group" aria-labelledby="vsStepTitle">
                    <div class="vs-step-n">${asked.indexOf(step) + 1} / ${asked.length}</div>
                    <h2 class="vs-step-t" id="vsStepTitle" tabindex="-1">${step.title}</h2>
                    <div class="vs-opts">`
            + opts.map(o => `<button class="vs-opt${o.val === cur ? ' on' : ''}" type="button" data-vs="f-opt" data-val="${vspEscape(o.val)}"
                            aria-pressed="${o.val === cur ? 'true' : 'false'}">${vspEscape(o.label)}</button>`).join('')
            + `</div></div>
                <div class="vs-foot">
                    <div class="vs-navrow">
                        <button class="vs-nav" type="button" data-vs="back">‹ Back</button>
                        <button class="vs-nav vs-nav-next" type="button" data-vs="f-next">${last ? 'Show ' + vsPieces(total) : 'Next ›'}</button>
                    </div>
                    ${last ? '' : `<button class="vs-link" type="button" data-vs="f-done" aria-live="polite">Show ${vsPieces(total)}</button>`}
                </div>`;
    }
    // Move between pages: the current one fades out, the next fades in, and focus
    // lands on the new question so it is read out. '' leaves the filter for the results.
    function vsGo(step) {
        const page = document.getElementById('veroSearchPage');
        const body = document.getElementById('vsBody');
        if (!page || !body) return;
        const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        clearTimeout(vsGo.t);
        body.classList.add('vs-out');
        vsGo.t = setTimeout(() => {
            vs.step = step; vs.limit = VS_PAGE;
            vsRender();
            page.scrollTop = 0;
            body.classList.remove('vs-out');
            const title = document.getElementById('vsStepTitle');
            if (title) title.focus({ preventScroll: true });
        }, still ? 0 : 220);
    }
    function vsHits() { return vsMatchProducts(vsProducts(), vsTokens(vs.q)); }
    // An answer moves the process on by itself. Changing an earlier answer
    // clears the later ones, since their choices depended on it.
    function vsPickOption(val) {
        const keys = VS_STEPS.map(st => st.key), at = keys.indexOf(vs.step);
        if (at < 0) return;
        if (vs.f[vs.step] !== val) keys.slice(at + 1).forEach(k => { vs.f[k] = ''; });
        vs.f[vs.step] = val;
        if (vs.step === 'gender') vs.gOff = !val;
        vsUseProfileGender();
        vsRender();
        clearTimeout(vsGo.t);
        vsGo.t = setTimeout(() => vsGo(vsNeighbour(vs.step, 1, vsHits())), 240);
    }

    function vsSetQuery(q, focus) {
        const input = document.getElementById('vspInput');
        vs.q = q; vs.limit = VS_PAGE;
        if (input && input.value !== q) input.value = q;
        document.dispatchEvent(new CustomEvent('vero:searchtext', { detail: q }));   // for the search row in the header
        vsRender();
        const page = document.getElementById('veroSearchPage');
        if (page) page.scrollTop = 0;
        if (focus && input) input.focus();
    }
    // Arrow keys walk the rows on screen; the field keeps the caret.
    function vsMove(step) {
        const rows = [...document.querySelectorAll('#vsBody :is(.vs-hit, .tr-card)')];
        if (!rows.length) return;
        vs.hi = Math.max(-1, Math.min(rows.length - 1, vs.hi + step));
        rows.forEach((r, i) => r.classList.toggle('hi', i === vs.hi));
        if (vs.hi >= 0) rows[vs.hi].scrollIntoView({ block: 'nearest' });
    }

    function mountSearchPage() {
        if (document.getElementById('veroSearchPage')) return;
        const wrap = document.createElement('div');
        wrap.id = 'veroSearchPageRoot';
        wrap.innerHTML = SEARCH_MARKUP;
        document.body.appendChild(wrap);
        const page = document.getElementById('veroSearchPage');
        const input = document.getElementById('vspInput');

        input.addEventListener('input', () => { vs.q = input.value; vs.limit = VS_PAGE; vsRender(); });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); vsMove(1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); vsMove(-1); }
            else if (e.key === 'Enter') {
                e.preventDefault();
                const row = document.querySelectorAll('#vsBody :is(.vs-hit, .tr-card)')[vs.hi];
                if (row) { row.click(); return; }
                input.blur();              // drops the phone keyboard so the results show
            }
        });
        page.addEventListener('click', e => {
            const el = e.target.closest('[data-vs]');
            if (!el) return;
            const act = el.dataset.vs;
            if (act === 'back') { if (vs.step) vsGo(vsNeighbour(vs.step, -1, vsHits())); else window.veroCloseSearchPage(); }
            else if (act === 'clear') { e.preventDefault(); vsSetQuery('', true); }
            else if (act === 'tab') { vs.tab = el.dataset.tab; vs.limit = VS_PAGE; vsRender(); page.scrollTop = 0; }
            else if (act === 'term') {
                e.preventDefault(); vs.tab = 'product';
                if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();   // the results, not the keyboard
                vsSetQuery(el.dataset.term, false);
            }
            else if (act === 'f-open') vsGo(vsNeighbour('', 1, vsHits()));
            else if (act === 'f-done') { vsUseProfileGender(); vsGo(''); }
            else if (act === 'f-next') { vsUseProfileGender(); vsGo(vsNeighbour(vs.step, 1, vsHits())); }
            else if (act === 'f-opt') vsPickOption(el.dataset.val);
            else if (act === 'f-clear') { vs.f = vsNoFilter(); vs.limit = VS_PAGE; vsRender(); }
            else if (act === 'f-drop') {
                vs.f[el.dataset.key] = '';
                if (el.dataset.key === 'gender') vs.gOff = true;
                vs.limit = VS_PAGE; vsRender();
            }
            else if (act === 'sort') {
                const i = VS_SORTS.findIndex(s => s[0] === vs.sort);
                vs.sort = VS_SORTS[(i + 1) % VS_SORTS.length][0];
                vsRender();
            }
            else if (act === 'more') { vs.limit += VS_PAGE; vsRender(); }
        });
    }

    window.veroOpenSearchPage = function (opts) {
        mountSearchPage();
        const page = document.getElementById('veroSearchPage');
        const input = document.getElementById('vspInput');
        // Fresh each open: empty field, Products tab, the starting point below.
        vs = vsFresh();
        input.value = '';
        vsRender();
        vsEnsureData(vsRender);
        page.classList.add('is-set');          // to its starting place at once, then in from there
        page.classList.toggle('docked', !!(opts && opts.dock));   // under the header's search row (assets/header-search.js)
        void page.offsetWidth;
        page.classList.remove('is-set');
        void page.offsetWidth;
        page.classList.add('open');
        page.setAttribute('aria-hidden', 'false');
        page.scrollTop = 0;
        document.body.style.overflow = 'hidden';
        if (opts && opts.filter) {             // straight into the filter wizard
            const toFilter = function () { vsGo(vsNeighbour('', 1, vsHits())); };
            if (window.veroCollections) toFilter();                         // data already here (e.g. the feed)
            else vsEnsureData(function () { vsRender(); toFilter(); });      // otherwise wait for it
        } else {
            if (opts && opts.q) { input.value = opts.q; input.dispatchEvent(new Event('input')); }   // carry what was typed
            // No automatic focus: the keyboard comes up only when the field is tapped.
        }
    };
    // Open the search page directly on the product-filter wizard.
    window.veroOpenFilter = function () { window.veroOpenSearchPage({ filter: true }); };
    window.veroCloseSearchPage = function () {
        const page = document.getElementById('veroSearchPage');
        if (!page || !page.classList.contains('open')) return;
        page.classList.remove('open');
        page.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        const input = document.getElementById('vspInput');
        if (input) input.blur();
    };
    // Escape leaves the filter pages, then empties the search, then closes it.
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const page = document.getElementById('veroSearchPage');
        if (!page || !page.classList.contains('open')) return;
        if (vs.step) vsGo('');
        else if (vs.q || vsFilterOn(vs.f)) { vs.f = vsNoFilter(); vsSetQuery('', true); }
        else window.veroCloseSearchPage();
    });
})();
