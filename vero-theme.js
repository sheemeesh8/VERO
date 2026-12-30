/* ============================================================================
   VERO / moravchick — tier theming + free preview mode.

   Three tiers re-skin the app so you can see how each plan looks, for free:
     • free    — the plain, neutral base (palette left untouched).
     • premium — champagne-gold accents + the DME markers (yellow dots).
     • luxury  — a deeper noir-gold treatment, the richest look.

   It only sets `data-vero-tier` on <html> and re-points a few shared accent
   tokens, so nothing here hard-codes a page's own colours (base never alters
   the live look). While previewing a paid tier a small bar lets you switch
   plans or exit — no payment, pure preview.

   Tier source:  ?tier=free|premium|luxury  ·  localStorage['vero_tier']
   Legacy:       localStorage['vero_dme']==='1' → premium
   API:  veroSetTier('free'|'premium'|'luxury')  ·  veroTier()
   ========================================================================== */
(function () {
    'use strict';
    var KEY = 'vero_tier', LEGACY = 'vero_dme';
    var TIERS = { free: 1, premium: 1, luxury: 1 };
    var LABEL = { premium: 'Premium', luxury: 'Luxury' };

    function norm(t) {
        if (t === 'dme') return 'premium';            // legacy alias
        return TIERS[t] ? t : null;
    }
    function resolveTier() {
        try {
            var q = (location.search.match(/[?&]tier=(free|premium|luxury|dme)/) || [])[1];
            if (q) return norm(q) || 'free';
        } catch (e) {}
        try { var v = localStorage.getItem(KEY); if (norm(v)) return v; } catch (e) {}
        try { if (localStorage.getItem(LEGACY) === '1') return 'premium'; } catch (e) {}
        return 'free';
    }

    function injectCSS() {
        if (document.getElementById('veroThemeCSS')) return;
        var st = document.createElement('style');
        st.id = 'veroThemeCSS';
        var corner = document.documentElement.hasAttribute('data-area-look') ? 16 : 10;   // the personal areas have a design of their own (assets/area-look)
        st.textContent = `
            /* Site-wide: square corners everywhere — except the dashboards' trend labels (round, fine line), the What's on band and the hero shortcuts (pills / round icons), the profilefront avatar, its curved sheet and round buttons, the on/off switches
               (switch.css), the header's Clothing / Art switch, the secondary header's sliding black pill, and the search's
               capsules (answers, Back / Next) and round profile pictures (search, product page), and the round
               choice marks on the "What are you listing?" page. The :not(#vq…) part
               only adds weight, so this beats every page's own radius. */
            *:not(:is(.switch, .trend-pill, .sw:has(input[type="checkbox"]), .ui-switch, .mode-switch, .vs-opt, .vs-nav, .vs-ava, .vd-av, .vas-av, .pfx-avatar, .pfx-body, .pfx-round, .pgs-fly, .czg, .pfx-msg, .pfx-follow, .s-avatar, .us-opt-mark, .pu-swatch .sw, .hm-wd-dot, .ng-btn, .ctr-page .btn, .ctr-page .mark, .ctr-page .step, .ctr-page .picks button, .ci-av, .ci-th, .ci-n, .chat-tab em, .cp-sheetbox, .cp-sheetbox *, .cp-grip, .hm-wo-band, .hs-a .hm-sc-b, .hs-b .hm-sc-b svg, .hs-e .hm-sc-b svg, .hs-j .hm-sc, .hs-j .hm-sc-b, .ew-dot, .hdr-feed-only .badge, .co-tick, .day .dots i, .toggle-category, .toggle-category *, .sa-ind, .area-ind, .fsn-ind, .switch *, .sw:has(input[type="checkbox"]) *, .ui-switch *)):not(#vq#vq#vq#vq),
            *:not(:is(.switch, .trend-pill, .sw:has(input[type="checkbox"]), .ui-switch, .mode-switch, .vs-opt, .vs-nav, .vs-ava, .vd-av, .vas-av, .pfx-avatar, .pfx-body, .pfx-round, .pgs-fly, .czg, .pfx-msg, .pfx-follow, .s-avatar, .us-opt-mark, .pu-swatch .sw, .hm-wd-dot, .ng-btn, .ctr-page .btn, .ctr-page .mark, .ctr-page .step, .ctr-page .picks button, .ci-av, .ci-th, .ci-n, .chat-tab em, .cp-sheetbox, .cp-sheetbox *, .cp-grip, .hm-wo-band, .hs-a .hm-sc-b, .hs-b .hm-sc-b svg, .hs-e .hm-sc-b svg, .hs-j .hm-sc, .hs-j .hm-sc-b, .ew-dot, .hdr-feed-only .badge, .co-tick, .day .dots i, .toggle-category, .toggle-category *, .sa-ind, .area-ind, .fsn-ind, .switch *, .sw:has(input[type="checkbox"]) *, .ui-switch *)):not(#vq#vq#vq#vq)::before,
            *:not(:is(.switch, .trend-pill, .sw:has(input[type="checkbox"]), .ui-switch, .mode-switch, .vs-opt, .vs-nav, .vs-ava, .vd-av, .vas-av, .pfx-avatar, .pfx-body, .pfx-round, .pgs-fly, .czg, .pfx-msg, .pfx-follow, .s-avatar, .us-opt-mark, .pu-swatch .sw, .hm-wd-dot, .ng-btn, .ctr-page .btn, .ctr-page .mark, .ctr-page .step, .ctr-page .picks button, .ci-av, .ci-th, .ci-n, .chat-tab em, .cp-sheetbox, .cp-sheetbox *, .cp-grip, .hm-wo-band, .hs-a .hm-sc-b, .hs-b .hm-sc-b svg, .hs-e .hm-sc-b svg, .hs-j .hm-sc, .hs-j .hm-sc-b, .ew-dot, .hdr-feed-only .badge, .co-tick, .day .dots i, .toggle-category, .toggle-category *, .sa-ind, .area-ind, .fsn-ind, .switch *, .sw:has(input[type="checkbox"]) *, .ui-switch *)):not(#vq#vq#vq#vq)::after {
                border-radius: 0 !important;
            }

            /* …but the frames, buttons, fields and boxes that were left square get the
               secondary header's rounded corners (10px; 16px in the personal areas). Pills and
               circles a page sets on purpose (heavier rules) stay as they are. */
            :is(button, input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="hidden"]), select, textarea, dialog, [role="button"],
                [class*="btn"], [class*="Btn"], [class*="button"], [class*="cta"], [class*="chip"], [class*="pill"], [class*="tile"], [class*="card"],
                [class*="field"], [class*="box"], [class*="sheet"], [class*="toast"], [class*="badge"], [class*="thumb"], [class*="-img"], [class*="image"], [class*="photo"], .view-front):not(:is(.switch, .trend-pill, .sw:has(input[type="checkbox"]), .ui-switch, .mode-switch, .vs-opt, .vs-nav, .vs-ava, .vd-av, .vas-av, .pfx-avatar, .pfx-body, .pfx-round, .pgs-fly, .czg, .pfx-msg, .pfx-follow, .s-avatar, .us-opt-mark, .pu-swatch .sw, .hm-wd-dot, .ng-btn, .ctr-page .btn, .ctr-page .mark, .ctr-page .step, .ctr-page .picks button, .ci-av, .ci-th, .ci-n, .chat-tab em, .cp-sheetbox, .cp-sheetbox *, .cp-grip, .hm-wo-band, .hs-a .hm-sc-b, .hs-b .hm-sc-b svg, .hs-e .hm-sc-b svg, .hs-j .hm-sc, .hs-j .hm-sc-b, .ew-dot, .hdr-feed-only .badge, .co-tick, .day .dots i, .toggle-category, .toggle-category *, .sa-ind, .area-ind, .fsn-ind, .switch *, .sw:has(input[type="checkbox"]) *, .ui-switch *, .product-card, .product-card *, img, svg, video, canvas, iframe, [class*="overlay"], [class*="lightbox"], [class*="cover"], [class*="hero"], [class*="-bar"], [class*="wrap"])):not(#vq#vq#vq#vq) {
                border-radius: ${corner}px !important;
            }

            :root[data-vero-tier="free"] {
                --vero-accent: #1b1916;
                --vero-accent-soft: #e2e2e2;
                --vero-wash: transparent;
            }
            :root[data-vero-tier="premium"] {
                --vero-accent: #3d3a35;            /* graphite */
                --vero-accent-soft: #F2F2F2;
                --vero-wash: rgba(22,21,15,.03);
                --accent-gold: #8a857c;
                --accent-gold-dark: #3d3a35;
            }
            :root[data-vero-tier="luxury"] {
                --vero-accent: #141210;            /* noir */
                --vero-accent-soft: #F2F2F2;
                --vero-wash: rgba(20,18,16,.05);
                --accent-gold: #b5b1a9;            /* light grey on noir */
                --accent-gold-dark: #8c6d2f;
            }
            /* The yellow DME dot shows on any paid tier, hidden on the base. */
            :root[data-vero-tier="free"] .is-dme::before { display: none; }

            /* ---- Free preview bar (only while previewing a paid tier) ---- */
            #veroPreviewBar{position:fixed;left:0;right:0;bottom:0;z-index:99998;
                display:flex;align-items:center;justify-content:center;gap:16px;
                padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));
                background:var(--vero-accent,#1b1916);color:#fff;
                font-family:Involve, GoogleSansHe, sans-serif;
                font-size:11px;letter-spacing:.01em;box-shadow:0 -6px 20px rgba(0,0,0,.18);}
            #veroPreviewBar .vpb-dot{width:7px;height:7px;border-radius:50%;background:#16150f;}
            #veroPreviewBar .vpb-lbl{text-transform:none;font-weight:500;}
            #veroPreviewBar .vpb-tier{color:#f1e4c4;}
            #veroPreviewBar a,#veroPreviewBar button{color:#fff;background:none;border:none;
                font:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:3px;padding:0;}
            #veroPreviewBar button{opacity:.75;text-decoration:none;font-size:14px;}
        `;
        document.head.appendChild(st);
    }

    function renderBar(tier) {
        var existing = document.getElementById('veroPreviewBar');
        if (tier === 'free') { if (existing) existing.remove(); return; }
        if (!document.body) return;
        // A page shown inside another page of the site: that one already carries the bar.
        try { if (window.parent !== window && window.parent !== window.top) return; } catch (e) {}
        var bar = existing || document.createElement('div');
        bar.id = 'veroPreviewBar';
        bar.setAttribute('dir', 'rtl');
        bar.innerHTML =
            '<span class="vpb-dot"></span>' +
            '<span class="vpb-lbl">תצוגה מקדימה · <span class="vpb-tier">' + (LABEL[tier] || tier) + '</span></span>' +
            '<a data-vpb="plans">שנה חבילה</a>' +
            '<button data-vpb="exit" title="יציאה">✕</button>';
        if (!existing) document.body.appendChild(bar);
        if (!bar.__wired) {
            bar.__wired = true;
            bar.addEventListener('click', function (e) {
                var el = e.target.closest('[data-vpb]'); if (!el) return;
                if (el.getAttribute('data-vpb') === 'exit') { window.veroSetTier('free'); }
                else { // open the plans screen (inside the phone frame when present)
                    if (window.top !== window) { try { window.top.location.hash = '#page=plans.html'; return; } catch (e2) {} }
                    location.href = 'plans.html';
                }
            });
        }
    }

    function apply(tier) {
        tier = norm(tier) || 'free';
        injectCSS();
        document.documentElement.setAttribute('data-vero-tier', tier);
        try { localStorage.setItem(KEY, tier); } catch (e) {}
        try { localStorage.setItem(LEGACY, tier === 'free' ? '0' : '1'); } catch (e) {}  // keep legacy dme checks working
        if (document.body) renderBar(tier);
        else document.addEventListener('DOMContentLoaded', function () { renderBar(tier); }, { once: true });
        try { document.dispatchEvent(new CustomEvent('vero:tier', { detail: { tier: tier } })); } catch (e) {}
    }

    window.veroTier = function () { return document.documentElement.getAttribute('data-vero-tier') || 'free'; };
    window.veroSetTier = function (t) { apply(t); return window.veroTier(); };

    apply(resolveTier());
})();

/* ============================================================================
   One button language (option A, "soft square"): 10px corners, small capitals
   spaced 0.16em at medium weight. A button keeps its role: a dark one is the
   primary (black, white lettering); a light or outlined one is the secondary
   (white, black 1px outline, black lettering); a ghost on a dark surface keeps
   its white line. Big tiles, icon-only buttons, tabs, toggles, chips, switches
   and the page header's controls are left alone. Buttons drawn later are picked
   up as they appear.
   ========================================================================== */
(function () {
    'use strict';
    var INK = '#16150f';
    var SEL = 'button, input[type="button"], input[type="submit"], [role="button"], a[class*="btn"], a[class*="cta"], a[class*="button"], .view-front, .profile-edit';
    var SKIP_SELF = '[aria-pressed], [aria-selected], [role="tab"], [role="switch"], [role="menuitem"], [class*="chip"], [class*="pill"], [class*="tab"], [class*="switch"], [class*="toggle"], ' +
        '.ev-cb, .ng-btn, .pfx-round, .pgs-fly, .vs-opt, .vs-nav, .mode-btn, .seg-btn, .set-nav-btn, .icon-btn, .tb-ico, .ph-back, .ph-name, .day, .product-card, .sw, [class*="close"], [class*="back"], [class*="icon"], [class*="heart"], [class*="star"], [class*="size"], [class*="color"], [class*="swatch"], [class*="qty"], [class*="step"], [class*="tile"], [class*="card"], [class*="stat"]';
    var SKIP_IN = '.page-header, header, nav, [role="tablist"], [role="radiogroup"], .area-tabs, .pf-tabs, .stf-tabs, .ev-pick, .toggle-category, .switch, .chips, .tabs, .seg, .sss-seg, .sss-chips, .ps-genders, .goal-range, .filters, .calendar, .cal, .product-card, .hm-dk, .hm-dkh, [data-own-buttons]';

    function css() {
        if (document.getElementById('veroBtnCSS')) return;
        var st = document.createElement('style'); st.id = 'veroBtnCSS';
        var area = document.documentElement.hasAttribute('data-area-look');
        var P = 'html:not(#vb1):not(#vb2):not(#vb3) ';
        var T = ':not(#vb4):not(#vb5)';
        st.textContent =
            P + '.v-btn' + T + '{border-radius:10px !important;' + (area ? 'font-size:12px !important;letter-spacing:.01em !important;text-transform:none !important;' : 'font-size:10.5px !important;letter-spacing:.16em !important;text-transform:uppercase !important;') + 'font-weight:500 !important;text-decoration:none !important;min-height:44px;box-sizing:border-box}' +
            P + '.v-btn-p' + T + '{background:' + INK + ' !important;color:#fff !important;-webkit-text-fill-color:#fff !important;border:1px solid ' + INK + ' !important;box-shadow:none !important}' +
            P + '.v-btn-p' + T + ' *{color:#fff !important;-webkit-text-fill-color:#fff !important}' +
            P + '.v-btn-s' + T + '{background:#fff !important;color:' + INK + ' !important;-webkit-text-fill-color:' + INK + ' !important;border:1px solid ' + INK + ' !important;box-shadow:none !important}' +
            P + '.v-btn-s' + T + ' *{color:' + INK + ' !important;-webkit-text-fill-color:' + INK + ' !important}' +
            P + '.v-btn:disabled' + T + '{opacity:.45}';
        (document.head || document.documentElement).appendChild(st);
    }
    function lum(c) {   // "rgb(r, g, b)" / "rgba(r, g, b, a)" → [lum 0..1, alpha]
        var m = (c || '').match(/[\d.]+/g); if (!m || m.length < 3) return [1, 0];
        var a = m.length > 3 ? +m[3] : 1;
        return [(0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255, a];
    }
    function hasText(el) {
        if (el.tagName === 'INPUT') return (el.value || '').trim().length > 1;
        return (el.textContent || '').trim().length > 1;
    }
    function classify(el) {
        if (!hasText(el) || el.matches(SKIP_SELF) || el.closest(SKIP_IN)) return '';
        var r = el.getBoundingClientRect();
        if (!r.height || r.height > 64 || r.height < 24) return '';
        var cs = getComputedStyle(el);
        var bg = lum(cs.backgroundColor), col = lum(cs.color), bw = parseFloat(cs.borderTopWidth) || 0;
        if (bg[1] > .5 && bg[0] < .4) return 'p';                       // dark fill → primary
        if (bg[1] > .5) return 's';                                      // light fill → secondary
        if (bw > 0 && col[0] < .5) return 's';                           // dark outline on light → secondary
        if (bw > 0) return 'g';                                          // ghost on a dark surface: keeps its line, takes the type
        return '';                                                       // a plain text link stays as it is
    }
    function mark(el) {
        var k = classify(el), L = el.classList;
        L.toggle('v-btn', !!k); L.toggle('v-btn-p', k === 'p'); L.toggle('v-btn-s', k === 's');
    }
    function scan() {
        var l = document.querySelectorAll(SEL);
        for (var i = 0; i < l.length; i++) { if (!l[i].dataset.vbDone) mark(l[i]); }
    }
    var t = 0;
    function later() { clearTimeout(t); t = setTimeout(scan, 250); }
    function start() {
        css(); scan();
        try { new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }); } catch (e) {}
        addEventListener('load', later); addEventListener('resize', later);
        document.addEventListener('click', later, true); document.addEventListener('transitionend', later, true);
    }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
