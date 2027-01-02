/* html.bars-solid: the page (or its scroll container) has moved, OR a tab other than the first (the one with the cover) is open,
   or a page opened from it (the store's Shop setup): where the page behind the bars is white. */
(function () {
    var root = document.documentElement, scrolled = false, onTab = false;
    function apply() { root.classList.toggle('bars-solid', scrolled || onTab); }
    document.addEventListener('scroll', function (e) {
        var t = e.target, top;
        if (t === document || t === document.documentElement || t === document.body) top = window.scrollY || root.scrollTop || 0;
        else if (t && t.clientHeight > 300) top = t.scrollTop;
        else return;
        scrolled = top > 8; apply();
    }, { passive: true, capture: true });
    function checkTab() {
        var act = document.querySelector('.area-tab.is-active, .sa-tab.is-active');
        var first = document.querySelector('.area-tab, .sa-tab');
        onTab = !!(act && first && act !== first) || !!document.querySelector('.sa-settings.is-setup'); apply();
    }
    function init() {
        checkTab();
        var nav = document.querySelector('.area-tabs, .sa-nav');
        if (nav) new MutationObserver(checkTab).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
        else setTimeout(init, 400);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    window.veroBarsSolid = checkTab;
    setInterval(checkTab, 600);
})();
