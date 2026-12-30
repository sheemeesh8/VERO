/* ------------------------------------------------------------------
   moravchick — the Social links tab of both profiles: the networks side
   by side, each with a line to type on, and a green ✓ under its icon once
   what stands there reads as a link of that network (a full link, or a
   username). Only the form is checked: a static site cannot ask a network
   whether the account exists.

     veroSocial.parse('instagram', text)  -> { ok, url, empty }
     veroSocial.mount(box, { nets, get, set, shown, setShown }) -> { refresh }

   Styles: assets/social-links.css.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var NETS = {
        instagram: { name: 'Instagram', hosts: ['instagram.com', 'instagr.am'], handle: /^[\w.]{1,30}$/, base: 'https://instagram.com/',
            icon: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none"/>' },
        tiktok: { name: 'TikTok', hosts: ['tiktok.com'], handle: /^[\w.]{2,24}$/, base: 'https://tiktok.com/@',
            icon: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2 4.3 5 4.6"/>' },
        facebook: { name: 'Facebook', hosts: ['facebook.com', 'fb.com', 'fb.me'], handle: /^[A-Za-z0-9.]{5,50}$/, base: 'https://facebook.com/',
            icon: '<path d="M14.5 8.5V7a1.5 1.5 0 0 1 1.5-1.5h1.5v-3H15A4 4 0 0 0 11 6.5v2H8.5v3H11v10h3.5v-10h2.6l.4-3z"/>' },
        twitter: { name: 'X (Twitter)', short: 'X', hosts: ['x.com', 'twitter.com'], handle: /^\w{1,15}$/, base: 'https://x.com/',
            icon: '<path d="M4.5 4.5h3.6l11.4 15h-3.6zM4.8 19.5l5.8-6.4M13.6 10.8l5.6-6.3"/>' },
        youtube: { name: 'YouTube', hosts: ['youtube.com', 'youtu.be'], handle: /^[\w.-]{3,30}$/, base: 'https://youtube.com/@',
            icon: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.3 9.6v4.8l4.2-2.4z"/>' },
        pinterest: { name: 'Pinterest', hosts: ['pinterest.com', 'pin.it'], handle: /^\w{3,30}$/, base: 'https://pinterest.com/',
            icon: '<circle cx="12" cy="12" r="8.5"/><path d="M11.6 10.5l-2.4 9.6M9.2 13.6a3.6 3.6 0 1 1 6.4-2.2c0 2.2-1.2 3.8-2.8 3.8-.9 0-1.6-.5-1.9-1.2"/>' },
        whatsapp: { name: 'WhatsApp', hosts: ['wa.me', 'whatsapp.com'], phone: true,
            icon: '<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8l-1.2 4.2 4.3-1.1A8.5 8.5 0 1 0 12 3.5z"/><path d="M9 8.6c-.3 2.8 3.6 6.8 6.4 6.4l.8-1.3-2-1-.9.9c-1.2-.4-2.2-1.4-2.6-2.6l.9-.9-1-2z"/>' },
        website: { name: 'Website', site: true,
            icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 4 5.5 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.5-4-9s1.4-6.5 4-9z"/>' }
    };
    function yes(url) { return { ok: true, url: url, empty: false }; }
    function no(v) { return { ok: false, url: '', empty: !v }; }
    function asUrl(v) { try { return new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v); } catch (e) { return null; } }
    function phone(v) {
        var d = v.replace(/\D/g, '');
        if (d.indexOf('00') === 0) d = d.slice(2); else if (d.charAt(0) === '0') d = '972' + d.slice(1);   // a local number is an Israeli one
        return d.length >= 9 && d.length <= 15 ? yes('https://wa.me/' + d) : no(v);
    }
    function parse(net, raw) {
        var n = NETS[net], v = String(raw == null ? '' : raw).trim();
        if (!v || !n) return no(v);
        if (n.phone && /^\+?[\d\s().-]+$/.test(v)) return phone(v);
        if (/\s/.test(v)) return no(v);
        var low = v.toLowerCase();
        var linkish = n.site || /^https?:\/\//.test(low) || /^www\./.test(low) || /^[a-z0-9-]+(\.[a-z0-9-]+)+[\/?#]/.test(low) ||
            (n.hosts || []).some(function (h) { return low === h; });
        if (!linkish) {
            if (n.phone) return no(v);
            var name = v.replace(/^@/, '');
            return n.handle.test(name) ? yes(n.base + name) : no(v);
        }
        var u = asUrl(v);
        if (!u || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(u.hostname)) return no(v);
        if (n.site) return yes(u.href);
        var host = u.hostname.toLowerCase();
        if (!n.hosts.some(function (h) { return host === h || host.slice(-h.length - 1) === '.' + h; })) return no(v);
        return u.pathname.replace(/\/+$/, '') || u.search ? yes(u.href) : no(v);        // the network's front door is nobody's page
    }

    var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.7 2.6L12 5.6"/></svg>';
    function mount(box, o) {
        if (!box) return { refresh: function () {} };
        var sw = !!o.shown;
        box.innerHTML = '<div class="vsl">' + o.nets.map(function (k) {
            var n = NETS[k];
            return '<div class="vsl-item" data-net="' + k + '">' +
                '<a class="vsl-ico" target="_blank" rel="noopener noreferrer" aria-label="' + n.name + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + n.icon + '</svg></a>' +
                '<span class="vsl-mark" aria-live="polite"></span>' +
                '<input class="vsl-in" type="text" inputmode="' + (n.phone ? 'tel' : 'url') + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" dir="ltr"' +
                    ' placeholder="' + (n.short || n.name) + '" aria-label="' + n.name + (n.phone ? ' number or link' : n.site ? ' address' : ' username or link') + '">' +
                (sw ? '<label class="sw vsl-sw"><input type="checkbox" aria-label="Show ' + n.name + ' on the storefront"><span class="track"></span></label>' : '') +
                '</div>';
        }).join('') + '</div><p class="vsl-note">A green ✓ means the link is written correctly.</p>';
        var items = [].slice.call(box.querySelectorAll('.vsl-item'));
        function paint(item, settled) {
            var k = item.getAttribute('data-net'), input = item.querySelector('.vsl-in'), got = parse(k, input.value);
            var ico = item.querySelector('.vsl-ico'), mark = item.querySelector('.vsl-mark');
            var bad = !got.ok && !got.empty && settled;              // not scolded while still typing
            item.classList.toggle('is-ok', got.ok);
            item.classList.toggle('is-bad', bad);
            if (got.ok) ico.href = got.url; else ico.removeAttribute('href');
            var want = got.ok ? 'ok' : bad ? 'bad' : '';
            if (mark.getAttribute('data-state') !== want) {
                mark.setAttribute('data-state', want);
                mark.innerHTML = got.ok ? CHECK : bad ? '!' : '';
                if (want) mark.setAttribute('aria-label', NETS[k].name + (got.ok ? ': link looks right' : ': this is not a ' + NETS[k].name + ' link'));
                else mark.removeAttribute('aria-label');
            }
        }
        function refresh() {
            items.forEach(function (item) {
                var k = item.getAttribute('data-net'), input = item.querySelector('.vsl-in');
                if (input !== document.activeElement) input.value = o.get(k) || '';
                var box = item.querySelector('.vsl-sw input');
                if (box) { box.checked = !!o.shown(k); item.classList.toggle('is-off', !box.checked); }
                paint(item, input !== document.activeElement);
            });
        }
        items.forEach(function (item) {
            var k = item.getAttribute('data-net'), input = item.querySelector('.vsl-in'), box = item.querySelector('.vsl-sw input');
            input.addEventListener('input', function () { o.set(k, input.value.trim()); paint(item, false); });
            input.addEventListener('blur', function () { paint(item, true); });
            input.addEventListener('focus', function () { item.classList.remove('is-bad'); paint(item, false); });
            if (box) box.addEventListener('change', function () { item.classList.toggle('is-off', !box.checked); o.setShown(k, box.checked); });
        });
        refresh();
        return { refresh: refresh };
    }

    window.veroSocial = { parse: parse, mount: mount };
})();
