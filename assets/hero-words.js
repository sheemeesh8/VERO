/* moravchick — what is written on the heroes of the collections and of Donations (category.html, donations.html).
   In one place, because the home page writes it too: on the photo of its pages slider while it opens into the page
   (assets/page-slider.js), so that the words are there together with the photo.
     t the title, d the description, o a small line over the title, go the links under them        */
(function () {
    'use strict';
    var W = window.veroHeroWords = {
        'women': { t: 'Women', d: 'Timeless elegance and modern style: dresses, tailoring, knits and bags from our sellers, ready to be loved again.' },
        'men': { t: 'Men', d: 'Tailoring, denim and outerwear from our sellers: good cloth and honest shapes, made to be worn for years to come.' },
        'unisex': { t: 'Unisex', d: 'Easy shapes in quiet colours, made for everyone: shirts, knits and coats to share, to layer and to keep for years.' },
        'kids': { t: 'Kids', d: 'Soft, sturdy and ready to play: little clothes with plenty of life in them, passed on from one wardrobe to the next.' },
        'autumn': { t: 'Winter', d: 'Heavy knits, wool coats and quiet tones: the warm pieces of the season, found by our sellers and ready for the cold.' },
        'sale': { o: 'Up to 50% off', t: 'Sale', d: 'Marked-down pieces across the shop: fashion, art and objects for the home, at a gentler price while they last.' },
        'new': { t: 'New arrivals', d: 'The latest pieces from our sellers: fashion, art and objects for the home, each one ready for a new story.' },
        'art-new': { t: 'New arrivals', d: 'The latest art and home pieces from our sellers: paintings, ceramics and objects, each one ready for a new room.' },
        'art-sale': { o: 'Up to 50% off', t: 'Sale', d: 'Marked-down art and home pieces: prints, sculptures and objects for every room, at a gentler price while they last.' },
        'interiors': { t: 'Interiors', d: 'Lighting, furniture and objects for the home: pieces with a past, chosen for their shape and ready for a new room.' },
        'sculpture': { t: 'Sculpture', d: 'Carved, cast and hand-built pieces: clay, stone, wood and metal that change with the light and with where you stand.' },
        'wall-art': { t: 'Wall art', d: 'Paintings, prints and framed pieces: colour and line for a quiet wall, from the studios and homes of our sellers.' },
        'magazine': { t: 'Magazine', d: 'Stories, shoots and the pieces behind them: a slow look at what our sellers make, wear and keep in their homes.', go: ['Read it'] },
        'events': { t: 'Events', d: 'Drops, pop-ups and moravchick happenings, and what to wear to them: the days when pieces and people meet.' },
        'donations-fashion': { t: 'Donations', d: 'Good clothes, given away for free: pieces with plenty of life left in them, looking for someone who will wear them.', go: ['See the pieces', 'Give a piece'] },
        'donations-art': { t: 'Donations', d: 'Good pieces for the home, given away for free: art and objects with a story, looking for a new wall or a new shelf.', go: ['See the pieces', 'Give a piece'] }
    };
    // The words of the page an address opens, or null.
    window.veroHeroWordsOf = function (url) {
        var q = new URLSearchParams(String(url).split('?')[1] || ''), w = null;
        if (/^category\.html/.test(url)) w = W[q.get('cat')];
        else if (/^donations\.html/.test(url)) w = W['donations-' + (q.get('side') === 'art' ? 'art' : 'fashion')];
        return w ? { o: w.o, t: w.t, d: w.d, go: w.go || ['See the pieces'] } : null;
    };
})();
