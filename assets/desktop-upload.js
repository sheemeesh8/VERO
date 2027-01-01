/* ------------------------------------------------------------------
   moravchick — listing a piece (and an event) on a computer: the list of the steps, each one a click away,
   and the piece's card beside the form, filling up as you write. The look: assets/desktop-upload.css.
   It does nothing unless the screen is wide and has a mouse. (window.__puGo: the page's own goTo.)
------------------------------------------------------------------ */
(function () {
    'use strict';
    var wide = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)'), on = false;
    function start() {
        var pu = document.querySelector('.pu'), slides = [].slice.call(document.querySelectorAll('.pu-slide'));
        if (on || !wide.matches || !pu || !slides.length || !window.__puGo) return;
        on = true; document.documentElement.classList.add('du-on');

        var rail = document.createElement('nav'); rail.className = 'du-rail'; rail.setAttribute('aria-label', 'The steps');
        var name = document.querySelector('[data-k="title"]');
        rail.innerHTML = '<p>' + (name ? 'List an item' : 'Host an event') + '</p><ol></ol>';
        var tabs = slides.map(function (s, i) {
            var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
            b.innerHTML = '<small>' + (i + 1) + '</small><span></span>'; b.lastChild.textContent = s.querySelector('.pu-h').textContent;
            b.addEventListener('click', function () { window.__puGo(i); });
            li.appendChild(b); rail.lastChild.appendChild(li); return b;
        });
        pu.insertBefore(rail, pu.firstChild);
        function mark() {
            var at = slides.findIndex(function (s) { return s.classList.contains('active'); }); if (at < 0) return;
            tabs.forEach(function (b, i) { b.classList.toggle('done', i < at); if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        }
        var seen = new MutationObserver(mark); slides.forEach(function (s) { seen.observe(s, { attributes: true, attributeFilter: ['class'] }); }); mark();

        if (!name) return;                                   // an event has no card

        // The way back leads to the feed: the header's ✕, and on the first step the Back under the form too.
        // Where something was already entered the page's own question comes first (assets/upload-discard.js), so that nothing is lost.
        var back = document.getElementById('puBack'), x = document.querySelector('.page-header .ph-back');
        function empty() {
            return ![].some.call(document.querySelectorAll('input[data-k], textarea[data-k]'), function (e) { return e.type !== 'checkbox' && e.type !== 'radio' && e.value.trim(); }) &&
                ![].some.call(document.querySelectorAll('[data-photo]'), function (e) { return e.style.backgroundImage; });
        }
        document.addEventListener('click', function (e) {
            if (!wide.matches || !e.target.closest) return;
            var first = back && slides[0].classList.contains('active') && e.target.closest('#puBack'), head = x && e.target.closest('.page-header .ph-back');
            if (!first && !head) return;
            if (empty()) { e.preventDefault(); e.stopPropagation(); (window.self !== window.top && window.name !== 'vero-phone' ? window.parent : window).location.href = 'feed.html'; }
            else if (first) { e.preventDefault(); e.stopPropagation(); x.click(); }
        }, true);
        function free() { if (back && back.disabled && wide.matches) back.disabled = false; }
        if (back) { new MutationObserver(free).observe(back, { attributes: true, attributeFilter: ['disabled'] }); free(); }
        var card = document.createElement('aside'); card.className = 'du-card'; card.setAttribute('aria-hidden', 'true');
        card.innerHTML = '<p>Your listing</p><i></i><b><span></span><span></span></b><small></small>'; pu.appendChild(card);
        var photo = card.querySelector('i'), title = card.querySelector('b span'), price = card.querySelector('b').lastChild, brand = card.querySelector('small');
        var cover = document.querySelector('[data-photo="cover"]');
        function val(k) { var e = document.querySelector('[data-k="' + k + '"]'); return e ? e.value.trim() : ''; }
        function fill() {
            title.textContent = val('title') || 'Item name'; price.textContent = '₪' + (val('price') || 0); brand.textContent = val('brand') || 'Brand';
            var bg = cover ? cover.style.backgroundImage : ''; photo.style.backgroundImage = bg; photo.textContent = bg ? '' : 'Your cover photo';
        }
        document.addEventListener('input', fill); document.addEventListener('change', fill);
        if (cover) new MutationObserver(fill).observe(cover, { attributes: true, attributeFilter: ['style'] });
        fill();
    }
    wide.addEventListener('change', start);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
