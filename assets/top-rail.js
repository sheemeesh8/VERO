/* ------------------------------------------------------------------
   moravchick — the first slider of a page, as the one under the home hero:
   each piece on the page itself (no tile), its name, seller and price
   centred under it, two to a slide, with a mark under it for each slide.
   Styles: assets/top-rail.css.

     veroTopRail(box, pieces)     pieces: { href, name, seller, cover, icon, price, was, off }
   (price and was are ready to read, such as ₪120)
------------------------------------------------------------------ */
(function () {
    'use strict';
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function card(p) {
        return '<a class="tr-card' + (p.was ? ' is-sale' : '') + '" href="' + esc(p.href) + '" title="' + esc(p.name) + '">' +
            '<div class="tr-img">' + (p.off ? '<span class="tr-pct">-' + esc(p.off) + '%</span>' : '') +
                (p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="tr-emoji" aria-hidden="true">' + esc(p.icon || '🛍️') + '</span>') + '</div>' +
            '<div class="tr-name">' + esc(p.name) + '</div>' +
            '<div class="tr-seller">' + esc(p.seller) + '</div>' +
            '<div class="tr-price">' + (p.was ? '<s>' + esc(p.was) + '</s>' : '') + esc(p.price) + '</div></a>';
    }
    window.veroTopRail = function (box, pieces) {
        var pages = [];
        for (var i = 0; i < pieces.length; i += 2) pages.push('<div class="tr-page">' + card(pieces[i]) + (pieces[i + 1] ? card(pieces[i + 1]) : '') + '</div>');
        box.classList.add('tr-rail');
        box.innerHTML = pages.join('');
        box.scrollLeft = 0;
        var dots = box._dots;
        if (!dots) {
            dots = box._dots = document.createElement('div'); dots.className = 'tr-dots'; dots.setAttribute('aria-hidden', 'true');
            box.parentNode.insertBefore(dots, box.nextSibling);
            var raf = 0;
            box.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
            dots.addEventListener('click', function (e) {
                var k = [].indexOf.call(dots.children, e.target);
                if (k >= 0) box.scrollTo({ left: k * box.clientWidth, behavior: 'smooth' });
            });
        }
        function mark() {
            var k = Math.round(box.scrollLeft / (box.clientWidth || 1));
            [].forEach.call(dots.children, function (d, n) { d.classList.toggle('on', n === k); });
        }
        dots.innerHTML = pages.length > 1 ? pages.map(function () { return '<i></i>'; }).join('') : '';
        mark();
    };
})();
