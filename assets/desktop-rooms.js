/* ------------------------------------------------------------------
   moravchick — the pages of the personal and the seller area on a
   computer (styles: assets/desktop-rooms.css, which a phone never
   applies). Names the page for the styles, and says what the empty side of the chats is for.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var root = document.documentElement, mq = window.matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
    var PAGE = { 'seller-dashboard': 'stats', 'buyer-dashboard': 'stats', 'seller-stats': 'stats', offers: 'offers', 'my-events': 'events', settings: 'settings',
                 'seller-plans': 'plans', plans: 'plans', chats: 'chats', follows: 'follows', signup: 'signup', 'product-edit': 'piece' };
    var kind = PAGE[location.pathname.split('/').pop().replace(/\.html$/, '')];
    if (kind) root.classList.add('dr-' + kind);

    // Inside an area: its side list takes 248px of the window (assets/desktop-area.css), which the size of the cards must know.
    try { if (parent !== window && /(profile|seller-area)\.html/.test(parent.location.pathname)) root.classList.add('dr-in'); } catch (e) {}

    /* The chats: beside the list, before one is chosen. */
    if (kind === 'chats') document.addEventListener('DOMContentLoaded', function () {
        function none() {
            var n = document.querySelector('.dr-none');
            if (!mq.matches) { if (n) n.remove(); return; }
            if (n) return;
            n = document.createElement('div'); n.className = 'dr-none';
            n.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11.500H10L6 20v-3.500H4z"/></svg><span>Choose a chat to read it here</span>';
            document.body.appendChild(n);
        }
        none(); mq.addEventListener('change', none);
    });
})();
