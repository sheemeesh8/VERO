/* moravchick — the slider's photo carries into the page it opens (see page-slider.js).
   The slider leaves the photo's name and height in sessionStorage; the page starts with that
   same photo already full-size, then it melts away to show the page — no white frame between. */
(function () {
    'use strict';
    // The page was just shown behind the slider: its entrance is already done, so it appears in its final state, without replaying.
    try {
        var q = +sessionStorage.getItem('pgs_quiet'); sessionStorage.removeItem('pgs_quiet');
        var dr = +sessionStorage.getItem('pgs_drift') || 0; sessionStorage.removeItem('pgs_drift');
        if (q && Date.now() - q < 6000) {
            // arrived from the slider's zoom: no second page-change animation on top of it (motion.js)
            window.addEventListener('pagereveal', function (e) { if (e.viewTransition) { try { e.viewTransition.skipTransition(); } catch (x) {} } });
            var st = document.createElement('style');
            // the entrance animations stay off for this visit (they already played behind the slider)
            st.textContent = ':is(.cat-hero-copy,.lh-copy)::before,:is(.cat-hero-copy,.lh-copy)::after,:is(.cat-hero-copy,.lh-copy)>*{animation:none!important}body{animation:none!important;opacity:1!important}' + (dr ? '.cat-hero-img,.lh-img{animation-delay:-' + dr + 'ms!important}' : '');
            document.documentElement.appendChild(st);
        }
    } catch (e) {}
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem('pgs_handoff') || 'null'); sessionStorage.removeItem('pgs_handoff'); } catch (e) {}
    if (!d || !d.img || Date.now() - d.t > 6000) return;
    window.addEventListener('pagereveal', function (e) { if (e.viewTransition) { try { e.viewTransition.skipTransition(); } catch (x) {} } });
    var o = document.createElement('div');
    o.id = 'pgsHand';
    o.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:' + (d.full ? '100vh;height:100svh' : d.h) + ';z-index:100000;pointer-events:none;overflow:hidden;background:' + (d.full ? '#fff' : '#e8e5e0') + ';opacity:1;transition:opacity .55s ease';
    o.innerHTML = '<div style="position:absolute;left:0;top:' + (d.top || 0) + 'px;width:100%;height:' + (d.full ? d.h : '100%') + ';overflow:hidden"><i style="position:absolute;left:0;top:0;width:100%;height:100%;background:url(\'' + d.img + '\') ' + (d.pos ? 'center ' + d.pos.split(' ')[1] : 'center') + '/cover no-repeat;transform:scale(' + (d.z || 1) + ')"></i></div>';
    document.documentElement.appendChild(o);
    if (d.full) { document.documentElement.classList.add('pgs-landing'); setTimeout(function () { document.documentElement.classList.remove('pgs-landing'); }, 2600); }
    var gone = false;
    function leave() {
        if (gone) return; gone = true;
        requestAnimationFrame(function () { requestAnimationFrame(function () {
            o.style.opacity = '0';
            setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 700);
        }); });
    }
    // wait until the page is ready (its own hero photo decoded), but never longer than 1.4s
    function ready() {
        var im = document.getElementById('catHeroImg');
        if (im && !(im.complete && im.naturalWidth)) { im.addEventListener('load', leave); im.addEventListener('error', leave); }
        else leave();
    }
    if (d.full) { var go = function () { setTimeout(leave, 220); }; if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go); }
    else if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
    setTimeout(leave, 1400);
})();
