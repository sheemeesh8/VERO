/* Header text turns BLACK when the cover photo behind it is light.
   Samples the top of the page's hero image; sets html.hdr-on-light, which
   forces the header title / arrow / tab labels dark. Re-checks whenever the
   cover changes. Shared by the personal area and the seller area. */
(function () {
    'use strict';
    var SEL = ['#saHeroImg', '.sa-hero-img', '.profile-hero', '#hero .hero-img', '#hero'];
    var css = document.createElement('style');
    css.id = 'hdr-contrast-css';
    css.textContent =
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) .page-header .ph-name,' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) .page-header .ph-back,' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) .page-header .ph-actions .tb-ico,' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) :is(.sa-tab,.area-tab,.pf-tab,.stf-tab,.sec-tab):not(.is-active):not(.active) { color:#16150f !important; }' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) :is(.sa-tab,.area-tab,.pf-tab,.stf-tab,.sec-tab):is(.is-active,.active) { color:#16150f !important; }' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) :is(.sa-tab,.area-tab,.pf-tab,.stf-tab,.sec-tab)::after { background:#16150f !important; }' +
      'html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) .page-header .ph-back svg, html.hdr-on-light:not(.bars-solid):not(#a):not(#b):not(#c):not(#d):not(#e) .page-header .tb-ico svg { stroke:#16150f; }';
    (document.head || document.documentElement).appendChild(css);

    var last = '';
    function urlOf() {
        for (var i = 0; i < SEL.length; i++) {
            var e = document.querySelector(SEL[i]); if (!e) continue;
            var bg = getComputedStyle(e).backgroundImage || '';
            var m = bg.match(/url\((["']?)(.*?)\1\)/);
            if (m && m[2]) return m[2];
            var im = e.querySelector && e.querySelector('img');
            if (im && im.src) return im.src;
        }
        return '';
    }
    function apply(light) { document.documentElement.classList.toggle('hdr-on-light', !!light); }
    function check() {
        var u = urlOf();
        if (u === last) return; last = u;
        if (!u) { apply(false); return; }
        var img = new Image();
        img.onload = function () {
            try {
                var c = document.createElement('canvas'); c.width = 32; c.height = 32;
                var x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
                var d = x.getImageData(0, 0, 32, 10).data, s = 0, n = 0;   // the top ~30% — where the headers sit
                for (var i = 0; i < d.length; i += 4) { s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; n++; }
                apply(s / n > 0.62);
            } catch (e) { apply(false); }
        };
        img.onerror = function () { apply(false); };
        img.src = u;
    }
    function init() {
        check();
        new MutationObserver(check).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
        setInterval(check, 1500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
