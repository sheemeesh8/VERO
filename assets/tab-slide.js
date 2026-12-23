/* ------------------------------------------------------------------
   moravchick — moving between the pages of a personal area (the store
   area and the buyer's profile). The page slides sideways: the next tab
   comes in from the right, an earlier one from the left. The header and
   the tab bar hold still.

   On Luxury it is the pages slider of the home feed, laid sideways: the
   page steps back into the dark, both pass behind frosted glass, and the
   new one comes forward to fill the screen.

     veroTabSlide(dir, change)   dir 1 / -1 (0: no movement); change()
                                 switches the page.
   Drawn with the browser's View Transitions; without them, or with
   animations reduced, the page simply changes (returns false).
------------------------------------------------------------------ */
(function () {
    'use strict';
    var root = document.documentElement, turn = 0;
    var css = document.createElement('style');
    css.textContent =
        'html.ts-go .page-header{view-transition-name:ts-header}html.ts-go :is(#saNav,.area-tabs){view-transition-name:ts-tabs}html.ts-go #veroPreviewBar{view-transition-name:ts-plan}' +
        'html.ts-go::view-transition-group(ts-header),html.ts-go::view-transition-group(ts-tabs),html.ts-go::view-transition-group(ts-plan){z-index:5;animation-duration:.3s}' +
        'html.ts-go::view-transition-old(root),html.ts-go::view-transition-new(root){mix-blend-mode:normal;opacity:1;animation:.46s cubic-bezier(.32,.72,.18,1) both}' +
        'html.ts-go.ts-fwd::view-transition-old(root){animation-name:tsOutL}html.ts-go.ts-fwd::view-transition-new(root){animation-name:tsInR}' +
        'html.ts-go.ts-back::view-transition-old(root){animation-name:tsOutR}html.ts-go.ts-back::view-transition-new(root){animation-name:tsInL}' +
        '@keyframes tsOutL{to{transform:translateX(-100%)}}@keyframes tsInR{from{transform:translateX(100%)}}' +
        '@keyframes tsOutR{to{transform:translateX(100%)}}@keyframes tsInL{from{transform:translateX(-100%)}}' +
        // A black page is a turned one (motion.js); the held layers are drawn without that turn, so it is given to them here.
        ['new', 'old'].map(function (w) { return ['ts-header', 'ts-tabs', 'ts-plan'].map(function (n) { return 'html.ts-go.' + (w === 'new' ? 'vero-night' : 'ts-was-night') + '::view-transition-' + w + '(' + n + ')'; }).join(','); }).join(',') + '{filter:invert(1) hue-rotate(180deg)}' +
        // Luxury
        'html.ts-go.ts-lux::view-transition{background:#0a0a0a}' +
        'html.ts-go.ts-lux::view-transition-old(root),html.ts-go.ts-lux::view-transition-new(root){animation-duration:1.05s;animation-timing-function:cubic-bezier(.6,0,.2,1);transform-origin:50% 54%}' +
        'html.ts-go.ts-lux.ts-fwd{--ts:1}html.ts-go.ts-lux.ts-back{--ts:-1}' +
        'html.ts-go.ts-lux::view-transition-old(root){animation-name:tsLuxOut}html.ts-go.ts-lux::view-transition-new(root){animation-name:tsLuxIn}' +
        '@keyframes tsLuxOut{0%{transform:none;filter:none;clip-path:inset(0 round 0)}30%{transform:scale(.78);filter:none;clip-path:inset(0 round 14px)}' +
            '72%,100%{transform:translateX(calc(var(--ts)*-86%)) scale(.62);filter:blur(12px) brightness(.75);clip-path:inset(0 round 14px)}100%{opacity:0}}' +
        '@keyframes tsLuxIn{0%{opacity:0;transform:translateX(calc(var(--ts)*110%)) scale(.62);filter:blur(12px) brightness(.75);clip-path:inset(0 round 14px)}' +
            '24%{opacity:1}30%{transform:translateX(calc(var(--ts)*78%)) scale(.62);filter:blur(12px) brightness(.75);clip-path:inset(0 round 14px)}' +
            '72%{transform:scale(.78);filter:none;clip-path:inset(0 round 14px)}100%{opacity:1;transform:none;filter:none;clip-path:inset(0 round 0)}}';
    document.head.appendChild(css);

    function calm() {
        try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
        try { return !!(JSON.parse(localStorage.getItem('vero_settings')) || {}).reduceMotion; } catch (e) { return false; }
    }
    window.veroTabSlide = function (dir, change) {
        if (!dir || !document.startViewTransition || calm()) { change(false); return false; }
        var me = ++turn, lux = window.veroTier && veroTier() === 'luxury';
        root.classList.remove('ts-fwd', 'ts-back');
        root.classList.add('ts-go', dir > 0 ? 'ts-fwd' : 'ts-back'); root.classList.toggle('ts-lux', !!lux); root.classList.toggle('ts-was-night', root.classList.contains('vero-night'));
        var t = document.startViewTransition(function () { change(true); });
        t.ready.catch(function () {});                                   // skipped (a quick second tap): the page is in place anyway
        t.finished.catch(function () {}).then(function () { if (me === turn) root.classList.remove('ts-go', 'ts-fwd', 'ts-back', 'ts-lux', 'ts-was-night'); });
        return true;
    };
})();
