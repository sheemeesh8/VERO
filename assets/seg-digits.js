/* ------------------------------------------------------------------
   moravchick — figures as on a digital clock (seven segments), shared by the
   calendar's day (assets/dot-calendar.js) and the home page's Sales percent.

     var fig = VeroSegDigits(el);   // el gets the figures (sized by its height)
     fig.set('17');                 // digits; '-' lights only the middle bar

   Each figure is the seven slots as a faint ghost and seven bars that move: on a
   new value the lit bars slide and turn into the new figure's slots, bars no longer
   needed shrink away where they are, missing ones grow in place.
------------------------------------------------------------------ */
(function () {
    'use strict';
    var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
    var H = function (y) { return '9,' + y + ' 14,' + (y - 5) + ' 46,' + (y - 5) + ' 51,' + y + ' 46,' + (y + 5) + ' 14,' + (y + 5); };
    var V = function (x, y1, y2) { return x + ',' + y1 + ' ' + (x + 5) + ',' + (y1 + 5) + ' ' + (x + 5) + ',' + (y2 - 5) + ' ' + x + ',' + y2 + ' ' + (x - 5) + ',' + (y2 - 5) + ' ' + (x - 5) + ',' + (y1 + 5); };
    var SHAPE = { a: H(6), b: V(54, 9, 47), c: V(54, 53, 91), d: H(94), e: V(6, 53, 91), f: V(6, 9, 47), g: H(50) };
    var SLOT = { a: [30, 6, 0], g: [30, 50, 0], d: [30, 94, 0], b: [54, 28, 90], c: [54, 72, 90], f: [6, 28, 90], e: [6, 72, 90] };
    var BAR = '-21,0 -16,-5 16,-5 21,0 16,5 -16,5';
    var SVG = '<svg class="sg-dg" viewBox="-1 0 62 100" aria-hidden="true"><g class="sg-ghost">' +
        'abcdefg'.split('').map(function (k) { return '<polygon points="' + SHAPE[k] + '"/>'; }).join('') + '</g>' +
        [0, 1, 2, 3, 4, 5, 6].map(function () { return '<polygon class="sg-bar" points="' + BAR + '"/>'; }).join('') + '</svg>';
    var place = function (k, s) { var p = SLOT[k]; return 'translate(' + p[0] + 'px,' + p[1] + 'px) rotate(' + p[2] + 'deg) scaleX(' + (s == null ? (p[2] ? 38 / 42 : 1) : s) + ')'; };
    var dist = function (x, y) { var p = SLOT[x], q = SLOT[y]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };

    (function css() {
        if (document.getElementById('sg-digits-css')) return;
        var st = document.createElement('style'); st.id = 'sg-digits-css';
        st.textContent =
            '.sg-figs{display:flex;gap:.12em;height:1em;line-height:1;transform:skewX(-6deg);transform-origin:bottom left}' +
            '.sg-dg{height:100%;width:auto;overflow:visible;flex:none}' +
            '.sg-ghost polygon{fill:currentColor;opacity:.06}' +
            '.sg-bar{fill:currentColor;transform-box:view-box;transform-origin:0 0;transition:transform .62s cubic-bezier(.65,0,.25,1),opacity .4s ease}' +
            '.sg-dg+.sg-dg .sg-bar{transition-delay:70ms}' +
            '.sg-bar.instant{transition:none!important}' +
            '@media (prefers-reduced-motion:reduce){.sg-bar{transition:none}}';
        document.head.appendChild(st);
    })();

    function morph(svg, state, want, instant) {
        var bars = [].slice.call(svg.querySelectorAll('.sg-bar')), cur = state.slice();
        var need = want.split(''), next = cur.slice(), free = [];
        cur.forEach(function (k, j) { if (k && need.indexOf(k) > -1) need.splice(need.indexOf(k), 1); else if (k) free.push(j); });
        // The missing slots: each takes the nearest lit bar that's no longer needed.
        need.slice().forEach(function (k) {
            if (!free.length) return;
            var best = 0; free.forEach(function (j, x) { if (dist(cur[j], k) < dist(cur[free[best]], k)) best = x; });
            next[free[best]] = k; free.splice(best, 1); need.splice(need.indexOf(k), 1);
        });
        free.forEach(function (j) { next[j] = ''; });
        var grow = {};
        need.forEach(function (k) {
            var j = next.findIndex(function (x, y) { return !x && !cur[y]; });
            if (j < 0) j = next.indexOf('');
            next[j] = k; grow[j] = 1;
        });
        bars.forEach(function (bar, j) {
            var k = next[j];
            bar.classList.toggle('instant', !!instant);
            if (grow[j]) {   // appears in place
                bar.classList.add('instant'); bar.style.transform = place(k, 0); bar.style.opacity = 0;
                void bar.getBoundingClientRect();
                if (!instant) bar.classList.remove('instant');
                bar.style.transform = place(k); bar.style.opacity = 1;
            } else if (k) { bar.style.transform = place(k); bar.style.opacity = 1; }
            else if (cur[j]) { bar.style.transform = place(cur[j], 0); bar.style.opacity = 0; }
            else bar.style.opacity = 0;
        });
        return next;
    }

    window.VeroSegDigits = function (el) {
        if (!el) return null;
        el.classList.add('sg-figs');
        var states = [], shown = null;
        return {
            set: function (text) {
                text = String(text == null ? '' : text);
                if (el.querySelectorAll('.sg-dg').length !== text.length) {
                    el.innerHTML = new Array(text.length + 1).join(SVG);
                    states = []; shown = null;
                }
                el.setAttribute('role', 'img');
                el.setAttribute('aria-label', text.replace(/^0+(?=\d)/, '').replace('-', '—'));
                var still = shown == null || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
                [].forEach.call(el.querySelectorAll('.sg-dg'), function (svg, i) {
                    states[i] = morph(svg, states[i] || ['', '', '', '', '', '', ''], SEG[text[i]] != null ? SEG[text[i]] : '', still);
                });
                shown = text;
            }
        };
    };
})();
