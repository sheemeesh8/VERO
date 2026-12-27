/* moravchick — "Remove this piece?" confirmation for the cart and the wishlist.
   askRemove(idx) opens a small sheet; only "Remove" calls window.removeItem(idx). */
(function () {
    'use strict';
    var css = document.createElement('style');
    css.textContent =
        '.crm{position:fixed;inset:0;z-index:99999;display:flex;align-items:flex-end;justify-content:center;background:rgba(22,21,15,.38);opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s linear .25s}' +
        '.crm.show{opacity:1;visibility:visible;transition-delay:0s}' +
        '.crm-box{width:100%;max-width:520px;background:#fff;padding:26px 24px calc(24px + env(safe-area-inset-bottom,0px));transform:translateY(24px);transition:transform .35s cubic-bezier(.22,1,.36,1);font-family:Involve, GoogleSansHe, sans-serif;color:#16150f;text-align:center}' +
        '.crm.show .crm-box{transform:none}' +
        '.crm-t{margin:0 0 6px;font-size:18px;font-weight:300}' +
        '.crm-p{margin:0 0 22px;font-size:12px;line-height:1.6;color:#6f6b62}' +
        '.crm-row{display:flex;justify-content:center;gap:34px}' +
        '.crm-row button{appearance:none;background:none;border:0;border-radius:0;padding:6px 2px;font:500 10px Involve, GoogleSansHe, sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#16150f;cursor:pointer;position:relative}' +
        '.crm-row button::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1.5px;background:#16150f}' +
        '.crm-row button.go{color:#6e1f2a}.crm-row button.go::after{background:#6e1f2a}';
    document.head.appendChild(css);
    var el, pending = null;
    function build() {
        if (el) return;
        el = document.createElement('div'); el.className = 'crm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<div class="crm-box"><h3 class="crm-t">Remove this piece?</h3><p class="crm-p"></p><div class="crm-row"><button type="button" class="no">Keep it</button><button type="button" class="go">Remove</button></div></div>';
        document.body.appendChild(el);
        function close() { el.classList.remove('show'); el.setAttribute('aria-hidden', 'true'); pending = null; }
        el.addEventListener('click', function (e) { if (e.target === el) close(); });
        el.querySelector('.no').addEventListener('click', close);
        el.querySelector('.go').addEventListener('click', function () { var i = pending; close(); if (i != null && window.removeItem) window.removeItem(i); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('show')) close(); });
    }
    window.askRemove = function (idx) {
        build(); pending = idx;
        var wl = document.body.getAttribute('data-list') === 'wishlist';
        el.querySelector('.crm-p').textContent = wl ? 'It will be taken off your wishlist.' : 'It will be taken out of your cart.';
        el.classList.add('show'); el.setAttribute('aria-hidden', 'false');
    };
})();
