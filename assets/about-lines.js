/* ------------------------------------------------------------------
   moravchick — the description at the foot of the cover (assets/hero-caption.css, .hx-home):
   a little of About us, another part of it at each visit, in turn.
   The words are the page's own (about.html): a change there is made here too.

     <p class="hx-d" data-about>…</p><script src="assets/about-lines.js"></script>
     In the cart and the wishlist: loaded before list-hero.js, which asks for veroAboutLine().
------------------------------------------------------------------ */
(function () {
    'use strict';
    var KEY = 'vero_about_line', LINES = [
        'A home for curation. Meticulous curation of rare fashion and art pieces \u2014 a respected stage for creators, for collectors and for pieces that carry a story. Curated for the timeless.',
        'Turning <span class="hx-nb">second-hand</span> culture into a safe premium experience, transparent and inspiring \u2014 uniting fashion and art under one roof of elegance and precision. A new lease of life for exceptional pieces.',
        'Meticulous curation, uncompromising reliability and a direct bond between seller and buyer. Every seller is verified, and every item is carefully chosen. A precise choice of what deserves to stay.',
        'Curation: a precise choice of what deserves to stay. Trust: verified sellers and direct communication. Timelessness: a style measured by its story. Sustainability: a new lease of life for exceptional pieces.',
        'A community of taste built on transparency, integrity and mutual respect for aesthetics, for quality and a culture of sustainability. A respected stage for pieces that carry a story.'
    ];
    // The next part; with same = true, the one that was shown last (between the cart and the wishlist the cover stays as it is).
    window.veroAboutLine = function (same) {
        var n = -1;
        try { n = parseInt(localStorage.getItem(KEY), 10); } catch (e) {}
        if (!(n >= 0 && n < LINES.length)) { n = -1; same = false; }
        if (!same) { n = (n + 1) % LINES.length; try { localStorage.setItem(KEY, n); } catch (e) {} }
        return LINES[n];
    };
    var p = document.querySelector('.hx-d[data-about]');
    if (!p) return;
    p.innerHTML = window.veroAboutLine();
    addEventListener('pageshow', function (e) { if (e.persisted) p.innerHTML = window.veroAboutLine(); });   // back to the page as it was left
})();
