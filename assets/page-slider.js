/* ------------------------------------------------------------------
   moravchick — the pages slider (home): New Arrivals, Sale, Autumn, Gender,
   Magazine, Events — each as its page's hero photo, the one in the middle
   large, its neighbours smaller at the sides; the page's name in large type
   over the photo's corner. Tapping the photo in the middle opens it: it grows
   to fill the screen and the page opens on that same photo (its hero).
   Styles: assets/page-slider.css.     VeroPageSlider(el)
------------------------------------------------------------------ */
(function () {
    'use strict';
    var PAGES = [
        { t: 'New Arrivals', e: 'Just in', img: 'gallery-hero.jpg', url: 'category.html?cat=new', h: .8 },
        { t: 'Sale', e: 'Up to 50% off', img: 'sale-hero.jpg', url: 'category.html?cat=sale', h: .8 },
        { t: 'Autumn', e: 'The season', img: 'clothing-hero.jpg', url: 'category.html?cat=autumn', h: .8 },
        { t: 'Gender', e: 'Shop by', img: 'women-hero.jpg', url: 'category.html?cat=gender', h: .8 },
        { t: 'Magazine', e: 'Editorial', img: 'magazine-hero.jpg', url: 'category.html?cat=magazine', h: .8 },
        { t: 'Events', e: 'What’s on', img: 'assets/hero/whats-on.jpg?v=1', url: 'events.html', h: 1 }
    ];
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.VeroPageSlider = function (el) {
        if (!el) return;
        el.classList.add('pgs');
        el.innerHTML = '<div class="pgs-cap" aria-hidden="true"><span class="pgs-e"></span><b class="pgs-t"></b></div>' +
            '<div class="pgs-rail" role="list">' + PAGES.map(function (p, i) {
                return '<a class="pgs-c" role="listitem" href="' + p.url + '" data-i="' + i + '" aria-label="' + esc(p.t) + '"><i style="background-image:url(\'' + p.img + '\')"></i></a>';
            }).join('') + '</div>' +
            '<div class="pgs-foot"><span class="pgs-n"></span><span class="pgs-go">Open &rarr;</span></div>';
        var rail = el.querySelector('.pgs-rail'), cards = [].slice.call(el.querySelectorAll('.pgs-c')), cap = el.querySelector('.pgs-cap');
        var cur = -1, raf = 0;
        cap.style.setProperty('--dir', 1);
        // The title comes into its place when the slider scrolls into view.
        if (!reduce && 'IntersectionObserver' in window) {
            cap.classList.add('pre');
            var io = new IntersectionObserver(function (es) {
                if (!es.some(function (e) { return e.isIntersecting; })) return;
                io.disconnect();
                cap.classList.add('enter'); void cap.offsetWidth; cap.classList.remove('pre');
                setTimeout(function () { cap.classList.remove('enter'); }, 1000);
            }, { threshold: .35 });
            io.observe(el);
        }

        function center(i) { var c = cards[i]; return c.offsetLeft + c.offsetWidth / 2 - rail.clientWidth / 2; }
        function setCap(i) {
            if (i === cur) return;
            var first = cur < 0; cap.style.setProperty('--dir', i > cur ? 1 : -1); cur = i;
            var p = PAGES[i];
            el.querySelector('.pgs-n').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(PAGES.length).padStart(2, '0');
            el.querySelector('.pgs-go').textContent = p.t + ' →';
            if (first || reduce) { cap.querySelector('.pgs-e').textContent = p.e; cap.querySelector('.pgs-t').textContent = p.t; return; }
            cap.classList.add('out');
            setTimeout(function () {
                if (cur !== i) return;
                cap.querySelector('.pgs-e').textContent = p.e; cap.querySelector('.pgs-t').textContent = p.t;
                cap.classList.remove('out'); cap.classList.add('in');
                void cap.offsetWidth; cap.classList.remove('in');
            }, 180);
        }
        // The one in the middle at full size; the further a photo is from the middle, the smaller and paler.
        function frame() {
            raf = 0;
            var mid = rail.scrollLeft + rail.clientWidth / 2, best = 0, bd = 1e9;
            cards.forEach(function (c, i) {
                var w = c.offsetWidth || 1, sd = (c.offsetLeft + w / 2 - mid) / (w + 14), d = Math.abs(sd), k = Math.min(d, 1.2);
                c.style.transform = 'scale(' + (1 - k * .24).toFixed(3) + ')';
                c.style.opacity = (1 - Math.min(d, 1) * .5).toFixed(3);
                // the photo drifts inside its frame a little slower than the frame itself
                c.firstChild.style.transform = 'translate3d(' + (-Math.max(-1, Math.min(1, sd)) * 7).toFixed(2) + '%,0,0) scale(1.16)';
                if (d < bd) { bd = d; best = i; }
            });
            cards.forEach(function (c, i) { c.classList.toggle('on', i === best); });
            setCap(best);
        }
        rail.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
        window.addEventListener('resize', frame);

        // Open: the middle photo grows to fill the screen (to the page's hero height), then the page opens.
        function openCard(i) {
            var c = cards[i], r = c.getBoundingClientRect(), p = PAGES[i];
            if (reduce) { location.href = p.url; return; }
            var o = document.createElement('div');
            o.className = 'pgs-zoom';
            o.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;background-image:url(\'' + p.img + '\')';
            document.body.appendChild(o);
            var veil = document.createElement('div'); veil.className = 'pgs-veil'; document.body.appendChild(veil);
            requestAnimationFrame(function () { requestAnimationFrame(function () {
                o.classList.add('go'); veil.classList.add('go');
                o.style.cssText = 'left:0;top:0;width:100vw;height:' + Math.round(p.h * 100) + 'vh;background-image:url(\'' + p.img + '\')';
            }); });
            setTimeout(function () { location.href = p.url; }, 620);
        }
        rail.addEventListener('click', function (e) {
            var c = e.target.closest('.pgs-c'); if (!c) return;
            e.preventDefault();
            var i = +c.dataset.i;
            if (i !== cur) rail.scrollTo({ left: center(i), behavior: reduce ? 'auto' : 'smooth' });
            else openCard(i);
        });
        el.querySelector('.pgs-go').addEventListener('click', function () { openCard(cur); });
        // Back from the page (restored from the back/forward cache): no leftover zoom.
        window.addEventListener('pageshow', function () { [].forEach.call(document.querySelectorAll('.pgs-zoom, .pgs-veil'), function (n) { n.remove(); }); });
        frame();
    };
})();
