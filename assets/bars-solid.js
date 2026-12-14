/* Adds html.bars-solid once the page (or its scroll container) has moved. */
(function () {
    var root = document.documentElement;
    function set(on) { root.classList.toggle('bars-solid', !!on); }
    document.addEventListener('scroll', function (e) {
        var t = e.target, top;
        if (t === document || t === document.documentElement || t === document.body) top = window.scrollY || root.scrollTop || 0;
        else if (t && t.clientHeight > 300) top = t.scrollTop;
        else return;
        set(top > 8);
    }, { passive: true, capture: true });
})();
