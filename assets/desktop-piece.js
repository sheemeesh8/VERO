/* ------------------------------------------------------------------
   moravchick — the product page on a computer: what a mouse needs and a phone does not.
   Under the first facts: add to the cart, make an offer, and the way down to the data; and an arrow at
   each side of the photos. It does nothing unless the screen is wide and has a mouse (as assets/desktop.css).
------------------------------------------------------------------ */
(function () {
    'use strict';
    var wide = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)'), on = false;
    function start() {
        var info = document.getElementById('heroInfo'), cart = document.getElementById('cartBtn'), scroll = document.getElementById('heroScroll');
        if (on || !wide.matches || !info || !cart || !scroll) return;
        on = true;
        function button(cls, html, act) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.addEventListener('click', act); return b; }
        // The same button as the one under the data: it says and does what that one does.
        var row = document.createElement('div'), buy = button('', '', function () { cart.click(); });
        function say() { buy.textContent = cart.textContent; }
        row.className = 'pc-do'; say(); new MutationObserver(say).observe(cart, { childList: true, characterData: true, subtree: true });
        row.append(buy, button('', 'Make an offer', function () { window.openSheet('offerSheet'); }));
        info.append(row, button('pc-more', 'Details <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M6 13.5l6 6 6-6"/></svg>', function () { document.querySelector('.det-snap').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));

        function arrow(d) {
            var b = button('pc-ar ' + (d < 0 ? 'is-prev' : 'is-next'), '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8') + '"/></svg>', function () { scroll.scrollBy({ left: d * scroll.clientWidth, behavior: 'smooth' }); });
            b.setAttribute('aria-label', d < 0 ? 'Previous photo' : 'Next photo'); scroll.parentNode.appendChild(b); return b;
        }
        var prev = arrow(-1), next = arrow(1);
        function ends() { prev.disabled = scroll.scrollLeft < 8; next.disabled = scroll.scrollLeft > scroll.scrollWidth - scroll.clientWidth - 8; }
        scroll.addEventListener('scroll', ends, { passive: true }); window.addEventListener('resize', ends);
        new MutationObserver(ends).observe(scroll, { childList: true }); ends();
    }
    wide.addEventListener('change', start);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
