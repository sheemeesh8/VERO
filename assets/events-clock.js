/* moravchick — Events: the way on to the feed (the "Enter the feed" circle grows over the screen).
   The clock intro that zoomed into the watch has been removed. */
(function () {
    'use strict';
    var root = document.documentElement;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- the way on: the collection → the feed (always available) ----
    function wireEnter() {
        var a = document.getElementById('evEnter'); if (!a) return;
        a.addEventListener('click', function (e) {
            if (reduce) return;
            e.preventDefault();
            var r = a.querySelector('.ring').getBoundingClientRect();
            var d = document.createElement('div'); d.id = 'ecGo';
            d.style.left = (r.left) + 'px'; d.style.top = (r.top) + 'px';
            document.body.appendChild(d);
            var k = Math.ceil(Math.hypot(innerWidth, innerHeight) / 32);
            requestAnimationFrame(function () { requestAnimationFrame(function () { d.style.transform = 'scale(' + k + ')'; }); });
            setTimeout(function () { location.href = a.getAttribute('href'); }, 720);
        });
    }
    if (document.readyState !== 'loading') wireEnter(); else document.addEventListener('DOMContentLoaded', wireEnter);
    root.classList.remove('ec-pre');
})();
