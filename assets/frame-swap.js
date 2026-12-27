/* moravchick — show an embedded page afresh without a blank moment.
   The new copy loads unseen beside the old one and takes its place once it is drawn. (Changing the src of
   the frame itself would blank it while it loads, and add a step to the history that Back then stops at.)
       fr = veroFrameSwap(fr, src, function (newFrame) { … })                                            */
(function () {
    'use strict';
    window.veroFrameSwap = function (fr, src, done) {
        if (fr.__next && fr.__next.parentNode) fr.__next.parentNode.removeChild(fr.__next);     // a newer one is wanted
        var n = fr.cloneNode(false), keep = fr.style.cssText;
        n.removeAttribute('id'); n.src = src; n.tabIndex = -1; n.setAttribute('aria-hidden', 'true');
        n.style.cssText = keep + ';position:absolute;visibility:hidden;pointer-events:none';
        fr.__next = n;
        n.addEventListener('load', function () {
            setTimeout(function () {
                if (fr.__next !== n || !fr.parentNode) return;
                var id = fr.id; fr.removeAttribute('id'); n.id = id;
                n.removeAttribute('aria-hidden'); n.removeAttribute('tabindex');
                n.style.cssText = fr.style.cssText;
                fr.style.cssText += ';position:absolute;pointer-events:none';
                requestAnimationFrame(function () { requestAnimationFrame(function () { if (fr.parentNode) fr.parentNode.removeChild(fr); }); });
                if (done) done(n);
            }, 260);
        }, { once: true });
        fr.parentNode.insertBefore(n, fr.nextSibling);
    };
})();
