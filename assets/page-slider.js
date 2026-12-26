/* ------------------------------------------------------------------
   moravchick — the pages slider (home): New Arrivals, Sale, Autumn,
   Magazine, Events — each as its page's hero photo, the one in the middle
   large, its neighbours smaller at the sides; the page's name in large type
   over the photo's corner. Tapping the photo in the middle opens it: it grows
   to fill the screen and the page opens on that same photo (its hero).
   Styles: assets/page-slider.css.     VeroPageSlider(el)
------------------------------------------------------------------ */
(function () {
    'use strict';
    var PAGES_FASHION = [
        { t: 'New Arrivals', e: 'Just in', img: 'assets/hero/slide-fashion-new.jpg', url: 'category.html?cat=new', h: .85 },
        { t: 'Sale', e: 'Up to 50% off', img: 'assets/hero/slide-fashion-sale.jpg', url: 'category.html?cat=sale', h: .85 },
        { t: 'Winter', e: 'The season', img: 'assets/hero/slide-fashion-winter.jpg', url: 'category.html?cat=autumn', h: .85 },
        { t: 'Magazine', e: 'Editorial', img: 'assets/hero/slide-fashion-magazine.jpg', url: 'category.html?cat=magazine', h: .85 },
        { t: 'Events', e: 'What’s on', img: 'assets/hero/slide-fashion-events.jpg', url: 'events.html', h: 1 },
        { t: 'Donations', e: 'Free to a good home', img: 'assets/hero/slide-fashion-donations.jpg', url: 'donations.html?side=fashion', h: .85 },
        { t: 'Plans', e: 'Free · Premium · Luxury', img: 'assets/hero/slide-fashion-plans.jpg', url: 'plans.html', h: .85, dme: true }
    ];
    // Art & Home shows its own pages in the same cards (same order of roles: new, sale, then the shop's rooms, last the plans).
    var PAGES_ART = [
        { t: 'New Arrivals', e: 'Just in', img: 'assets/hero/slide-art-new.jpg', url: 'category.html?cat=art-new', h: .85 },
        { t: 'Sale', e: 'Up to 50% off', img: 'assets/hero/slide-art-sale.jpg', url: 'category.html?cat=art-sale', h: .85 },
        { t: 'Interiors', e: 'The collection', img: 'assets/hero/slide-art-interiors.jpg', url: 'category.html?cat=interiors', h: .85 },
        { t: 'Sculpture', e: 'In the round', img: 'assets/hero/slide-art-sculpture.jpg', url: 'category.html?cat=sculpture', h: .85 },
        { t: 'Wall Art', e: 'Canvas & prints', img: 'assets/hero/slide-art-wall-art.jpg', url: 'category.html?cat=wall-art', h: .85 },
        { t: 'Donations', e: 'Free to a good home', img: 'assets/hero/slide-art-donations.jpg', url: 'donations.html?side=art', h: .85 },
        { t: 'Plans', e: 'Free · Premium · Luxury', img: 'assets/hero/slide-art-plans.jpg', url: 'plans.html', h: .85, dme: true }
    ];
    var isArt = function () { return document.body && document.body.getAttribute('data-mode') === 'art'; };
    var PAGES = (isArt() ? PAGES_ART : PAGES_FASHION).map(function (p) { return Object.assign({}, p); });

    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The page a card opens, carrying the card's own photo (ph=) so the page opens on that same photo —
    // in the live window inside the card and after the zoom — not on the page's usual hero.
    function dest(p, embed) {
        var u = p.url, j = function (k, v) { u += (u.indexOf('?') < 0 ? '?' : '&') + k + '=' + v; };
        if (/^assets\/hero\//.test(p.img)) j('ph', encodeURIComponent(p.img));
        if (embed) j('embed', '1');
        return u;
    }

    // The zoom has already carried the page in, so the site's usual page change (old page slides
    // left, new one slides in from the right — motion.js) would show the page twice: skip it.
    var leaving = 0;
    window.addEventListener('pageswap', function (e) {
        if (e.viewTransition && leaving && Date.now() - leaving < 8000) { try { e.viewTransition.skipTransition(); } catch (x) {} }
    });
    function leaveTo(u) { leaving = Date.now(); location.href = u; }

    window.VeroPageSlider = function (el) {
        if (!el) return;
        el.classList.add('pgs');
        el.innerHTML = '<div class="pgs-cap" aria-hidden="true"><span class="pgs-e"></span><b class="pgs-t"></b></div>' +
            '<div class="pgs-rail" role="list">' + PAGES.map(function (p, i) {
                return '<a class="pgs-c" role="listitem" href="' + esc(dest(p)) + '" data-i="' + i + '" aria-label="' + esc(p.t) + '"><i style="background-image:url(\'' + p.img + '\')"><iframe class="pgs-win" tabindex="-1" scrolling="no" aria-hidden="true" title=""></iframe></i><span class="pgs-frost" aria-hidden="true"></span>' + (p.dme ? '<span class="pgs-dme" aria-hidden="true"></span>' : '') + '</a>';
            }).join('') + '</div>' +
            '<div class="pgs-foot"><span class="pgs-n"></span><span class="pgs-go">Open &rarr;</span></div>';
        var rail = el.querySelector('.pgs-rail'), cards = [].slice.call(el.querySelectorAll('.pgs-c')), cap = el.querySelector('.pgs-cap');
        var cur = -1, raf = 0;
        cap.style.setProperty('--dir', 1);
        // The title comes into its place when the slider scrolls into view.
        if (!reduce && 'IntersectionObserver' in window) {
            measureGap(); cap.classList.add('pre');
            var io = new IntersectionObserver(function (es) {
                if (!es.some(function (e) { return e.isIntersecting; })) return;
                io.disconnect();
                cap.classList.add('enter'); void cap.offsetWidth; cap.classList.remove('pre');
                setTimeout(function () { cap.classList.remove('enter'); }, 1000);
            }, { threshold: .35 });
            io.observe(el);
        }

        var opening = false, winOK = [];
        // Each card is a window onto its page: the page itself, at full size, shown small and cropped by the card.
        function ws() { return (cards[0].offsetWidth || 1) / (window.innerWidth || 390); }
        function loadWin(i) {
            if (i < 0 || i >= PAGES.length || reduce) return;
            var f = cards[i].querySelector('.pgs-win'); if (!f || f.getAttribute('src')) return;
            f.addEventListener('load', function () {
                // the window shows the page's photo only: its title and words stay off the card
                try { var st = f.contentDocument.createElement('style'); st.id = 'pgsHide'; st.textContent = '.cat-hero-copy,.lh-copy{opacity:0!important;transform:translateY(28px)!important}'; f.contentDocument.head.appendChild(st); } catch (e) {}
                winOK[i] = true; f.classList.add('ok');
            });
            f.src = dest(PAGES[i], true);
        }
        function sizeWins() { var k = ws(); cards.forEach(function (c) { var f = c.querySelector('.pgs-win'); if (f && !c.classList.contains('win-open')) f.style.transform = 'scale(' + k.toFixed(4) + ')'; }); }
        function center(i) { var c = cards[i]; return c.offsetLeft + c.offsetWidth / 2 - rail.clientWidth / 2; }
        // The page's name goes down behind the photo as soon as the slider moves, and only once the
        // slide has arrived (the swipe has stopped) does the new name rise up from behind it.
        var capT = 0, want = 0;
        function commitCap() {
            var i = want, p = PAGES[i], first = cur < 0, changed = i !== cur; measureGap();
            cap.style.setProperty('--dir', i > cur ? 1 : -1); cur = i;
            if (changed) {
                // Tell the feed which page is in front, so the pieces slider under it can follow.
                window.__pgsCur = p.url; try { window.dispatchEvent(new CustomEvent('vero:page', { detail: { i: i, url: p.url, t: p.t } })); } catch (e) {}
                el.querySelector('.pgs-n').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(PAGES.length).padStart(2, '0');
                el.querySelector('.pgs-go').textContent = p.t + ' \u2192';
            }
            if (first || reduce) { cap.querySelector('.pgs-e').textContent = p.e; cap.querySelector('.pgs-t').textContent = p.t; cap.classList.remove('out'); return; }
            cap.querySelector('.pgs-e').textContent = p.e; cap.querySelector('.pgs-t').textContent = p.t;
            cap.classList.remove('in'); void cap.offsetWidth; cap.classList.remove('out');   // rises from behind the photo
        }
        // How far the photo's top edge is below the name: the name travels that far, and is cut off there.
        function measureGap() {
            var c = cards[want < 0 ? 0 : want]; if (!c) return;
            var g = c.getBoundingClientRect().top - cap.getBoundingClientRect().bottom;
            cap.style.setProperty('--cg', Math.max(0, Math.round(g)) + 'px');
        }
        window.addEventListener('resize', function () { if (!cap.classList.contains('out')) measureGap(); });
        function setCap(i) {
            want = i; if (!cap.classList.contains('out')) measureGap();
            if (cur < 0 || reduce) { commitCap(); return; }
            if (i !== cur || cap.classList.contains('out')) { cap.classList.add('out'); clearTimeout(capT); capT = setTimeout(commitCap, 280); }
        }
        // The entrance: a zoom parallax. As the slider scrolls into view the photos start enlarged and
        // lowered, the outer ones more than the middle one, and settle into their places (scroll-linked).
        function enter() {
            if (reduce) return 1;
            var r = el.getBoundingClientRect(), vh = window.innerHeight || 800;
            var p = (vh * 0.98 - r.top) / (vh * 0.62);
            p = Math.max(0, Math.min(1, p));
            return 1 - Math.pow(1 - p, 3);
        }
        // The one in the middle at full size; the further a photo is from the middle, the smaller and paler,
        // and pulled in toward the middle so the photos stay close together.
        var GAP = 8, BEST = 0, settle = 0;
        function measure() { GAP = parseFloat(getComputedStyle(rail).columnGap) || 8; sizeWins(); }
        // Card sizes and places are read once (and on resize), never inside the scroll frame.
        var CW = [], CX = [], RW = 0;
        function geo() { RW = rail.clientWidth; cards.forEach(function (c, i) { CW[i] = c.offsetWidth || 1; CX[i] = c.offsetLeft + CW[i] / 2; }); }
        var near = true;   // only work while the slider is on or near the screen
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) ask(); }, { rootMargin: '200px 0px' }).observe(el);
        function ask() { if (!raf) raf = requestAnimationFrame(frame); }
        function frame() {
            raf = 0;
            if (opening) return;
            if (!CW.length || !RW) geo();
            var mid = rail.scrollLeft + RW / 2, best = 0, bd = 1e9;
            var gap = GAP, pe = enter(), un = 1 - pe;
            cards.forEach(function (c, i) {
                var w = CW[i], sd = (CX[i] - mid) / (w + gap), d = Math.abs(sd), k = Math.min(d, 1.2);
                var sgn = sd < 0 ? -1 : 1, sc = 1 - k * .24;
                var pull = -sgn * w * (1 - sc) / 2;                          // the shrunk photo keeps its gap to the one before it
                var dd = Math.min(d, 2);
                var z = 1 + un * (.26 + .2 * dd);                            // entrance: outer photos zoom more (depth)
                var ty = un * (34 + 26 * dd);
                c.style.transform = 'translate3d(' + pull.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + (sc * z).toFixed(3) + ')';
                c.style.opacity = ((1 - Math.min(d, 1) * .12) * (.2 + .8 * pe)).toFixed(3);
                // the slides off the middle are behind frosted glass; it clears as a slide reaches the middle
                var fr = Math.max(0, Math.min(1, (d - .12) / .6)); fr = fr * fr * (3 - 2 * fr);
                c.lastChild.style.opacity = fr.toFixed(3);
                // the photo drifts inside its frame a little slower than the frame itself
                // zoom parallax on every slide: the photo arrives enlarged and shifted, and settles as the slide reaches the middle
                var ez = Math.min(d, 1.3);
                c.firstChild.style.transform = 'translate3d(' + (-Math.max(-1.3, Math.min(1.3, sd)) * 13).toFixed(2) + '%,' + (-un * 6).toFixed(1) + '%,0) scale(' + (1.16 + un * .14 + ez * .3).toFixed(3) + ')';
                if (d < bd) { bd = d; best = i; }
            });
            cards.forEach(function (c, i) { c.classList.toggle('on', i === best); });
            setCap(best); BEST = best;
            clearTimeout(settle); settle = setTimeout(function () { loadWin(BEST); }, 700);   // one live window, for the card at rest in the middle, once the swipe has stopped
        }
        rail.addEventListener('scroll', ask, { passive: true });
        window.addEventListener('resize', function () { measure(); geo(); frame(); }); measure();
        window.addEventListener('scroll', function () { if (near) ask(); }, { passive: true });   // the entrance follows the page scroll

        // Open: the middle photo grows to fill the screen (to the page's hero height), then the page opens.
        function openCard(i) {
            var c = cards[i], r = c.getBoundingClientRect(), p = PAGES[i];
            // the card is a live window: it grows to fill the screen, and the page is already in it
            if (!reduce) {
                loadWin(i);
                var f = c.querySelector('.pgs-win'), inn = c.firstChild;
                var ph = document.createElement('div'); ph.className = 'pgs-ph'; rail.insertBefore(ph, c);
                opening = true; document.documentElement.classList.add('pgs-opening');
                // As in a print layout: the photo grows out of its slot to the full screen in one move — the card is laid over the
                // whole screen at once and clipped to its slot; the clip opens while the content settles from the card's scale to 1:1.
                // Transform and clip only, nothing re-laid-out, so it stays smooth.
                var k = ws(), z0 = parseFloat((getComputedStyle(inn).transform.match(/matrix\(([^,]+)/) || [])[1]) || 1.16;
                var W = innerWidth, H = innerHeight;
                c.classList.add('win-open');
                c.style.left = '0px'; c.style.top = '0px'; c.style.width = W + 'px'; c.style.height = H + 'px';
                c.style.transform = 'none'; c.style.opacity = 1;
                f.style.transform = 'none';
                var tx = r.left + r.width / 2 * (1 - z0), ty = r.top + r.height / 2 * (1 - z0);
                var from = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + (z0 * k).toFixed(4) + ')';
                var clip0 = 'inset(' + r.top.toFixed(1) + 'px ' + (W - r.right).toFixed(1) + 'px ' + (H - r.bottom).toFixed(1) + 'px ' + r.left.toFixed(1) + 'px round 4px)';
                inn.style.cssText += ';width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;transform:' + from;
                c.style.clipPath = clip0;
                cards.forEach(function (n, k2) { if (k2 !== i) { n.style.setProperty('--away', k2 < i ? -1 : 1); n.classList.add('away'); } });
                [].forEach.call(el.querySelectorAll('.pgs-cap, .pgs-n, .pgs-go'), function (n) { n.classList.add('fade'); });
                var EZ = 'cubic-bezier(.7,0,.18,1)', DUR = 950;
                inn.animate([{ transform: from }, { transform: 'translate(0px,0px) scale(1)' }], { duration: DUR, easing: EZ, fill: 'forwards' });
                // zoom parallax: while the frame opens, the page inside it pulls back from a deeper zoom, so the photo travels less than its frame
                f.style.transformOrigin = '50% ' + (r.top + r.height / 2 - ty).toFixed(1) / (z0 * k) / H * 100 + '%';
                f.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: DUR + 250, easing: 'cubic-bezier(.22,.8,.2,1)', fill: 'forwards' });
                c.animate([{ clipPath: clip0 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: DUR, easing: EZ, fill: 'forwards' });
                // the page's own title comes onto the photo as it lands
                try { var hs = f.contentDocument.getElementById('pgsHide'); if (hs) hs.textContent = '.cat-hero-copy,.lh-copy{transition:opacity .7s ease .5s,transform 1s cubic-bezier(.22,1,.36,1) .45s!important}'; } catch (e) {}
                var t0 = Date.now(), sent = false;
                (function go() {
                    var t = Date.now() - t0;
                    if (sent || t < 1050) { if (!sent) setTimeout(go, 50); return; }
                    // go when the page inside the window has loaded (or after 2.6s whatever happens)
                    if (!winOK[i] && t < 2600) { setTimeout(go, 60); return; }
                    sent = true;
                    var tm = 0;
                    try { var im = f.contentDocument.querySelector('.cat-hero-img, .lh-img'); var an = im && im.getAnimations()[0]; if (an) tm = Math.round(+an.currentTime || 0); } catch (e) {}
                    try { sessionStorage.setItem('pgs_quiet', String(Date.now())); sessionStorage.setItem('pgs_drift', String(tm)); } catch (e) {}
                    if (!winOK[i]) handoff();
                    leaveTo(dest(p));
                })();
                return;
            }
            var veil = document.createElement('div'); veil.className = 'pgs-veil'; document.body.appendChild(veil);
            var hh = 'calc(var(--app-h, 100svh) * ' + p.h + ')';
            var handoff = function () { try { sessionStorage.setItem('pgs_handoff', JSON.stringify({ img: p.img, h: hh, z: (p.h < 1 ? 1.08 : 1), t: Date.now() })); } catch (e) {} };
            // reduced motion: a plain cross-fade, no zoom
            if (reduce) { veil.classList.add('cross'); requestAnimationFrame(function () { veil.classList.add('go'); }); setTimeout(function () { handoff(); leaveTo(dest(p)); }, 460); return; }
            var o = document.createElement('div');
            o.className = 'pgs-zoom';
            o.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;overflow:hidden';
            // the photo inside keeps the card's own zoom at first, and settles on the page hero's starting zoom (1.08)
            var m = (getComputedStyle(c.firstChild).transform.match(/matrix\(([^,]+)/) || [])[1];
            var inner = document.createElement('i');
            inner.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;background:#e8e5e0 url(\'' + p.img + '\') center/cover no-repeat;transform:scale(' + (+m || 1.16) + ');transition:transform .85s cubic-bezier(.22,1,.36,1);border-radius:0 !important';
            o.appendChild(inner);
            // the destination page, loaded as a layer behind: it rises into place (parallax) while the photo grows over it
            var fr = document.createElement('iframe');
            fr.className = 'pgs-page'; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
            fr.src = dest(p, true);
            var loaded = false; fr.addEventListener('load', function () { loaded = true; });
            document.body.appendChild(fr);
            document.body.appendChild(o);
            c.classList.add('hold');
            cards.forEach(function (n, k) { if (k !== i) { n.style.setProperty('--away', k < i ? -1 : 1); n.classList.add('away'); } });
            [].forEach.call(el.querySelectorAll('.pgs-cap, .pgs-n, .pgs-go'), function (n) { n.classList.add('fade'); });
            requestAnimationFrame(function () { requestAnimationFrame(function () {
                o.classList.add('go');
                o.style.cssText = 'left:0;top:0;width:100vw;height:' + hh + ';overflow:hidden';
                inner.style.transform = 'scale(' + (p.h < 1 ? 1.08 : 1) + ')';
                fr.classList.add('go');
            }); });
            // once the photo has grown and the page behind it is ready, the photo melts into it; then the real page takes over
            var t0 = Date.now(), done = false;
            (function wait() {
                var t = Date.now() - t0;
                if (!done && t >= 850 && loaded) {
                    done = true; o.classList.add('melt');
                    setTimeout(function () { try { sessionStorage.setItem('pgs_quiet', String(Date.now())); } catch (e) {} leaveTo(dest(p)); }, 520);
                } else if (!done && t > 3000) { done = true; handoff(); leaveTo(dest(p)); }
                else if (!done) setTimeout(wait, 40);
            })();
        }
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.pgs-c'); if (!c) return;
            e.preventDefault();
            var i = +c.dataset.i;
            if (i !== cur) rail.scrollTo({ left: center(i), behavior: reduce ? 'auto' : 'smooth' });
            else openCard(i);
        });
        el.querySelector('.pgs-go').addEventListener('click', function () { openCard(cur); });
        // Back from the page (restored from the back/forward cache): no leftover zoom.
        window.addEventListener('pageshow', function () {
            [].forEach.call(document.querySelectorAll('.pgs-zoom, .pgs-veil, .pgs-page'), function (n) { n.remove(); });
            // the way back: the photo returns to its slot, neighbours and labels slide back in
            cards.forEach(function (n) { n.classList.remove('away', 'hold', 'win-open', 'go'); n.style.left = n.style.top = n.style.width = n.style.height = n.style.clipPath = ''; n.getAnimations().forEach(function (a) { a.cancel(); }); var ii = n.firstChild; ii.getAnimations().forEach(function (a) { a.cancel(); }); ii.style.width = ii.style.height = ii.style.transformOrigin = ''; var ff = n.querySelector('.pgs-win'); if (ff) ff.getAnimations().forEach(function (a) { a.cancel(); }); });
            [].forEach.call(rail.querySelectorAll('.pgs-ph'), function (n) { n.remove(); });
            el.classList.add('pgs-back'); setTimeout(function () { el.classList.remove('pgs-back'); }, 900);
            opening = false; document.documentElement.classList.remove('pgs-opening'); sizeWins(); geo(); frame();
            [].forEach.call(el.querySelectorAll('.fade'), function (n) { n.classList.remove('fade'); });
        });
        // Clothing / Art switch: the same six cards take the other mode's pages (photo, name, link, marker).
        function refresh() {
            var src = isArt() ? PAGES_ART : PAGES_FASHION;
            if (PAGES[0].url === src[0].url && PAGES[2].url === src[2].url) return;
            src.forEach(function (n, i) { PAGES[i] = Object.assign({}, n); });
            cards.forEach(function (c, i) {
                var p = PAGES[i], im = c.querySelector('i'), f = c.querySelector('.pgs-win'), d = c.querySelector('.pgs-dme');
                c.setAttribute('href', dest(p)); c.setAttribute('aria-label', p.t);
                if (im) im.style.backgroundImage = "url('" + p.img + "')";
                if (f) { f.removeAttribute('src'); f.classList.remove('ok'); }
                winOK[i] = false;
                if (p.dme && !d) { var m = document.createElement('span'); m.className = 'pgs-dme'; m.setAttribute('aria-hidden', 'true'); c.appendChild(m); }
                if (!p.dme && d) d.remove();
            });
            var keep = cur < 0 ? 0 : cur; cur = -1; setCap(keep); frame();
        }
        try { new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] }); } catch (e) {}
        refresh();
        frame();
    };
})();
