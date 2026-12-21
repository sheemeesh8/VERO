
/* Search rows rise above the keyboard: when a search field is focused, its bottom-docked bar sits a little above half the screen's height. */
(function(){if(window.__veroSearchLift)return;window.__veroSearchLift=1;
var SEL='input[type=search],input[data-usearch],input[inputmode=search],input[enterkeyhint=search],input[class*=search],input[class*=fsn-q],input[id*=search],input[id*=Search]';
var lifted=null;
function bar(el){var n=el;while(n&&n!==document.body){var cs=getComputedStyle(n);if(cs.position==='fixed'){var r=n.getBoundingClientRect();if(r.bottom>innerHeight*0.5&&r.height<innerHeight*0.5)return n;}n=n.parentElement;}return null;}
function lift(e){var el=e.target;if(!el||!el.matches||!el.matches(SEL))return;var b=bar(el);if(!b||b.hasAttribute('data-own-lift'))return;lifted=b;
 b.__vsl={bottom:b.style.getPropertyValue('bottom'),pb:b.style.getPropertyPriority('bottom'),top:b.style.getPropertyValue('top'),tr:b.style.transition};
 b.style.setProperty('transition','bottom .3s cubic-bezier(.22,1,.36,1)','important');b.style.setProperty('top','auto','important');b.style.setProperty('bottom','54vh','important');}
function drop(){var b=lifted;if(!b)return;lifted=null;var o=b.__vsl||{};
 if(o.bottom)b.style.setProperty('bottom',o.bottom,o.pb);else b.style.removeProperty('bottom');
 if(o.top)b.style.setProperty('top',o.top);else b.style.removeProperty('top');
 if(o.tr)b.style.transition=o.tr;else b.style.removeProperty('transition');}
document.addEventListener('focusin',lift,true);document.addEventListener('focusout',function(){setTimeout(function(){if(!document.activeElement||!document.activeElement.matches||!document.activeElement.matches(SEL))drop();},60);},true);
})();
/* Writable fields site-wide: a line, not a box. */
(function(){if(document.getElementById('veroLineInputs'))return;var s=document.createElement('style');s.id='veroLineInputs';s.textContent='\nhtml:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=submit]):not([type=color]):not([type=hidden]):not([class*=search]):not([class*=composer]):not([class*=fsn-q]):not([data-usearch]):not([class*=chat]),\nhtml:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) textarea:not([class*=composer]):not([class*=chat]), html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) select:not([class*=search]) {\n  border: 0 !important; border-bottom: 1px solid rgba(22,21,15,.22) !important; border-radius: 0 !important; background-color: transparent !important; box-shadow: none !important;\n  padding-left: 2px !important; padding-right: 2px !important; outline: none !important; }\nhtml:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=submit]):focus, html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) textarea:focus, html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) select:focus { border-bottom-color: #16150f !important; }\n html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) .sss-head.v-btn { border: 0 !important; border-radius: 0 !important; background: transparent !important; padding-left: 0 !important; padding-right: 0 !important; box-shadow: none !important; }\n html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) .sss-prefix, html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) .ps-uwrap { border: 0 !important; border-bottom: 1px solid rgba(22,21,15,.22) !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; padding-left: 0 !important; } html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) .sss-prefix input, html:not(#vz1):not(#vz2):not(#vz3):not(#vz4):not(#vz5) .ps-uwrap input { border-bottom: 0 !important; }\n';(document.head||document.documentElement).appendChild(s);})();
/* Numbers site-wide: Poppins Extra Light digits (option B). Same family names, digits only, so every page picks it up. */
(function(){if(document.getElementById('veroNumFont'))return;var s=document.createElement('style');s.id='veroNumFont';s.textContent="@font-face{font-family:'Raleway';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Lexend Giga';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Poppins';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Archivo';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Arimo';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Inter';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}@font-face{font-family:'Aharoni CLM';font-weight:100 900;font-style:normal;src:url(assets/fonts/poppins-200-latin.woff2) format('woff2');unicode-range:U+0030-0039;font-display:swap}";(document.head||document.documentElement).appendChild(s);})();
/* ------------------------------------------------------------------
   moravchick — behaviour for the shared page header (page-header.css).

   The back arrow (.ph-back) returns to wherever the user came from:
     • data-back-target="#id" → clicks the page's own exit control instead
       (upload flows confirm / save a draft before leaving; product pages
       run their own goBack()).
     • an inline onclick (product pages' goBack()) is left to run on its own.
     • otherwise history.back() when there is history, else the href.

   On pages that open on a hero image / video it also switches the header
   from transparent to a solid sticky header once the media is scrolled past.
   Hub pages set the section shown in the title with veroPageTitle(); a page
   embedded in another page hides its own header.
------------------------------------------------------------------ */
(function () {
    /* A page shown inside another page (the seller area's / profile's panels,
       the statistics page's dashboard) uses its host's header, so its own is
       hidden. The phone-frame wrapper is not a host page — it shows the page
       as-is. Runs before the body renders (this script is not deferred). */
    (function markEmbedded() {
        if (window.self === window.top) return;
        // phone-frame.html names its iframe "vero-phone" (readable from inside,
        // unlike the parent's address, which file:// previews block).
        if (window.name !== 'vero-phone') document.documentElement.classList.add('ph-embedded');
    })();

    /* Section title: hub pages (seller area, profile) switch sections in place
       and call veroPageTitle('Statistics') etc. The header shows the page's own
       name while its hero image is on screen, and the section's name once the
       page is scrolled down into the content (or right away on pages without
       a hero). veroPageTitle(null) goes back to the page's own name. */
    var sectionTitle = null;
    function header() { return document.querySelector('.page-header'); }
    function renderTitle() {
        var h = header(); if (!h) return;
        var n = h.querySelector('.ph-name'); if (!n) return;
        if (!h.hasAttribute('data-page-title')) h.setAttribute('data-page-title', n.textContent);
        var overHero = h.classList.contains('ph-overlay') && !h.classList.contains('ph-stuck');
        var text = (sectionTitle && !overHero) ? sectionTitle : h.getAttribute('data-page-title');
        if (n.textContent !== text) n.textContent = text;
    }
    window.veroPageTitle = function (text) {
        sectionTitle = (text || '').trim() || null;
        renderTitle();
    };

    /* Hubs that open a section as a layer over the hero (the profile) tell the
       header it is no longer over the image: veroPageHeaderSolid(true). */
    var forcedSolid = false, refreshOverlay = function () {};
    window.veroPageHeaderSolid = function (on) {
        forcedSolid = !!on;
        refreshOverlay();
    };

    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.ph-back');
        if (!b || b.hasAttribute('onclick')) return;   // inline handler (e.g. goBack()) runs itself
        var sel = b.getAttribute('data-back-target');
        var own = sel && document.querySelector(sel);
        if (own) { e.preventDefault(); own.click(); return; }
        if (window.history.length > 1) { e.preventDefault(); window.history.back(); }
        // else: the link's href navigates (page opened directly / in a new tab).
    });

    /* Header over a hero image / video (data-hero="<selector>"): transparent
       while the media is under it, a solid sticky header once the media has
       scrolled past (or, with data-stick="scroll", as soon as the page moves).
       data-hero="fixed" = a full-screen backdrop that never
       scrolls away, so the header simply stays transparent. Scroll events are
       captured so pages that scroll an inner container work too. */
    function initOverlay() {
        var hdr = document.querySelector('.page-header.ph-overlay[data-hero]');
        if (!hdr || hdr.getAttribute('data-hero') === 'fixed') return;
        var hero = document.querySelector(hdr.getAttribute('data-hero'));
        if (!hero) { hdr.classList.add('ph-stuck'); renderTitle(); return; }   // no media: never leave white text on white
        // data-stick="scroll": solid as soon as the page starts to scroll,
        // not only once the media is fully past.
        var early = hdr.getAttribute('data-stick') === 'scroll';
        var update = function () {
            var r = hero.getBoundingClientRect();
            hdr.classList.toggle('ph-stuck', forcedSolid || (early ? r.top < 0 : r.bottom <= hdr.offsetHeight));
            renderTitle();
        };
        refreshOverlay = update;
        document.addEventListener('scroll', update, { passive: true, capture: true });
        window.addEventListener('resize', update);
        update();
    }
    // Browsers without :has() — hide the feed's site header if header.js added one.
    function hideSiteHeader() {
        var sh = document.getElementById('siteHeader');
        if (sh && document.querySelector('.page-header')) sh.style.display = 'none';
    }
    function init() { initOverlay(); hideSiteHeader(); window.addEventListener('load', hideSiteHeader); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
