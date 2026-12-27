/* Shared by z-home, z-buyer and z-seller: icons, the bottom bar, the person's own numbers. */
(function () {
    'use strict';
    var P = {
        menu: 'M4 7h16M4 12h16M4 17h16', bag: 'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.5-3.6 4.3-5 7.5-5s6 1.4 7.5 5',
        home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', chat: 'M4 5h16v11H9l-5 4z', plus: 'M12 5v14M5 12h14', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', arrow: 'M5 12h14M13 6l6 6-6 6',
        heart: 'M12 20s-8-4.8-8-10.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15.2 12 20 12 20z', tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.1', chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
        people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c1-3.5 3.3-5 6-5s5 1.5 6 5M16 5a3 3 0 0 1 0 6M17 15c2 .5 3.3 2 4 5', cal: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
        gift: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-5-1-4-6-1-4l1 4c5-1 4-6 1-4z', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
        box: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', draft: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6', paint: 'M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16z', star: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z'
    };
    var icon = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; };
    var read = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    var count = function (k) { var v = read(k, []); return Array.isArray(v) ? v.length : Object.keys(v || {}).length; };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
    function fill(root) {
        root.querySelectorAll('[data-i]').forEach(function (e) { e.insertAdjacentHTML(e.hasAttribute('data-after') ? 'beforeend' : 'afterbegin', icon(e.dataset.i)); });
        root.querySelectorAll('[data-count]').forEach(function (e) { var n = count(e.dataset.count); e.textContent = e.hasAttribute('data-badge') && !n ? '' : n; });
    }
    function nav(here) {
        var link = function (key, href, ic, label) { return '<a href="' + href + '"' + (here === key ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + label + '</span></a>'; };
        document.body.insertAdjacentHTML('beforeend', '<nav class="nav" aria-label="Main">' + link('home', 'z-home.html', 'home', 'Home') + link('chat', 'chats.html', 'chat', 'Chats') +
            '<a class="plus" href="product-upload.html" aria-label="Add a piece">' + icon('plus') + '</a>' + link('saved', 'wishlist.html', 'heart', 'Saved') + link('me', 'z-buyer.html', 'user', 'Me') + '</nav>');
    }
    function person(kind) {
        var p = read(kind === 'seller' ? 'vero_seller_profile' : 'vero_profile', {}) || {}, name = p.name || (kind === 'seller' ? 'My store' : 'Your name');
        var av = document.getElementById('av');
        if (av) av.innerHTML = p.avatarImg ? '<img src="' + esc(p.avatarImg) + '" alt="">' : esc(name.trim().charAt(0).toUpperCase());
        var n = document.getElementById('name'); if (n) n.textContent = name;
        var b = document.getElementById('bio'); if (b && p.bio) b.textContent = p.bio;
    }
    window.zan = { nav: nav, fill: fill, person: person, icon: icon, read: read, esc: esc };
    fill(document);
})();
