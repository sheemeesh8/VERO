/* ------------------------------------------------------------------
   moravchick — entering an event's card (a zoom with parallax). The card's photo flies from where it lies into
   the head of what opens, zooming as it goes, the picture moving more slowly than its frame, while the page
   comes up from behind it. Leaving, it flies back into the card.

     veroZoom.open({ from: card, src, hero, panel, radius, shade })          false when it cannot run
     veroZoom.close({ to: card, src, hero, panel, radius, shade }, done)     (then open and close as usual)

   Styles: assets/card-zoom.css.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    var FLY = 'cubic-bezier(.65,0,.1,1)', SOFT = 'cubic-bezier(.16,1,.3,1)', ROUND = '20px';
    var CARD = '50% 50%', HEAD = '50% 18%';       // where the photo is cut: whole in the card, the faces kept in the wide head
    function cut(card) { return card && card.dataset.czAt || CARD; }     // (a card cut elsewhere says where: data-cz-at)
    function rect(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
    function seen(r) { return r.width > 40 && r.height > 40 && r.top < innerHeight - 30 && r.top + r.height > 30 && r.left < innerWidth - 30 && r.left + r.width > 30; }
    // No card in sight: from (and to) a smaller frame in the middle of the picture's own place.
    function within(r) { return { left: r.left + r.width * .12, top: r.top + r.height * .12, width: r.width * .76, height: r.height * .76 }; }
    function box(r, radius) { return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radius }; }
    function can(o) { return o.hero && o.panel && o.src && o.panel.animate && !(still && still.matches); }
    var live = null;
    function ghost(o, at, radius) {
        if (live) live.remove();
        var g = document.createElement('div'), i = document.createElement('img');
        g.className = 'czg' + (o.shade ? ' shade' : ''); g.setAttribute('aria-hidden', 'true');
        i.alt = ''; i.src = o.src; g.appendChild(i);
        var b = box(at, radius); for (var k in b) g.style[k] = b[k];
        document.body.appendChild(g);
        return (live = g);
    }
    function gone(g, wait) { g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: wait, fill: 'forwards' }).onfinish = function () { g.remove(); if (live === g) live = null; }; }

    // Back in its card, the words on the photo come up in a fade.
    function words(card) { var w = card.querySelector('.pgs-d'); if (w) w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 120, easing: 'ease', fill: 'backwards' }); }

    window.veroZoom = {
        open: function (o) {
            if (!can(o)) return false;
            var to = rect(o.hero), card = o.from && o.from.isConnected ? rect(o.from) : null, from = card && seen(card) ? card : within(to);
            var g = ghost(o, from, ROUND), left = from === card ? o.from : null;
            o.hero.style.visibility = 'hidden';
            if (left) left.style.visibility = 'hidden';          // the card is in the air: not there twice
            // the frame flies; inside it the photo swells and drifts, then settles with it
            g.firstChild.animate([{ objectPosition: cut(left) }, { objectPosition: HEAD }], { duration: 780, easing: FLY, fill: 'forwards' });
            g.firstChild.animate([{ transform: 'none' }, { transform: 'scale(1.3) translateY(5%)', offset: .5 }, { transform: 'none' }], { duration: 780, easing: 'cubic-bezier(.45,0,.25,1)' });
            o.panel.animate([{ opacity: 0, translate: '0 64px' }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: 180, easing: SOFT, fill: 'backwards' });
            g.animate([box(from, ROUND), box(to, o.radius || ROUND)], { duration: 780, easing: FLY, fill: 'forwards' }).onfinish = function () { o.hero.style.visibility = ''; if (left) left.style.visibility = ''; gone(g, 40); };
            return true;
        },
        close: function (o, done) {
            if (!can(o)) return false;
            var from = rect(o.hero);
            if (!seen(from)) return false;                    // scrolled away inside the panel: the usual close
            var card = o.to && o.to.isConnected ? rect(o.to) : null, to = card && seen(card) ? card : within(from), radius = o.radius || ROUND;
            var g = ghost(o, from, radius), back = to === card ? o.to : null;
            o.hero.style.visibility = 'hidden';
            if (back) back.style.visibility = 'hidden';
            g.firstChild.animate([{ transform: 'none' }, { transform: 'scale(1.2) translateY(-3%)', offset: .5 }, { transform: 'none' }], { duration: 540, easing: 'ease-in-out' });
            g.firstChild.animate([{ objectPosition: HEAD }, { objectPosition: cut(back) }], { duration: 540, easing: FLY, fill: 'forwards' });
            var fade = o.panel.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 48px' }], { duration: 300, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
            g.animate([box(from, radius), box(to, ROUND)], { duration: 540, easing: FLY, fill: 'forwards' }).onfinish = function () { done(); fade.cancel(); o.hero.style.visibility = ''; if (back) { back.style.visibility = ''; words(back); } gone(g, 0); };
            return true;
        }
    };
})();
