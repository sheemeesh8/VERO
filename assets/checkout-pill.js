/* ------------------------------------------------------------------
   Checkout pill — the cart's bottom bar in the same look and motion as
   the home feed's Clothing / Art switch: a floating frosted-white capsule
   with a black pill that glides between two states.

     • nothing ticked   → the pill sits on the summary ("Select items"),
                          Checkout is dimmed and disabled.
     • items ticked     → the pill slides onto Checkout (white label);
                          the summary shows the count and the total.

   Usage (on every render):
       veroCheckoutBar(hostEl, selectedCount, '1,200.00', onCheckout[, 'Add to cart']);
   (the last, optional argument is the action's label; Checkout by default)
   The bar is built once and then updated in place, so the pill animates
   instead of being redrawn.
------------------------------------------------------------------ */
(function () {
    'use strict';

    var R = ':not(#vq):not(#vq):not(#vq):not(#vq):not(#vq)';   // beats the theme's square-corner rule
    var css =
        '.cart-actionbar.vco' + R + '{width:-moz-fit-content;width:fit-content;max-width:92vw;align-items:center;gap:0;' +
            'padding:4px;border:0;border-radius:999px !important;background:rgba(255,255,255,0.84);' +
            '-webkit-backdrop-filter:saturate(180%) blur(14px);backdrop-filter:saturate(180%) blur(14px);' +
            'box-shadow:0 8px 24px -6px rgba(0,0,0,0.22),0 0 0 1px rgba(0,0,0,0.04);}' +
        '.vco-ind' + R + '{position:absolute;left:0;top:4px;bottom:4px;width:0;z-index:0;pointer-events:none;' +
            'background:#1b1916;border-radius:999px !important;' +
            'transition:transform .4s cubic-bezier(0.22,1,0.36,1),width .4s cubic-bezier(0.22,1,0.36,1);}' +
        '.vco-seg' + R + '{position:relative;z-index:1;flex:none;display:inline-flex;align-items:center;gap:8px;' +
            'padding:10px 20px;margin:0;border:0;border-radius:999px !important;background:transparent;' +
            'font-family:Involve, GoogleSansHe, sans-serif;font-size:10px;font-weight:500;letter-spacing:2px;' +
            'text-transform:uppercase;white-space:nowrap;color:#6b665d;transition:color .3s ease,opacity .3s ease;}' +
        '.vco-seg.on' + R + '{color:#fff;}' +
        '.vco-sum b{font-weight:600;color:inherit;letter-spacing:1px;}' +
        '.vco-sum b:empty{display:none;}' +
        '.vco-go{cursor:pointer;}' +
        '.vco-go:disabled{cursor:default;opacity:.45;}' +
        '@media (prefers-reduced-motion: reduce){.vco-ind,.vco-seg{transition:none !important;}}';
    var st = document.createElement('style');
    st.id = 'vero-checkout-pill';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    function place(bar, animate) {
        var ind = bar.querySelector('.vco-ind'), t = bar.querySelector('.vco-seg.on');
        if (!ind || !t) return;
        if (!animate) ind.style.transition = 'none';
        ind.style.width = t.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + t.offsetLeft + 'px)';
        if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
    }

    window.veroCheckoutBar = function (host, count, totalStr, onCheckout, actionLabel) {
        if (!host) return;
        // The bar is fixed to the screen: keep the page's scroll-reveal (motion.js)
        // from hiding its container until it is "scrolled into view".
        host.setAttribute('data-no-motion', '');
        host.classList.remove('mo-h');
        var bar = host.querySelector('.vco');
        var fresh = !bar;
        if (fresh) {
            host.innerHTML =
                '<div class="cart-actionbar vco" role="group" aria-label="Checkout">' +
                    '<span class="vco-ind" aria-hidden="true"></span>' +
                    '<div class="vco-seg vco-sum" aria-live="polite"><span class="vco-n"></span><b class="vco-t"></b></div>' +
                    '<button type="button" class="vco-seg vco-go">Checkout &#8594;</button>' +
                '</div>';
            bar = host.querySelector('.vco');
            bar.querySelector('.vco-go').addEventListener('click', function () {
                if (bar.__onCheckout) bar.__onCheckout();
            });
            window.addEventListener('resize', function () { place(bar, false); });
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(bar, false); });
        }
        bar.__onCheckout = onCheckout;
        var has = count > 0;
        bar.querySelector('.vco-n').textContent = has ? count + ' selected' : 'Select items';
        bar.querySelector('.vco-t').textContent = has ? '₪' + String(totalStr).replace(/\.00$/, '') : '';
        var go = bar.querySelector('.vco-go');
        var lbl = (actionLabel || 'Checkout') + ' \u2192';
        if (go.textContent !== lbl) go.textContent = lbl;
        go.disabled = !has;
        bar.querySelector('.vco-sum').classList.toggle('on', !has);
        go.classList.toggle('on', has);
        place(bar, !fresh);
    };
})();
