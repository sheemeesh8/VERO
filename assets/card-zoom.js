/* ------------------------------------------------------------------
   moravchick — entering an event's card (a zoom with parallax). The card's photo flies from where it lies into
   the head of what opens, zooming as it goes, the picture moving more slowly than its frame, while the page
   comes up from behind it. Leaving, it flies back into the card.
   The photo in flight starts exactly as the card shows it (its zoom, its shade, its words) and lands exactly as
   the head shows it, and the other way round, so nothing jumps when one takes the other's place.

     veroZoom.open({ from: card, src, hero, panel, radius })          false when it cannot run
     veroZoom.close({ to: card, src, hero, panel, radius }, done)     (then open and close as usual)

   Styles: assets/card-zoom.css.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    var FLY = 'cubic-bezier(.65,0,.1,1)', SOFT = 'cubic-bezier(.16,1,.3,1)', ROUND = '20px';
    var CARD = '50% 50%', HEAD = '50% 18%';       // where the photo is cut: whole in the card, the faces kept in the wide head
    var DARK = '0 24px 60px rgba(0,0,0,.22)', NONE = '0 24px 60px rgba(0,0,0,0)';
    function cut(card) { return card && card.dataset.czAt || CARD; }     // (a card cut elsewhere says where: data-cz-at)
    function rect(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
    function seen(r) { return r.width > 40 && r.height > 40 && r.top < innerHeight - 30 && r.top + r.height > 30 && r.left < innerWidth - 30 && r.left + r.width > 30; }
    // No card in sight: from (and to) a smaller frame in the middle of the picture's own place.
    function within(r) { return { left: r.left + r.width * .12, top: r.top + r.height * .12, width: r.width * .76, height: r.height * .76 }; }
    function box(r, radius) { return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radius }; }
    function can(o) { return o.hero && o.panel && o.src && o.panel.animate && !(still && still.matches); }

    /* ---- How a card and a head show the photo: the picture's own zoom, the shade over it, the words on it ---- */
    function ofCard(card) {
        var pic = card.querySelector('.pgs-pic'), on = card.querySelector('.pgs-d');
        return { move: pic ? getComputedStyle(pic).transform : 'none', shade: on ? getComputedStyle(on).backgroundImage : 'none', words: on ? [].slice.call(on.children) : [] };
    }
    function ofHead(hero) {
        var par = parseFloat(getComputedStyle(hero).getPropertyValue('--cz-par')) || 0;      // (a head that was scrolled holds its photo back a little)
        return { move: par ? 'translateY(' + par + 'px)' : 'none', shade: getComputedStyle(hero, '::after').backgroundImage, words: [].filter.call(hero.children, function (x) { return x.tagName !== 'IMG'; }) };
    }
    // The words as they look now, on their own: the ghost lies outside the page's own styles for them.
    var LOOK = ('display box-sizing width height min-width max-width margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left ' +
        'border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius background-color color opacity ' +
        'font-family font-size font-weight font-style line-height letter-spacing text-align text-transform text-shadow text-decoration-line white-space overflow-x overflow-y text-overflow ' +
        'align-items justify-items justify-content flex-direction fill stroke stroke-width stroke-linecap stroke-linejoin').split(' ');
    function copy(el, host) {
        var n = el.cloneNode(true), a = [el].concat([].slice.call(el.querySelectorAll('*'))), b = [n].concat([].slice.call(n.querySelectorAll('*')));
        a.forEach(function (x, i) {
            var c = getComputedStyle(x), t = b[i];
            ['class', 'id', 'href', 'style'].forEach(function (k) { t.removeAttribute(k); });
            LOOK.forEach(function (p) { t.style.setProperty(p, c.getPropertyValue(p), 'important'); });
            t.style.setProperty('border', '0', 'important'); t.style.setProperty('animation', 'none', 'important');
        });
        // held to the corner it is nearest to, so it stays there while the frame changes its shape
        var r = el.getBoundingClientRect(), up = r.top - host.top < host.top + host.height - r.bottom, lf = r.left - host.left <= host.left + host.width - r.right + 1;
        n.style.setProperty('position', 'absolute', 'important'); n.style.setProperty('margin', '0', 'important');
        n.style.setProperty(up ? 'top' : 'bottom', (up ? r.top - host.top : host.top + host.height - r.bottom) + 'px', 'important');
        n.style.setProperty(lf ? 'left' : 'right', (lf ? r.left - host.left : host.left + host.width - r.right) + 'px', 'important');
        return n;
    }

    /* ---- The photo in flight ---- */
    var live = null;
    function fade(el, from, to, ms, wait) { el.animate([{ opacity: from }, { opacity: to }], { duration: ms, delay: wait || 0, easing: 'ease', fill: 'both' }); }
    // at: where it starts; a, z: how the photo looks there and where it lands (ofCard, ofHead; null: no card).
    function ghost(o, at, radius, a, z, ms) {
        if (live && live.end) live.end();                 // one still in the air lands at once
        if (live) live.remove();
        var g = document.createElement('div'), i = document.createElement('img');
        g.className = 'czg'; g.setAttribute('aria-hidden', 'true');
        i.alt = ''; i.decoding = 'sync'; i.src = o.src; g.appendChild(i);           // (sync: never a blank frame before it)
        function shade(bg) { var d = document.createElement('span'); d.className = 'czs'; d.style.backgroundImage = bg; g.appendChild(d); return d; }
        if (z && z.shade !== 'none') { var sz = shade(z.shade); if (a) fade(sz, 0, 1, ms * .8); }
        if (a && a.shade !== 'none') { var sa = shade(a.shade); if (z) fade(sa, 1, 0, ms * .8); }
        if (a && a.words.length) {                                                 // the words it leaves with go in a fade
            var w = document.createElement('div'); w.className = 'czw';
            a.words.forEach(function (x) { w.appendChild(copy(x, at)); }); g.appendChild(w); fade(w, 1, 0, 260);
        }
        var b = box(at, radius); for (var k in b) g.style[k] = b[k];
        document.body.appendChild(g);
        g.animate([{ boxShadow: NONE }, { boxShadow: DARK, offset: .45 }, { boxShadow: NONE }], { duration: ms, easing: 'linear', fill: 'forwards' });
        return (live = g);
    }
    function gone(g, wait) { g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: wait, fill: 'forwards' }).onfinish = function () { g.remove(); if (live === g) live = null; }; }
    // Runs once: when the flight ends, or at once when another begins.
    function landing(g, fly, f) { g.end = function () { g.end = null; f(); }; fly.onfinish = function () { if (g.end) g.end(); }; }
    // Back in its card, the words on the photo come up in a fade, line by line (its shade was there all along).
    function words(card) { ofCard(card).words.forEach(function (w, i) { w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 60 + i * 130, easing: 'ease', fill: 'backwards' }); }); }

    window.veroZoom = {
        open: function (o) {
            if (!can(o)) return false;
            if (live && live.end) live.end();
            var to = rect(o.hero), card = o.from && o.from.isConnected ? rect(o.from) : null, from = card && seen(card) ? card : within(to);
            var left = from === card ? o.from : null, a = left && ofCard(left), z = ofHead(o.hero);
            var g = ghost(o, from, ROUND, a, z, 780), i = g.firstChild;
            if (!left) fade(g, 0, 1, 180);
            o.hero.style.visibility = 'hidden';
            if (left) left.style.visibility = 'hidden';          // the card is in the air: not there twice
            // the frame flies; inside it the photo swells and drifts, then settles with it
            i.animate([{ objectPosition: cut(left) }, { objectPosition: HEAD }], { duration: 780, easing: FLY, fill: 'forwards' });
            i.animate([{ transform: a ? a.move : 'none' }, { transform: 'scale(1.3) translateY(5%)', offset: .5 }, { transform: z.move }], { duration: 780, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
            o.panel.animate([{ opacity: 0, translate: '0 64px' }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: 180, easing: SOFT, fill: 'backwards' });
            landing(g, g.animate([box(from, ROUND), box(to, o.radius || ROUND)], { duration: 780, easing: FLY, fill: 'forwards' }), function () { o.hero.style.visibility = ''; if (left) left.style.visibility = ''; gone(g, 40); });
            return true;
        },
        close: function (o, done) {
            if (!can(o)) return false;
            if (live && live.end) live.end();
            var from = rect(o.hero);
            if (!seen(from) || from.top < rect(o.panel).top - 4) return false;      // scrolled away inside the panel: the usual close
            var card = o.to && o.to.isConnected ? rect(o.to) : null, to = card && seen(card) ? card : within(from), radius = o.radius || ROUND;
            var back = to === card ? o.to : null, a = ofHead(o.hero), z = back && ofCard(back);
            var g = ghost(o, from, radius, a, z, 540), i = g.firstChild;
            if (!back) fade(g, 1, 0, 340, 80);                   // no card in sight: it clears on the way instead of landing
            o.hero.style.visibility = 'hidden';
            if (back) back.style.visibility = 'hidden';
            i.animate([{ transform: a.move }, { transform: 'scale(1.25) translateY(-3%)', offset: .5 }, { transform: z ? z.move : 'none' }], { duration: 540, easing: 'ease-in-out', fill: 'forwards' });
            i.animate([{ objectPosition: HEAD }, { objectPosition: cut(back) }], { duration: 540, easing: FLY, fill: 'forwards' });
            var off = o.panel.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 48px' }], { duration: 300, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
            landing(g, g.animate([box(from, radius), box(to, ROUND)], { duration: 540, easing: FLY, fill: 'forwards' }), function () {
                done(); off.cancel(); o.hero.style.visibility = ''; if (back) { back.style.visibility = ''; words(back); } gone(g, 0);
            });
            return true;
        }
    };
})();
