/* Business account = running and promoting the store, nothing else.
 *
 * When the active account is the business (seller) one, the shopping side of the
 * site steps aside: no cart and no wishlist — not in the header, not as hearts on
 * product cards, not as Save / Bag on the product page. The cart, wishlist and
 * saved pages send a business account to its seller area instead.
 *
 * On the feed the header's + (add a work) comes back where the cart was, so the
 * business account's main action stays one tap away.
 *
 * Loaded early in <head> on every page, so nothing flashes before it is hidden.
 */
(function () {
    var biz = false;
    try { biz = localStorage.getItem('vero_active_account') === 'seller'; } catch (e) {}
    var root = document.documentElement;
    if (root.classList) root.classList.toggle('vero-biz', biz);
    if (!biz) return;

    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    if (/^(cart|cart-store|wishlist|saved)\.html$/.test(page)) {
        location.replace('seller-area.html');
        return;
    }

    var css = [
        'html.vero-biz #siteHeader [data-icon="cart"],',
        'html.vero-biz #siteHeader [data-icon="wish"],',
        'html.vero-biz #siteHeader .hdr-wish-pop,',
        'html.vero-biz .vwish,',
        'html.vero-biz .action-item.wish,',
        'html.vero-biz .action-item[onclick^="addToCart"] { display: none !important; }',
        'html.vero-feed-head.vero-biz #siteHeader [data-icon="add"] {',
        '    display: flex !important;',
        '    animation: vbizAddIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;',
        '}',
        '@keyframes vbizAddIn { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: none; } }',
        '@media (prefers-reduced-motion: reduce) {',
        '    html.vero-feed-head.vero-biz #siteHeader [data-icon="add"] { animation: none; }',
        '}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'vero-biz-css';
    st.textContent = css;
    (document.head || root).appendChild(st);
})();
