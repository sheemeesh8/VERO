/* ==========================================================================
   moravchick — The Magazine
   One issue per mode (The Closet for fashion, The Gallery for art), built as
   a feed of three kinds of block:

     PIECES   product cards in several forms — the site's own card
              (collections.js cardHTML), an over-photo card, a spotlight
              spread, a sale card, a numbered shortlist and a shop-the-look
              row. Every piece is a real listing from veroCollections.
     STORIES  articles: a cover story, wide features, cards and text-only
              entries. Tapping one opens the reader (full article, with the
              pieces it talks about under "Shop the story").
     PHOTOS   full-width editorial photographs, diptychs and pull quotes.

   Tabs at the top narrow the feed to one kind. Self-contained: injects its
   own styles and overlay. Exposes window.openMagazine / closeMagazine.
   ========================================================================== */
(function () {
    'use strict';

    // Headings in Bodoni. site-font.css forces Raleway at specificity 4,0,0 with
    // !important, so the serif rule climbs one step higher (as home.css does).
    var SERIF = ':not(#mgz):not(#mgz):not(#mgz):not(#mgz):not(#mgz)';

    var CSS = `
    .mag-root {
        --ink: #111; --paper: #fff; --ground: #F2F2F2; --muted: #6f6b66; --line: #e6e3de; --red: #6e1f2a;
        --gut: clamp(16px, 4vw, 56px);
        position: fixed; inset: 0; z-index: 700; background: var(--paper); color: var(--ink);
        overflow-y: auto; overflow-x: hidden; display: none; direction: ltr;
        -webkit-font-smoothing: antialiased; overscroll-behavior: contain;
    }
    /* As a page's content: in the page's own flow, its tabs staying under the page's header. */
    .mag-root.mag-page { position: static; z-index: auto; display: block; overflow: visible; }
    .mag-root.mag-page { scroll-margin-top: calc(66px + env(safe-area-inset-top, 0px)); }   /* the photo's arrow leads to the tabs, the photo just behind the header, so it turns white */
    .mg-row > .mg-sc { padding-bottom: 16px; }
    .mag-root.open { display: block; animation: mgFade .4s ease both; }
    @keyframes mgFade { from { opacity: 0 } to { opacity: 1 } }
    .mag-root *, .mag-root *::before, .mag-root *::after { box-sizing: border-box; }
    .mag-root img { display: block; max-width: 100%; }
    :where(.mag-root) a { color: inherit; text-decoration: none; }
    :where(.mag-root) button { font: inherit; color: inherit; }
    .mag-root .mg-serif${SERIF}, .mag-pop .mg-serif${SERIF} { font-family: Involve, GoogleSansHe, sans-serif !important; letter-spacing: 0; }

    /* ---- Top bar: close · masthead · Fashion/Art ---- */
    .mg-bar { position: sticky; top: 0; z-index: 5; background: rgba(255,255,255,.92);
        -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border-bottom: 1px solid var(--line); }
    .mg-bar-in { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px;
        padding: 12px var(--gut); }
    .mg-x { width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--ink); background: var(--paper);
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: background .2s, color .2s; }
    .mg-x:hover { background: var(--ink); color: var(--paper); }
    .mg-x svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.6; }
    .mg-mast { text-align: center; line-height: 1; }
    .mg-mast b { display: block; font-size: clamp(20px, 3vw, 28px); font-weight: 500; letter-spacing: .04em; }
    .mg-mast small { display: block; margin-top: 4px; font-size: 9px; letter-spacing: .32em; text-transform: uppercase; color: var(--muted); }
    .mg-mode { justify-self: end; display: inline-flex; border: 1px solid var(--ink); border-radius: 999px; padding: 2px; }
    .mg-mode button { border: 0; background: none; cursor: pointer; padding: 6px 12px; border-radius: 999px;
        font-size: 10px; letter-spacing: .16em; text-transform: uppercase; }
    .mg-mode button.on { background: var(--ink); color: var(--paper); }
    .mg-tabs { display: flex; justify-content: center; gap: clamp(14px, 3vw, 34px); padding: 0 var(--gut);
        overflow-x: auto; scrollbar-width: none; }
    .mg-tabs::-webkit-scrollbar { display: none; }
    /* The site's own choice: words, the chosen one over a straight line. */
    .mg-tabs button { position: relative; border: 0; background: none; cursor: pointer; padding: 10px 0 13px; white-space: nowrap;
        font-size: 10px; font-weight: 500; letter-spacing: .24em; text-transform: uppercase; color: var(--muted); transition: color .3s; -webkit-tap-highlight-color: transparent; }
    .mg-tabs button::after { content: ''; position: absolute; left: 0; right: .24em; bottom: 6px; height: 1.5px; background: var(--red);
        transform: scaleX(0); transform-origin: left; transition: transform .45s cubic-bezier(.22,1,.36,1); }
    .mg-tabs button.on { color: var(--ink); }
    .mg-tabs button.on::after { transform: scaleX(1); }
    /* In a page the row is black, and runs on into the cover story. */
    .mag-page .mg-tabs { gap: 30px; padding-block: 14px 12px; background: #15140f; }
    .mag-page .mg-tabs button { color: rgba(255,255,255,.55); }
    .mag-page .mg-tabs button.on { color: #fff; }
    .mag-page .mg-tabs button::after { background: #d0616f; }

    /* ---- Feed ---- */
    .mg-feed { padding: 0 var(--gut) 40px; }
    .mg-feed.mg-found { display: flow-root; min-height: 100vh; background: #fff; }
    .mg-row { display: grid; grid-template-columns: repeat(12, 1fr); gap: clamp(14px, 2vw, 28px);
        margin-top: clamp(36px, 6vw, 80px); align-items: stretch; }
    .mg-s3 { grid-column: span 3; } .mg-s4 { grid-column: span 4; } .mg-s5 { grid-column: span 5; }
    .mg-s6 { grid-column: span 6; } .mg-s7 { grid-column: span 7; } .mg-s8 { grid-column: span 8; }
    .mg-s12 { grid-column: 1 / -1; }
    .mg-head { grid-column: 1 / -1; display: flex; align-items: baseline; justify-content: space-between; gap: 16px;
        border-top: 1px solid var(--ink); padding-top: 12px; margin-bottom: -4px; }
    .mg-head h2 { margin: 0; font-size: clamp(24px, 3.2vw, 38px); font-weight: 500; line-height: 1.05; }
    .mg-head span { font-size: 10px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
    .mg-kick { display: inline-block; font-size: 10px; letter-spacing: .22em; text-transform: uppercase; font-weight: 600; }
    .mg-kick.red { color: var(--red); }
    .mg-meta { font-size: 10.5px; letter-spacing: .08em; color: var(--muted); }
    .mg-img { position: relative; overflow: hidden; background: var(--ground); }
    .mg-img img { position: relative; z-index: 1; width: 100%; height: 100%; object-fit: cover; transition: transform 1.2s cubic-bezier(.22,1,.36,1); }
    .mg-img .mg-glyph { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
        font-size: clamp(54px, 8vw, 110px); line-height: 1; }
    .mg-hov:hover .mg-img img { transform: scale(1.04); }
    /* A button, as on the rest of the site: words over a line as long as they are. */
    .mg-cta { display: inline-flex; align-items: center; gap: 10px; margin-top: 20px; padding: 6px 0 8px; border: 0; background: none; position: relative;
        font-size: 10.5px; font-weight: 500; letter-spacing: .18em; text-transform: uppercase; color: var(--ink); cursor: pointer;
        transition: opacity .2s; -webkit-tap-highlight-color: transparent; }
    .mg-cta::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 1.5px; background: var(--red); }
    .mg-cta:active { opacity: .55; }
    .mg-cta.inv { color: #fff; } .mg-cta.inv::after { background: #d0616f; }
    .mg-price s { color: var(--muted); margin-right: 6px; font-weight: 400; }
    .mg-price b { font-weight: 600; }
    .mg-price .off { color: var(--red); }

    /* Cover story */
    .mg-cover { position: relative; display: block; margin: 0 calc(var(--gut) * -1); height: min(86vh, 820px); min-height: 460px;
        color: #fff; cursor: pointer; overflow: hidden; background: #222; }
    .mg-cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: mgZoom 14s ease-out both; }
    @keyframes mgZoom { from { transform: scale(1.08) } to { transform: scale(1) } }
    .mg-cover::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(0,0,0,.7) 0%, rgba(0,0,0,.08) 55%, rgba(0,0,0,.25) 100%); }
    .mg-cover-in { position: absolute; z-index: 1; left: var(--gut); right: var(--gut); bottom: clamp(26px, 6vw, 70px); max-width: 860px; }
    .mg-cover-top { position: absolute; z-index: 1; top: 20px; left: var(--gut); right: var(--gut); display: flex; justify-content: space-between; }
    .mg-cover h1 { margin: 14px 0 12px; font-size: clamp(36px, 6.4vw, 88px); line-height: .98; font-weight: 500; }
    .mg-cover p { margin: 0; max-width: 52ch; font-size: clamp(13px, 1.4vw, 16px); line-height: 1.6; opacity: .92; }

    /* PIECES — the site card wrapper */
    .mg-pc .product-card { width: 100%; }
    /* Over-photo card */
    .mg-po { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 420px;
        height: 100%; color: #fff; overflow: hidden; background: #1b1b1b; }
    .mg-po .mg-img { position: absolute; inset: 0; background: #d9d6d0; }
    .mg-po .mg-img .mg-glyph { font-size: clamp(90px, 12vw, 160px); padding-bottom: 90px; }
    .mg-po::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(0,0,0,.72), rgba(0,0,0,0) 55%); pointer-events: none; }
    .mg-po-in { position: relative; z-index: 1; padding: 22px; }
    .mg-po h3 { margin: 8px 0 6px; font-size: clamp(22px, 2.4vw, 30px); font-weight: 500; line-height: 1.05; }
    .mg-po .mg-price s { color: rgba(255,255,255,.65); }
    .mg-po .mg-price .off { color: #ff8a8a; }
    /* Spotlight spread */
    .mg-ps { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(18px, 3vw, 40px); align-items: center; height: 100%; }
    .mg-ps .mg-img { aspect-ratio: 4 / 5; }
    .mg-ps .mg-num { font-size: clamp(56px, 7vw, 96px); line-height: .85; font-weight: 500; }
    .mg-ps h3 { margin: 10px 0 12px; font-size: clamp(26px, 3vw, 42px); line-height: 1.04; font-weight: 500; }
    .mg-ps p { margin: 0; font-size: 13.5px; line-height: 1.75; color: #3b3935; max-width: 44ch; }
    .mg-specs { list-style: none; padding: 0; margin: 18px 0 0; }
    .mg-specs li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 12px; }
    .mg-specs li span:first-child { font-size: 9.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
    .mg-ps .mg-price { margin-top: 14px; font-size: 17px; }
    /* Sale card */
    .mg-pd { display: flex; flex-direction: column; height: 100%; background: var(--ink); color: var(--paper); padding: 22px; min-height: 380px; }
    .mg-pd .big { font-size: clamp(64px, 7.5vw, 112px); line-height: .9; font-weight: 500; margin: 10px 0 auto; color: #6e1f2a; }
    .mg-pd .mg-img { aspect-ratio: 16 / 10; margin: 16px 0; background: #2a2a2a; }
    .mg-pd h3 { margin: 0 0 6px; font-size: 20px; font-weight: 500; }
    .mg-pd .mg-price s { color: #9a9a9a; }
    /* Numbered shortlist */
    .mg-pl { border-top: 1px solid var(--ink); height: 100%; }
    .mg-pl h3 { margin: 14px 0 6px; font-size: clamp(24px, 2.6vw, 34px); font-weight: 500; }
    .mg-pl ol { list-style: none; margin: 10px 0 0; padding: 0; }
    .mg-pl li a { display: grid; grid-template-columns: 34px 64px 1fr auto; gap: 14px; align-items: center;
        padding: 12px 0; border-bottom: 1px solid var(--line); }
    .mg-pl li a:hover { background: #faf9f7; }
    .mg-pl .n { font-size: 22px; }
    .mg-pl .mg-img { width: 64px; height: 64px; }
    .mg-pl .mg-img .mg-glyph { font-size: 30px; }
    .mg-pl .nm { font-size: 14px; font-weight: 500; line-height: 1.25; }
    .mg-pl .sl { font-size: 11px; color: var(--muted); margin-top: 2px; }
    .mg-pl .mg-price { font-size: 12.5px; text-align: right; }
    /* Shop the look */
    .mg-look.noimg, .mg-sf:not(:has(.mg-img)) { grid-template-columns: 1fr; }
    .mg-cover.noimg { height: auto; min-height: 380px; background: #1b1916; }
    .mg-look { display: grid; grid-template-columns: 7fr 5fr; gap: clamp(18px, 3vw, 40px); align-items: stretch; }
    .mg-look > .mg-img { min-height: 520px; }
    .mg-look-list { display: flex; flex-direction: column; }
    .mg-look-list h3 { margin: 10px 0 8px; font-size: clamp(26px, 3vw, 40px); font-weight: 500; line-height: 1.05; }
    .mg-look-list > p { margin: 0 0 14px; font-size: 13.5px; line-height: 1.7; color: #3b3935; }
    .mg-mini { display: grid; grid-template-columns: 96px 1fr auto; gap: 16px; align-items: center; padding: 14px 0; border-top: 1px solid var(--line); }
    .mg-mini .mg-img { width: 96px; aspect-ratio: 3 / 4; }
    .mg-mini .mg-img .mg-glyph { font-size: 40px; }
    .mg-mini .nm { font-size: 15px; font-weight: 500; }
    .mg-mini .sl { font-size: 11px; color: var(--muted); margin-top: 3px; }
    .mg-mini .go { font-size: 10px; letter-spacing: .2em; text-transform: uppercase; border-bottom: 1px solid var(--ink); padding-bottom: 2px; }

    /* STORIES */
    .mg-sf { display: grid; grid-template-columns: 1.25fr 1fr; gap: clamp(18px, 3vw, 40px); align-items: center; cursor: pointer; height: 100%; }
    .mg-sf .mg-img { aspect-ratio: 4 / 5; }
    .mg-sf h3, .mg-sc h3, .mg-st h3 { font-weight: 500; line-height: 1.06; }
    .mg-sf h3 { margin: 12px 0 14px; font-size: clamp(28px, 3.4vw, 50px); }
    .mg-sf p, .mg-sc p, .mg-st p { margin: 0 0 14px; font-size: 13.5px; line-height: 1.7; color: #3b3935; }
    .mg-sc { display: flex; flex-direction: column; cursor: pointer; height: 100%; }
    .mg-sc .mg-img { aspect-ratio: 4 / 3; margin-bottom: 14px; }
    .mg-sc h3 { margin: 8px 0 10px; font-size: clamp(21px, 2.2vw, 28px); }
    .mg-sc .mg-meta { margin-top: auto; }
    .mg-st { display: block; cursor: pointer; border-top: 1px solid var(--ink); padding-top: 14px; height: 100%; }
    .mg-st .n { font-size: 44px; line-height: 1; }
    .mg-st h3 { margin: 10px 0 10px; font-size: clamp(20px, 2vw, 26px); }
    .mg-read { display: inline-block; margin-top: 4px; font-size: 10px; letter-spacing: .2em; text-transform: uppercase; border-bottom: 1px solid currentColor; padding-bottom: 2px; }

    /* PHOTOS */
    .mg-ph { position: relative; margin: 0; }
    .mg-ph .mg-img { height: min(78vh, 760px); min-height: 340px; }
    .mg-ph.half .mg-img { height: auto; aspect-ratio: 4 / 5; min-height: 0; }
    .mg-ph figcaption { display: flex; justify-content: space-between; gap: 16px; margin-top: 10px; font-size: 11px; color: var(--muted); }
    .mg-ph figcaption b { color: var(--ink); font-weight: 600; letter-spacing: .16em; text-transform: uppercase; font-size: 10px; }
    .mg-ph.bleed { margin: 0 calc(var(--gut) * -1); }
    .mg-ph.bleed figcaption { padding: 0 var(--gut); }
    .mg-q { display: flex; flex-direction: column; justify-content: center; height: 100%; padding: clamp(24px, 3vw, 40px);
        background: var(--ground); min-height: 320px; }
    .mg-q .mk { font-size: 80px; line-height: .6; }
    .mg-q blockquote { margin: 10px 0 18px; font-size: clamp(22px, 2.6vw, 34px); line-height: 1.25; font-weight: 500; }
    .mg-q cite { font-style: normal; font-size: 10px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
    .mg-gal { columns: 3; column-gap: clamp(14px, 2vw, 28px); margin-top: 36px; }
    .mg-gal .mg-ph { break-inside: avoid; margin-bottom: clamp(18px, 2.4vw, 32px); }
    .mg-gal .mg-ph .mg-img { height: auto; min-height: 0; }
    .mg-gal .mg-ph .mg-img img { height: auto; }

    /* Foot */
    .mg-foot { margin-top: clamp(50px, 8vw, 110px); border-top: 1px solid var(--ink); padding: 34px var(--gut) 60px; text-align: center; }
    .mg-foot .mg-mark { display: block; width: 200px; height: 23px; margin: 18px auto 22px; background: #131313; -webkit-mask: url('assets/brand/moravchick.svg?v=1') center / contain no-repeat; mask: url('assets/brand/moravchick.svg?v=1') center / contain no-repeat; }
    .mg-foot p { font-size: 12px; color: var(--muted); margin: 10px 0 0; }
    .mg-empty { grid-column: 1 / -1; padding: 60px 0; text-align: center; color: var(--muted); font-size: 13px; }

    /* ---- Reader ---- */
    .mg-reader { position: fixed; inset: 0; z-index: 710; background: var(--paper); color: var(--ink); overflow-y: auto; overflow-x: hidden;
        display: none; overscroll-behavior: contain; }
    .mg-reader.open { display: block; animation: mgUp .45s cubic-bezier(.22,1,.36,1) both; }
    @keyframes mgUp { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }
    .mg-rbar { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 12px var(--gut); background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
        border-bottom: 1px solid var(--line); }
    .mg-back { display: inline-flex; align-items: center; gap: 8px; border: 0; background: none; cursor: pointer;
        font-size: 10.5px; letter-spacing: .2em; text-transform: uppercase; }
    .mg-back svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.6; }
    .mg-prog { position: absolute; left: 0; bottom: -1px; height: 2px; background: var(--red); width: 0; }
    .mg-r-hero { height: min(72vh, 720px); min-height: 320px; }
    .mg-r-head { max-width: 760px; margin: 0 auto; padding: clamp(28px, 5vw, 56px) var(--gut) 0; text-align: center; }
    .mg-r-head h1 { margin: 14px 0 16px; font-size: clamp(34px, 5.4vw, 66px); line-height: 1.02; font-weight: 500; }
    .mg-r-head .dek { margin: 0 auto 18px; max-width: 46ch; font-size: clamp(15px, 1.6vw, 18px); line-height: 1.6; color: #3b3935; }
    .mg-r-body { max-width: 680px; margin: 0 auto; padding: 18px var(--gut) 0; }
    .mg-r-body p { font-size: 16.5px; line-height: 1.85; color: #222; margin: 0 0 22px; }
    .mg-r-body > p:first-of-type::first-letter { float: left; font-family: Involve, GoogleSansHe, sans-serif; font-size: 66px; line-height: .82; padding: 6px 10px 0 0; }
    .mg-r-body h2 { font-size: clamp(22px, 2.6vw, 30px); font-weight: 500; margin: 38px 0 14px; }
    .mg-r-body blockquote { margin: 38px 0; padding: 22px 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink);
        font-size: clamp(22px, 2.8vw, 32px); line-height: 1.3; text-align: center; }
    .mg-r-body figure { margin: 34px calc(var(--gut) * -1); }
    .mg-r-body figure .mg-img { aspect-ratio: 16 / 10; }
    .mg-r-body figcaption { padding: 8px var(--gut) 0; font-size: 11.5px; color: var(--muted); }
    .mg-r-more { padding: 0 var(--gut) 50px; }
    .mg-r-more .mg-grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(14px, 2vw, 28px); margin-top: 20px; }
    .mg-r-more .mg-grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(14px, 2vw, 28px); margin-top: 20px; }

    /* ---- Brand popup ---- */
    .mag-pop { position: fixed; inset: 0; z-index: 720; display: none; }
    .mag-pop.open { display: block; animation: mgFade .25s ease both; }
    .mag-pop-backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.5); }
    .mag-pop-card { position: relative; z-index: 1; background: #fff; color: #111; max-width: 440px; width: calc(100% - 32px);
        margin: 18vh auto 0; padding: 30px 28px 32px; border: 1px solid #111; }
    .mag-pop-card h3 { font-size: 28px; font-weight: 500; margin: 8px 0 12px; }
    .mag-pop-card p { font-size: 13.5px; line-height: 1.75; color: #333; margin: 0; }
    .mag-pop-x { position: absolute; top: 12px; right: 14px; border: none; background: none; font-size: 16px; cursor: pointer; }
    .mg-brand { border: 0; background: none; padding: 0; cursor: pointer; text-decoration: underline; text-underline-offset: 3px;
        text-decoration-color: #b9b5ae; font-size: inherit; color: inherit; }

    @media (max-width: 900px) {
        .mg-s3 { grid-column: span 6; } .mg-s4, .mg-s5, .mg-s7 { grid-column: span 6; }
        .mg-s6, .mg-s8 { grid-column: 1 / -1; }
        .mg-row.r-cards3 > .mg-s4 { grid-column: 1 / -1; }
        .mg-gal { columns: 2; }
        .mg-r-more .mg-grid4 { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 640px) {
        .mg-bar-in { grid-template-columns: auto 1fr auto; }
        .mg-mast { text-align: left; }
        .mg-mode button { padding: 6px 9px; letter-spacing: .1em; }
        .mg-row { grid-template-columns: repeat(2, 1fr); gap: 14px; }
        .mg-row > * { grid-column: 1 / -1 !important; }
        .mg-row > .mg-s3 { grid-column: span 1 !important; }
        .mg-ps, .mg-sf, .mg-look { grid-template-columns: 1fr; }
        .mg-look > .mg-img { min-height: 0; aspect-ratio: 4 / 5; }
        .mg-po { min-height: 460px; }
        .mg-pd { min-height: 0; }
        .mg-gal { columns: 1; }
        .mg-r-more .mg-grid3 { grid-template-columns: 1fr; }
        .mg-r-body p { font-size: 15.5px; }
        .mg-pl li a { grid-template-columns: 26px 56px 1fr auto; gap: 10px; }
        .mg-pl .mg-img { width: 56px; height: 56px; }
    }
    @media (prefers-reduced-motion: reduce) {
        .mag-root.open, .mg-reader.open, .mg-cover img { animation: none; }
        .mg-img img { transition: none; }
    }
    `;

    function ensureStyles() {
        if (document.getElementById('magStyles')) return;
        var s = document.createElement('style');
        s.id = 'magStyles';
        s.textContent = CSS;
        document.head.appendChild(s);
    }

    // ---- Helpers ------------------------------------------------------------
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
    function VC() { return window.veroCollections || null; }
    function pad(n) { return String(n).padStart(2, '0'); }
    function money(n) { var v = VC(); return v ? v.money(n) : '₪' + Math.round(Number(n) || 0).toLocaleString('en-US'); }

    var ICON = {
        x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
    };

    // ---- Products -----------------------------------------------------------
    function isArtPiece(p) { return !!(p._raw && (p._raw.type === 'art' || p.collection === 'interiors')); }
    function productsFor(mode) {
        var v = VC(); if (!v) return [];
        var art = mode === 'art';
        return v.allProducts()
            .filter(function (p) { return art ? isArtPiece(p) : !isArtPiece(p); })
            .map(function (p) { p._d = v.discountOf(p._raw); return p; })
            // Real listings (newest first) ahead of the demo spread; promoted pieces lead each group.
            .sort(function (a, b) {
                var da = a._raw && a._raw.demo ? 1 : 0, db = b._raw && b._raw.demo ? 1 : 0;
                if (da !== db) return da - db;
                if (!!b.promoted !== !!a.promoted) return b.promoted ? 1 : -1;
                return (b.createdAt || 0) - (a.createdAt || 0);
            });
    }
    function hrefOf(p) {
        var d = p._d || {};
        var payload = JSON.stringify({
            name: p.name, price: d.onSale ? d.price : (d.original != null ? d.original : p.price), icon: p.icon, cover: p.cover || '',
            category: p.category || '', seller: p.seller, rating: (p._raw && p._raw.rating) || 4.5,
            type: isArtPiece(p) ? 'art' : 'clothing'
        });
        return 'product-showcase.html?product=' + encodeURIComponent(payload);
    }
    // The piece's picture: its cut-out / cover, or (for the photo-led forms) its own
    // gallery shot; otherwise its mark on the card ground.
    function pImg(p, lifestyle) {
        var src = lifestyle ? ((p.gallery && p.gallery[0]) || p.cover) : (p.cover || (p.gallery && p.gallery[0]));
        if (src && !/^(data:|blob:)/.test(src)) src = '';   // no stock photographs in the magazine: a seller's own upload only, else the glyph
        return '<div class="mg-img"><span class="mg-glyph" aria-hidden="true">' + esc(p.icon || '🛍️') + '</span>' +
            (src ? '<img src="' + esc(src) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.remove()">' : '') + '</div>';
    }
    function priceHTML(p) {
        var d = p._d || { onSale: false, original: p.price };
        return d.onSale
            ? '<span class="mg-price"><s>' + money(d.original) + '</s><b>' + money(d.price) + '</b> <span class="off">−' + d.percent + '%</span></span>'
            : '<span class="mg-price"><b>' + money(d.original != null ? d.original : p.price) + '</b></span>';
    }
    function brand(name) { return '<button type="button" class="mg-brand" data-brand="' + esc(name) + '">' + esc(name) + '</button>'; }
    function descOf(p) {
        var r = p._raw || {};
        if (p.description) return p.description;
        var bits = [r.fabric, r.color && r.color.toLowerCase()].filter(Boolean).join(', ');
        return (bits ? bits.charAt(0).toUpperCase() + bits.slice(1) + '. ' : '') + 'Listed by ' + p.seller + ' and ready for its next home.';
    }

    // Product card forms -------------------------------------------------------
    // 1 · the site's own card (product-card.css), unchanged
    function cardClassic(p, span) {
        var v = VC();
        return '<div class="mg-pc ' + (span || 'mg-s3') + '">' + (v ? v.cardHTML(p) : '') + '</div>';
    }
    // 2 · over-photo
    function cardOverlay(p, span) {
        return '<a class="mg-po mg-hov ' + (span || 'mg-s4') + '" href="' + esc(hrefOf(p)) + '">' + pImg(p, true) +
            '<div class="mg-po-in"><span class="mg-kick">' + esc(p.category || 'The piece') + '</span>' +
            '<h3 class="mg-serif">' + esc(p.name) + '</h3>' +
            '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px">' +
            '<span>' + esc(p.seller) + '</span>' + priceHTML(p) + '</div></div></a>';
    }
    // 3 · spotlight spread
    function cardSpotlight(p, n, span) {
        var r = p._raw || {};
        var specs = [['Category', p.category], ['Material', r.fabric || r.material], ['Colour', r.color], ['Size', r.size]]
            .filter(function (s) { return s[1]; });
        return '<div class="mg-ps ' + (span || 'mg-s8') + '">' +
            '<a class="mg-hov" href="' + esc(hrefOf(p)) + '">' + pImg(p) + '</a>' +
            '<div><span class="mg-kick red">Editor’s pick</span>' +
            '<div class="mg-num mg-serif" style="margin-top:10px">' + pad(n) + '</div>' +
            '<h3 class="mg-serif">' + esc(p.name) + '</h3>' +
            '<p>' + esc(descOf(p)) + '</p>' +
            '<ul class="mg-specs">' + specs.map(function (s) { return '<li><span>' + esc(s[0]) + '</span><span>' + esc(s[1]) + '</span></li>'; }).join('') +
            '<li><span>Seller</span><span>' + brand(p.seller) + '</span></li></ul>' +
            '<div class="mg-price">' + priceHTML(p) + '</div>' +
            '<a class="mg-cta" href="' + esc(hrefOf(p)) + '">View the piece →</a></div></div>';
    }
    // 4 · sale card
    function cardDeal(p, span) {
        var d = p._d || {};
        return '<a class="mg-pd mg-hov ' + (span || 'mg-s4') + '" href="' + esc(hrefOf(p)) + '">' +
            '<span class="mg-kick">' + (d.eos ? 'End of season' : 'On sale') + '</span>' +
            '<div class="big mg-serif">−' + (d.percent || 0) + '%</div>' + pImg(p) +
            '<h3 class="mg-serif">' + esc(p.name) + '</h3>' +
            '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px"><span>' + esc(p.seller) + '</span>' + priceHTML(p) + '</div></a>';
    }
    // 5 · numbered shortlist
    function cardList(title, kicker, list, span) {
        return '<div class="mg-pl ' + (span || 'mg-s6') + '"><span class="mg-kick" style="margin-top:12px">' + esc(kicker) + '</span>' +
            '<h3 class="mg-serif">' + esc(title) + '</h3><ol>' +
            list.map(function (p, i) {
                return '<li><a href="' + esc(hrefOf(p)) + '"><span class="n mg-serif">' + pad(i + 1) + '</span>' + pImg(p) +
                    '<span><div class="nm">' + esc(p.name) + '</div><div class="sl">' + esc(p.seller) + '</div></span>' + priceHTML(p) + '</a></li>';
            }).join('') + '</ol></div>';
    }
    // 6 · shop the look: a photograph beside the pieces in it
    function cardLook(photo, list, title, text) {
        return '<div class="mg-look mg-s12' + (photo && photo.img ? '' : ' noimg') + '">' + (photo && photo.img ? '<div class="mg-img"><img src="' + esc(photo.img) + '" alt="" loading="lazy"></div>' : '') +
            '<div class="mg-look-list"><span class="mg-kick red">Shop the look</span><h3 class="mg-serif">' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
            list.map(function (p) {
                return '<a class="mg-mini mg-hov" href="' + esc(hrefOf(p)) + '">' + pImg(p) +
                    '<span><div class="nm">' + esc(p.name) + '</div><div class="sl">' + esc(p.seller) + ' · ' + priceHTML(p) + '</div></span>' +
                    '<span class="go">Shop</span></a>';
            }).join('') + '</div></div>';
    }

    // ---- Stories --------------------------------------------------------------
    // Body blocks: plain strings are paragraphs; {h}, {q}, {img, cap} are subheads,
    // pull quotes and photographs. `shop` picks the listings the story is about.
    var STORIES = {
        fashion: [
            { id: 'buy-less', kicker: 'Essay', title: 'The case for buying less, and better',
              dek: 'A wardrobe that works is not a big one. It is one where every piece earns its hanger.',
              img: 'assets/hero/women-editorial.jpg', by: 'moravchick Editors',
              shop: function (p) { var r = p._raw || {}; return /Wool|Cashmere|Linen/.test(r.fabric || '') || (r.style || []).indexOf('Quiet Luxury') > -1; },
              body: [
                'Open most wardrobes and you will find the same thing: a few pieces worn every week, and a long tail of things bought for a version of life that never quite arrived. The answer is not discipline. It is a different question at the moment of buying.',
                'Instead of asking whether something is nice, ask what it replaces, what it goes with, and whether you would still reach for it on a grey Tuesday. A piece that passes all three is rarely an impulse buy, and rarely regretted.',
                { h: 'Fabric first' },
                'Good cloth is the quiet engine of a good wardrobe. Wool that has been worn for a few seasons softens rather than pills. Linen creases honestly and comes back from the wash better. Cashmere, cared for, outlives the trend that sold it.',
                { q: 'Buy the coat you will still be wearing in ten winters, not the one you will be photographed in once.' },
                'Second-hand is where this thinking pays off most. A piece that has already lived a little has already proved itself: the seams held, the colour stayed, the shape survived. You are buying the evidence, not the promise.',
                'Start with one category you wear every day. Replace the weakest thing in it with the best you can find. Then stop, and wear it.'
              ] },
            { id: 'one-coat', kicker: 'Outerwear', title: 'A coat is a decision you make once',
              dek: 'The trench, the parka and the overcoat: three shapes that do most of the work, and how to choose between them.',
              img: 'assets/hero/autumn-hero.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Outerwear|Knitwear/.test(p.category); },
              body: [
                'Nothing in a wardrobe is seen as often as a coat. From October to March it is, for most people, the outfit. That is a good reason to choose it slowly.',
                'The trench is the most forgiving: long enough to cover a suit, light enough for a shirt, and cut to be worn open. Dense cotton gabardine is the fabric to look for. It takes rain and keeps its line.',
                { img: 'women-hero.jpg', cap: 'Worn open, belted loose: the trench at its easiest.' },
                'A parka is for real cold. Look at the hood, the cuffs and the zip before the logo. A down fill that still lofts after years of wear is the sign of one that was made well.',
                { q: 'Shoulders first. Everything else can be altered.' },
                'Whatever the shape, check the shoulders before anything else. Sleeves can be shortened and hems lifted, but a coat that does not sit on your shoulders will never sit right.'
              ] },
            { id: 'read-label', kicker: 'Guide', title: 'How to read a label in ten seconds',
              dek: 'Composition, care and country: what the small print tells you about how a piece will age.',
              img: 'assets/hero/unisex-slide.jpg', by: 'moravchick Editors',
              shop: function (p) { var r = p._raw || {}; return /Cotton|Leather/.test(r.fabric || ''); },
              body: [
                'Turn a garment inside out before you look at the price. The label at the side seam tells you more about a piece than the one at the collar.',
                { h: 'Composition' },
                'Single fibres age predictably. A hundred percent cotton, wool or linen will wear in. Blends are not bad, but a small amount of elastane in trousers or denim is what usually gives out first.',
                { h: 'Care' },
                'A piece that says dry-clean only and was clearly washed anyway will show it at the collar and cuffs. Look there. If they are crisp, the previous owner looked after it.',
                { q: 'The side-seam label is a CV. Read it before the interview.' },
                'Finally, look at the stitching around the label itself. Even, dense stitches on a hidden seam are a quiet promise about the seams you can see.'
              ] },
            { id: 'denim', kicker: 'Denim', title: 'Denim, broken in by someone else',
              dek: 'Why a pair of jeans is often better on its second owner.',
              img: 'assets/hero/women-slide.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Denim|Shoes|Bags/.test(p.category); },
              body: [
                'Raw denim is stiff, dark and slightly uncomfortable. It takes months of wear to soften and fade into something that feels like yours. Buying second-hand skips straight to the good part.',
                'Look at the fades: lighter lines across the hips and behind the knees mean the jeans were worn, not washed into submission. Even, all-over paleness usually means the opposite.',
                { q: 'The best fades are earned slowly, and inherited gladly.' },
                'Check the crotch seam and the back pockets for thinning. Everything else, from a frayed hem to a faded wallet mark, is character.'
              ] },
            { id: 'summer-light', kicker: 'Season', title: 'Summer, packed light',
              dek: 'Linen, straw and leather: a short list for long days.',
              img: 'hero-beach.jpg', by: 'moravchick Editors',
              shop: function (p) { return p.collection === 'summer' || /Linen/.test((p._raw || {}).fabric || ''); },
              body: [
                'A summer wardrobe should fit in a small bag. Two linen shirts, one set you can wear together or apart, sandals that can walk a city, and a hat that actually shades your face.',
                'Linen is the fabric of the season for a reason: it breathes, it dries fast and it looks better rumpled. Second-hand linen has already been softened by washing, which is exactly what you want.',
                { q: 'If it cannot be rolled into a bag, it is not a summer piece.' },
                'Leather sandals are worth buying used: the footbed has already moulded, and a good cobbler can replace a sole for a fraction of the price of a new pair.'
              ] },
            { id: 'rack', kicker: 'On resale', title: 'The rack is the new library',
              dek: 'How second-hand changed from a compromise into the most interesting place to shop.',
              img: 'assets/hero/home-rack.jpg', by: 'moravchick Editors',
              shop: function () { return true; },
              body: [
                'A rack of second-hand clothes reads like a library: every piece has a history, and some of the best ones are out of print.',
                'What used to be a hunt is now a conversation. Sellers describe how a piece was worn, buyers ask about the fit, and the piece moves on to someone who will wear it properly.',
                { q: 'Every piece on the rail has already been chosen once.' },
                'The result is a wardrobe that does not look like anyone else’s, built from pieces that have already proved they last.'
              ] }
        ],
        art: [
            { id: 'one-piece', kicker: 'Interiors', title: 'Living with one good piece',
              dek: 'A room does not need to be full. It needs one thing worth looking at.',
              img: 'assets/hero/home-art.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Furniture|Sculpture/.test(p.category); },
              body: [
                'Interior designers often start a room with a single object: a console, a chair, a bust on a plinth. Everything else is arranged to give it room.',
                'It is a useful discipline at home too. Before adding, take something away. Let one piece carry the room, and choose the rest to support it rather than compete.',
                { q: 'Empty space is not unfinished. It is the frame.' },
                'Collectible furniture and art keep their value because they are chosen this way: not to fill a gap, but to be looked at for years.'
              ] },
            { id: 'stone', kicker: 'Material', title: 'Why stone feels calm',
              dek: 'Travertine, marble and alabaster bring weight and quiet into a room.',
              img: 'assets/hero/art-sculpture.jpg', by: 'moravchick Editors',
              shop: function (p) { var r = p._raw || {}; return /Stone|Bronze|Ceramic/.test(r.fabric || '') || /Sculpture|Ceramics/.test(p.category); },
              body: [
                'Stone is the oldest material in the house, and it still does something nothing else does: it makes a room feel settled.',
                'Travertine, with its open pores and warm beige, softens a minimal room. Marble reads cooler and more formal. Alabaster glows when light passes through it, which is why it has been used for lamps for centuries.',
                { img: 'assets/hero/art-home.jpg', cap: 'A single vessel on a bare surface: the quietest kind of display.' },
                { q: 'Heavy things make a room feel still.' },
                'A small stone piece goes a long way. One side table or one bust on a shelf is enough to anchor a space that is otherwise light and soft.'
              ] },
            { id: 'light', kicker: 'Lighting', title: 'The last thing you buy, the first thing you notice',
              dek: 'Lamps change a room more than paint does. How to layer them.',
              img: 'art-hero.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Lighting|Textiles/.test(p.category); },
              body: [
                'Most rooms are lit from the ceiling, which is the least flattering place light can come from. The fix is not a better ceiling fixture. It is lamps.',
                'Think in three layers: one light low (a table lamp or candles), one at eye level (a floor lamp with a fabric shade), and the overhead light used only when you are looking for something.',
                { q: 'Light the room for the evening you want, not the one you have.' },
                'Warm bulbs, fabric shades and translucent materials like linen, paper and alabaster do most of the work. A room lit this way looks finished even when it is not.'
              ] },
            { id: 'canvas', kicker: 'Wall art', title: 'Hanging a canvas without regret',
              dek: 'Height, scale and spacing: three rules that make any wall look considered.',
              img: 'assets/hero/art-canvas.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Wall Art|Mirrors/.test(p.category); },
              body: [
                'The most common mistake is hanging too high. The centre of a painting should sit roughly at eye level, around 145 cm from the floor, whatever the height of the ceiling.',
                'Scale matters more than subject. Over a sofa or a console, a work should cover about two-thirds of the furniture’s width. Smaller than that, and it floats; larger, and it crowds.',
                { q: 'Hang for the eye, not for the ceiling.' },
                'When in doubt, cut paper to the size of the frame and tape it to the wall for a day. You will know by the evening.'
              ] },
            { id: 'chair', kicker: 'Collecting', title: 'The second life of a chair',
              dek: 'Why collectible furniture is one of the few things that improves with use.',
              img: 'gallery-hero.jpg', by: 'moravchick Editors',
              shop: function (p) { return /Furniture|Rugs/.test(p.category); },
              body: [
                'A well-made chair is designed to be sat in for decades. Oiled wood darkens, wool bouclé softens, leather takes the shape of the person who uses it most.',
                'That is why pre-owned pieces are so often the better buy: the wood has settled, the joints have proved themselves, and the patina you would otherwise wait years for is already there.',
                { q: 'A chair is finished by the people who sit in it.' },
                'Look for solid joinery, not screws and brackets, and for upholstery that can be replaced. The frame is the investment.'
              ] }
        ]
    };
    var PHOTOS = {
        fashion: [
            { img: 'assets/hero/men-slide.jpg', tag: 'The look', cap: 'Suede, white cotton and a good belt. Nothing more.' },
            { img: 'women-hero.jpg', tag: 'Coast', cap: 'Late light, salt air, one linen layer.' },
            { img: 'assets/hero/kids-slide.jpg', tag: 'Tailoring', cap: 'A soft blazer over stripes: weekend tailoring.' },
            { img: 'men-hero.jpg', tag: 'Park', cap: 'Black on black, in the last of the leaves.' },
            { img: 'magazine-hero.jpg', tag: 'Still life', cap: 'The morning table: a jacket on the chair, a book left open.' }
        ],
        art: [
            { img: 'assets/hero/art-section-poster.jpg', tag: 'Outside in', cap: 'The view a room is built around.' },
            { img: 'assets/hero/art-home.jpg', tag: 'Cobalt', cap: 'Blown glass, bare branches, a white wall.' },
            { img: 'assets/hero/art-home-glass.jpg', tag: 'Glass', cap: 'A vessel, a few branches, and nothing else.' },
            { img: 'assets/hero/art-sale-poster.jpg', tag: 'Texture', cap: 'Silk in the dark: colour as material.' },
            { img: 'assets/hero/art-canvas-light.jpg', tag: 'Canvas', cap: 'Sea and sun, painted flat.' }
        ]
    };
    // No photographs in the magazine (until it has its own): the stories keep their
    // words, the photo spots and the Photos tab are left out.
    Object.keys(STORIES).forEach(function (m) { STORIES[m].forEach(function (s) { s.img = ''; s.body = s.body.filter(function (b) { return !(b && b.img); }); }); });
    PHOTOS = { fashion: [], art: [] };
    var QUOTES = {
        fashion: [
            { q: 'The best wardrobe is one that has already lived a little.', by: 'The Closet' },
            { q: 'Style is knowing what to keep.', by: 'The Closet' }
        ],
        art: [
            { q: 'A work chosen, not bought, changes the room it lives in.', by: 'The Gallery' },
            { q: 'Give one object room, and the whole space breathes.', by: 'The Gallery' }
        ]
    };

    function words(s) { return s.body.reduce(function (n, b) { var t = typeof b === 'string' ? b : (b.q || b.h || ''); return n + t.split(/\s+/).length; }, 0); }
    function readTime(s) { return Math.max(2, Math.round(words(s) / 200) + 1) + ' min read'; }
    function storyImg(s) { return s.img ? '<div class="mg-img"><img src="' + esc(s.img) + '" alt="" loading="lazy"></div>' : ''; }

    function storyFeature(s, span) {
        return '<article class="mg-sf mg-hov ' + (span || 'mg-s8') + '" data-story="' + esc(s.id) + '" tabindex="0" role="link">' + storyImg(s) +
            '<div><span class="mg-kick red">' + esc(s.kicker) + '</span><h3 class="mg-serif">' + esc(s.title) + '</h3><p>' + esc(s.dek) + '</p>' +
            '<div class="mg-meta">' + esc(s.by) + ' · ' + readTime(s) + '</div><span class="mg-cta">Read the story →</span></div></article>';
    }
    function storyCard(s, span) {
        return '<article class="mg-sc mg-hov ' + (span || 'mg-s4') + '" data-story="' + esc(s.id) + '" tabindex="0" role="link">' + storyImg(s) +
            '<span class="mg-kick red">' + esc(s.kicker) + '</span><h3 class="mg-serif">' + esc(s.title) + '</h3><p>' + esc(s.dek) + '</p>' +
            '<div class="mg-meta">' + readTime(s) + '</div></article>';
    }
    function storyText(s, n, span) {
        return '<article class="mg-st ' + (span || 'mg-s4') + '" data-story="' + esc(s.id) + '" tabindex="0" role="link">' +
            '<span class="n mg-serif">' + pad(n) + '</span><br><span class="mg-kick">' + esc(s.kicker) + '</span>' +
            '<h3 class="mg-serif">' + esc(s.title) + '</h3><p>' + esc(s.dek) + '</p><span class="mg-read">Read · ' + readTime(s) + '</span></article>';
    }
    function photo(ph, cls) {
        if (!ph || !ph.img) return '';
        return '<figure class="mg-ph ' + (cls || 'mg-s12') + '"><div class="mg-img"><img src="' + esc(ph.img) + '" alt="' + esc(ph.cap) + '" loading="lazy"></div>' +
            '<figcaption><b>' + esc(ph.tag) + '</b><span>' + esc(ph.cap) + '</span></figcaption></figure>';
    }
    function quote(q, span) {
        return '<div class="mg-q ' + (span || 'mg-s4') + '"><span class="mk mg-serif">“</span><blockquote class="mg-serif">' + esc(q.q) + '</blockquote><cite>' + esc(q.by) + '</cite></div>';
    }
    function head(title, note) { return '<div class="mg-head"><h2 class="mg-serif">' + esc(title) + '</h2>' + (note ? '<span>' + esc(note) + '</span>' : '') + '</div>'; }
    function row(html, cls) { if (!html) return ''; return '<section class="mg-row' + (cls ? ' ' + cls : '') + '">' + html + '</section>'; }

    // ---- Issue state ----------------------------------------------------------
    var st = { mode: 'fashion', tab: 'all' };
    function issueName(mode) { return mode === 'art' ? 'The Gallery' : 'The Closet'; }
    function issueDate() { return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }

    // Hands out pieces in order without repeats (wrapping only once the list runs out).
    function picker(list) {
        var i = 0, used = {};
        return {
            next: function (n, test) {
                var out = [];
                for (var k = 0; k < list.length && out.length < n; k++) {
                    var p = list[(i + k) % list.length];
                    if (used[p.id] || (test && !test(p))) continue;
                    out.push(p); used[p.id] = 1;
                }
                if (!test) i += out.length;
                return out;
            },
            rest: function () { return list.filter(function (p) { return !used[p.id]; }); }
        };
    }

    function buildAll(mode) {
        var P = productsFor(mode), S = STORIES[mode], Ph = PHOTOS[mode], Q = QUOTES[mode];
        var pk = picker(P), out = [], n = 0;
        var lead = S[0];
        var onSale = function (p) { return p._d && p._d.onSale; };
        var withPhoto = function (p) { return !!(p.cover || (p.gallery && p.gallery[0])); };

        // Cover story
        out.push('<a class="mg-cover' + (lead.img ? '' : ' noimg') + '" data-story="' + esc(lead.id) + '" href="#" role="link">' + (lead.img ? '<img src="' + esc(lead.img) + '" alt="">' : '') +
            '<div class="mg-cover-top"><span class="mg-kick">' + esc(issueName(mode)) + '</span><span class="mg-kick">' + esc(issueDate()) + '</span></div>' +
            '<div class="mg-cover-in"><span class="mg-kick">Cover story · ' + esc(lead.kicker) + '</span><h1 class="mg-serif">' + esc(lead.title) + '</h1>' +
            '<p>' + esc(lead.dek) + '</p><span class="mg-cta inv">Read the story →</span></div></a>');

        if (!P.length) {
            out.push(row(head('Stories') + S.slice(1).map(function (s) { return storyCard(s); }).join('')));
            return out.join('');
        }
        var a = pk.next(4);
        out.push(row(head('New this week', a.length + ' pieces') + a.map(function (p) { return cardClassic(p); }).join('')));

        var ov = pk.next(1, withPhoto)[0] || pk.next(1)[0];
        out.push(row(storyFeature(S[1]) + (ov ? cardOverlay(ov) : quote(Q[0]))));
        out.push(row(photo(Ph[0], 'mg-s12 bleed')));

        var sp = pk.next(1)[0];
        if (sp) out.push(row(cardSpotlight(sp, ++n) + quote(Q[0])));

        var deal = pk.next(1, onSale)[0] || pk.next(1)[0];
        out.push(row(storyCard(S[2]) + storyCard(S[3]) + (deal ? (deal._d.onSale ? cardDeal(deal) : cardOverlay(deal)) : ''), 'r-cards3'));

        var sl = pk.next(5);
        if (sl.length) out.push(row(cardList('The shortlist', 'Five to know', sl) + photo(Ph[1], 'mg-s6 half')));

        var look = pk.next(3);
        if (look.length) out.push(row(cardLook(Ph[2], look,
            mode === 'art' ? 'A room in three pieces' : 'One look, three pieces',
            mode === 'art' ? 'Everything you need to set the tone of a room, picked from what is on moravchick now.'
                           : 'Picked from what is on moravchick now, to wear together or apart.')));

        var b = pk.next(4);
        if (b.length) out.push(row(head('More from the edit') + b.map(function (p) { return cardClassic(p); }).join('')));

        var more = S.slice(4);
        if (more.length) out.push(row(head('Also in this issue') + more.map(function (s, i) { return storyText(s, i + 5, more.length === 1 ? 'mg-s12' : (more.length === 2 ? 'mg-s6' : 'mg-s4')); }).join('')));

        var sp2 = pk.next(1)[0];
        if (sp2) out.push(row(quote(Q[1]) + cardSpotlight(sp2, ++n)));

        out.push(row(photo(Ph[3], 'mg-s6 half') + photo(Ph[4], 'mg-s6 half')));

        var rest = pk.rest();
        if (rest.length) out.push(row(head('Every piece in the issue', rest.length + ' more') + rest.map(function (p, i) {
            return (i % 7 === 6) ? cardOverlay(p, 'mg-s6') : cardClassic(p);
        }).join('')));
        return out.join('');
    }
    function buildPieces(mode) {
        var P = productsFor(mode);
        if (!P.length) return row('<div class="mg-empty">No pieces yet.</div>');
        var out = [row(head('Pieces', P.length + ' on moravchick'))], buf = [], n = 0;
        P.forEach(function (p, i) {
            if (i && i % 9 === 0) {
                out.push(row(buf.join(''))); buf = [];
                out.push(row(cardSpotlight(p, ++n, 'mg-s12')));
            } else if (i % 9 === 4 && p._d && p._d.onSale) {
                buf.push(cardDeal(p, 'mg-s3'));
            } else buf.push(cardClassic(p));
        });
        if (buf.length) out.push(row(buf.join('')));
        return out.join('');
    }
    function buildStories(mode) {
        var S = STORIES[mode];
        return row(head('Stories', S.length + ' in this issue') + storyFeature(S[0], 'mg-s12')) +
            row(S.slice(1).map(function (s) { return storyCard(s); }).join(''));
    }
    function buildPhotos(mode) {
        // The issue's photographs, then the story covers. Skip any frame that's already in (or a lighter print of one that is).
        var seen = {}, all = [];
        PHOTOS[mode].concat(STORIES[mode].map(function (s) { return { img: s.img, tag: s.kicker, cap: s.title }; })).forEach(function (ph) {
            var key = ph.img.replace(/-light(?=\.)/, '');
            if (!seen[key]) { seen[key] = 1; all.push(ph); }
        });
        return row(head('Photographs', all.length + ' frames')) +
            '<div class="mg-gal">' + all.map(function (ph) { return photo(ph, ''); }).join('') + '</div>';
    }

    // The page's search (category.html): the issue's pieces and stories with these words in them.
    function buildFound(mode, q) {
        var W = window.veroWords, S = STORIES[mode].filter(function (s) { return W(q, [s.title, s.kicker, s.dek, s.by]); }),
            P = productsFor(mode).filter(function (p) { var r = p._raw || {}; return W(q, [p.name, p.seller, p.category, r.fabric, r.color]); });
        if (!P.length && !S.length) return row('<div class="mg-empty">Nothing in the magazine matches “' + esc(q) + '”.</div>');
        return (P.length ? row(head('Pieces', P.length + (P.length === 1 ? ' piece' : ' pieces')) + P.map(function (p) { return cardClassic(p); }).join('')) : '') +
            (S.length ? row(head('Stories', S.length + (S.length === 1 ? ' story' : ' stories')) + S.map(function (s) { return storyCard(s); }).join('')) : '');
    }
    window.veroMagazineFind = function (q) { st.q = q; if (document.getElementById('magRoot')) render(); };

    // ---- Render ---------------------------------------------------------------
    var TABS = [['all', 'All'], ['pieces', 'Pieces'], ['stories', 'Stories']];
    function render() {
        var root = document.getElementById('magRoot');
        var m = st.mode;
        var body = st.q ? buildFound(m, st.q) : st.tab === 'pieces' ? buildPieces(m) : st.tab === 'stories' ? buildStories(m) : st.tab === 'photos' ? buildPhotos(m) : buildAll(m);
        var tabs = '<nav class="mg-tabs" aria-label="Show">' + TABS.map(function (t) {
            return '<button type="button" data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
        }).join('') + '</nav>';
        if (root.classList.contains('mag-page')) { root.innerHTML = (st.q ? '' : tabs) + '<main class="mg-feed' + (st.q ? ' mg-found' : '') + '">' + body + '</main>'; return; }   // in a page: the page has its own header and footer
        root.innerHTML =
            '<header class="mg-bar"><div class="mg-bar-in">' +
                '<button class="mg-x" type="button" aria-label="Close the magazine" data-act="close">' + ICON.x + '</button>' +
                '<div class="mg-mast"><b class="mg-serif">' + esc(issueName(m)) + '</b><small>moravchick magazine</small></div>' +
                '<div class="mg-mode" role="tablist" aria-label="Section">' +
                    '<button type="button" data-mode="fashion" class="' + (m === 'fashion' ? 'on' : '') + '">Fashion</button>' +
                    '<button type="button" data-mode="art" class="' + (m === 'art' ? 'on' : '') + '">Art</button>' +
                '</div></div>' +
                tabs +
            '</header>' +
            '<main class="mg-feed">' + body + '</main>' +
            '<footer class="mg-foot"><b class="mg-mark" role="img" aria-label="moravchick"></b><p>' + esc(issueName(m)) + ' · ' + esc(issueDate()) + ' · every piece in this issue is available now.</p></footer>';
    }

    // ---- Reader -----------------------------------------------------------------
    function findStory(id) {
        var all = STORIES.fashion.concat(STORIES.art);
        for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
        return null;
    }
    function openStory(id) {
        var s = findStory(id); if (!s) return;
        var mode = STORIES.art.indexOf(s) > -1 ? 'art' : 'fashion';
        var rd = document.getElementById('magReader');
        if (!rd) { rd = document.createElement('div'); rd.id = 'magReader'; rd.className = 'mg-reader'; rd.setAttribute('role', 'dialog'); rd.setAttribute('aria-modal', 'true'); document.getElementById('magRoot').appendChild(rd); }
        var shop = productsFor(mode).filter(s.shop).slice(0, 4);
        var others = STORIES[mode].filter(function (x) { return x !== s; }).slice(0, 3);
        var body = s.body.map(function (b) {
            if (typeof b === 'string') return '<p>' + esc(b) + '</p>';
            if (b.h) return '<h2 class="mg-serif">' + esc(b.h) + '</h2>';
            if (b.q) return '<blockquote class="mg-serif">' + esc(b.q) + '</blockquote>';
            if (b.img) return '<figure><div class="mg-img"><img src="' + esc(b.img) + '" alt="" loading="lazy"></div><figcaption>' + esc(b.cap || '') + '</figcaption></figure>';
            return '';
        }).join('');
        rd.innerHTML =
            '<div class="mg-rbar"><button type="button" class="mg-back" data-act="back">' + ICON.back + 'Back to the issue</button>' +
            '<span class="mg-kick">' + esc(issueName(mode)) + '</span><span class="mg-prog"></span></div>' +
            (s.img ? '<div class="mg-img mg-r-hero"><img src="' + esc(s.img) + '" alt=""></div>' : '') +
            '<header class="mg-r-head"><span class="mg-kick red">' + esc(s.kicker) + '</span><h1 class="mg-serif">' + esc(s.title) + '</h1>' +
            '<p class="dek">' + esc(s.dek) + '</p><div class="mg-meta">By ' + esc(s.by) + ' · ' + readTime(s) + '</div></header>' +
            '<div class="mg-r-body">' + body + '</div>' +
            '<div class="mg-r-more">' +
                (shop.length ? '<section class="mg-row">' + head('Shop the story', shop.length + ' pieces') + '</section><div class="mg-grid4">' +
                    shop.map(function (p) { return cardClassic(p, 'mg-free'); }).join('') + '</div>' : '') +
                '<section class="mg-row">' + head('Keep reading') + '</section><div class="mg-grid3">' +
                    others.map(function (x) { return storyCard(x, 'mg-free'); }).join('') + '</div>' +
            '</div>';
        rd.classList.add('open');
        document.body.style.overflow = 'hidden';
        rd.scrollTop = 0;
        if (!rd.dataset.bound) {
            rd.addEventListener('scroll', function () {
                var bar = rd.querySelector('.mg-prog'); if (!bar) return;
                var max = rd.scrollHeight - rd.clientHeight;
                bar.style.width = (max > 0 ? Math.min(100, rd.scrollTop / max * 100) : 0) + '%';
            }, { passive: true });
            rd.dataset.bound = '1';
        }
    }
    function closeStory() {
        var rd = document.getElementById('magReader');
        if (rd && rd.classList.contains('open')) { rd.classList.remove('open'); if (rd.parentNode.classList.contains('mag-page')) document.body.style.overflow = ''; return true; }
        return false;
    }

    function pageBar() { var h = document.querySelector('.page-header'); return h ? h.offsetHeight : 0; }

    // ---- Open / close -------------------------------------------------------------
    function currentMode() {
        try { if (document.body.getAttribute('data-mode') === 'art') return 'art'; } catch (e) {}
        try { if (localStorage.getItem('vero_category') === 'art') return 'art'; } catch (e) {}
        return 'fashion';
    }
    function bind(root) {
        root.addEventListener('click', onClick);
        root.addEventListener('keydown', function (e) {
            if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-story]')) { e.preventDefault(); openStory(e.target.getAttribute('data-story')); }
        });
    }
    // The issue as the content of a page (category.html?cat=magazine, where the home's Magazine slide leads).
    function mountMagazine(host, mode) {
        ensureStyles();
        st.mode = mode === 'art' ? 'art' : 'fashion'; st.tab = 'all';
        host.id = 'magRoot'; host.className = 'mag-root mag-page';
        bind(host); render();
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeStory(); });
    }
    function openMagazine(mode) {
        ensureStyles();
        st.mode = (mode === 'art') ? 'art' : (mode === 'fashion' || mode === 'clothing') ? 'fashion' : currentMode();
        st.tab = 'all';
        var root = document.getElementById('magRoot');
        if (!root) {
            root = document.createElement('div');
            root.id = 'magRoot';
            root.className = 'mag-root';
            root.setAttribute('role', 'dialog');
            root.setAttribute('aria-modal', 'true');
            root.setAttribute('aria-label', 'Magazine');
            document.body.appendChild(root);
            bind(root);
        }
        render();
        root.classList.add('open');
        root.scrollTop = 0;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
    }
    function closeMagazine() {
        var root = document.getElementById('magRoot');
        closeStory();
        if (root) root.classList.remove('open');
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
        if (e.key !== 'Escape') return;
        var pop = document.getElementById('magBrandPop');
        if (pop && pop.classList.contains('open')) return closeMagBrand();
        if (!closeStory()) closeMagazine();
    }
    function onClick(e) {
        var t = e.target;
        var b = t.closest('[data-brand]');
        if (b) { e.preventDefault(); return magBrandPopup(b.getAttribute('data-brand')); }
        var act = t.closest('[data-act]');
        if (act) { var a = act.getAttribute('data-act'); if (a === 'close') closeMagazine(); else if (a === 'back') closeStory(); return; }
        var md = t.closest('[data-mode]');
        if (md && md.closest('.mg-mode')) { st.mode = md.getAttribute('data-mode'); st.tab = 'all'; render(); document.getElementById('magRoot').scrollTop = 0; return; }
        var tb = t.closest('[data-tab]');
        if (tb) {
            st.tab = tb.getAttribute('data-tab'); render();
            var root = document.getElementById('magRoot');
            root.scrollTop = 0;
            if (root.classList.contains('mag-page')) { var y = root.getBoundingClientRect().top - pageBar(); if (y < 0) window.scrollBy({ top: y, behavior: 'instant' }); }
            return;
        }
        var s = t.closest('[data-story]');
        if (s) { e.preventDefault(); openStory(s.getAttribute('data-story')); }
    }

    // ---- Seller popup ---------------------------------------------------------------
    var BRAND_FACTS = {
        'Nike': 'Founded 1964 as Blue Ribbon Sports. The Swoosh was designed in 1971 by student Carolyn Davidson.',
        'Adidas': 'Founded 1949 by Adi Dassler in Bavaria.',
        'Zara': 'Founded 1975 in Galicia by Amancio Ortega.',
        "Levi's": 'Founded 1853. In 1873 Levi Strauss and tailor Jacob Davis patented copper-riveted work trousers, the first blue jeans.',
        'Burberry': 'Founded 1856 by Thomas Burberry, who invented weatherproof gabardine, the fabric of the classic trench coat.',
        'Lacoste': 'Founded 1933 by tennis champion René Lacoste, nicknamed “the Crocodile.”',
        'Carhartt': 'Founded 1889 in Detroit making overalls for railroad workers.',
        'The North Face': 'Founded 1966 in San Francisco, named for the coldest face of a mountain in the northern hemisphere.',
        'COS': 'Short for “Collection of Style,” launched in 2007 by the H&M group.'
    };
    function magBrandPopup(name) {
        var fact = BRAND_FACTS[name] || (name + ' sells on moravchick. Tap any of their pieces in the issue to see it in full.');
        var pop = document.getElementById('magBrandPop');
        if (!pop) { pop = document.createElement('div'); pop.id = 'magBrandPop'; pop.className = 'mag-pop'; document.body.appendChild(pop); }
        pop.innerHTML = '<div class="mag-pop-backdrop" onclick="closeMagBrand()"></div>' +
            '<div class="mag-pop-card" role="dialog" aria-modal="true"><button class="mag-pop-x" aria-label="Close" onclick="closeMagBrand()">✕</button>' +
            '<span class="mg-kick">The seller</span><h3 class="mg-serif">' + esc(name) + '</h3><p>' + esc(fact) + '</p></div>';
        pop.classList.add('open');
    }
    function closeMagBrand() { var pop = document.getElementById('magBrandPop'); if (pop) pop.classList.remove('open'); }

    window.openMagazine = openMagazine;
    window.closeMagazine = closeMagazine;
    window.mountMagazine = mountMagazine;
    window.magBrandPopup = magBrandPopup;
    window.closeMagBrand = closeMagBrand;
})();
