/* ------------------------------------------------------------------
   moravchick — the name in the home page's hero: "Hey Daniel," (feed.html;
   the cart and the wishlist, assets/list-hero.js).
   It is the first word of the name in the person's profile, as it is set
   there (vero_profile). With no name, their username; with neither, "Hey there,".

     <bdi data-hello>there</bdi>
     <script src="assets/hero-hello.js"></script>   (right after it, so that the name is there from the first moment)
------------------------------------------------------------------ */
(function () {
    'use strict';
    function name() {
        var p = null;
        try { p = JSON.parse(localStorage.getItem('vero_profile')); } catch (e) {}
        var n = String((p && (p.name || p.username)) || '').trim().replace(/^@/, '');
        return n.split(/\s+/)[0].split('@')[0] || 'there';
    }
    function fill() {
        var n = name();
        [].forEach.call(document.querySelectorAll('[data-hello]'), function (el) { if (el.textContent !== n) el.textContent = n; });
    }
    window.veroHello = fill;
    fill();
    // The name is changed in the personal area, which opens in a frame over the page, or on another page.
    window.addEventListener('storage', function (e) { if (!e.key || e.key === 'vero_profile') fill(); });
    window.addEventListener('pageshow', fill);
})();
