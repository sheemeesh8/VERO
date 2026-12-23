/* What each plan gives a store. One list, read by the Plans tab (seller-plans.html)
   and by "My plan" in the seller's Settings. Each item: [name, what it shows]; the
   names are the rows of Statistics and Growth. A plan also holds all those before it. */
(function () {
    'use strict';
    var LIST = [
        { id: 'free', name: 'Free', month: 0, year: 0, data: [
            ['Sales', 'Revenue by day, week, month or year'],
            ['Sales history', 'Every sale, day by day'],
            ['Products and orders', 'What waits to be sent, in chat or in negotiation'],
            ['Follower growth', 'Your followers over time']
        ], tools: [] },
        { id: 'premium', name: 'Premium', month: 39, year: 390, data: [
            ['Revenue goal', 'A target and how far you are from it'],
            ['Needs attention', 'The pieces waiting longest for a buyer'],
            ['Items sold', 'How many pieces you sold each month'],
            ['Cumulative revenue', 'Your total building up through the year'],
            ['Average sale', 'What a buyer pays per piece, with the top and lowest sale'],
            ['Your stock', 'Sold against still available'],
            ['Follower and views goals', 'Targets for your audience'],
            ['New followers', 'Gained or lost each month'],
            ['Profile and product views', 'How many people look, month by month'],
            ['Most-viewed products', 'The pieces that draw the eye'],
            ['Where views land', 'Your store page against your pieces'],
            ['Views by medium', 'Which kinds of art get seen'],
            ['Engagement metrics', 'Reach, views per piece and follower rate'],
            ['Conversion rate', 'The share of views that became a sale']
        ], tools: [] },
        { id: 'luxury', name: 'Luxury', month: 89, year: 890, data: [], tools: [
            ['The full set of DME tools', 'Everything open, on top of all the data'],
            ['5 product promotions a month', 'Included at no extra cost'],
            ['Your area in black', 'Every page but Products and Offers, while you are on Luxury']
        ] }
    ];
    window.veroSellerPlans = { list: LIST, get: function (id) { return LIST.filter(function (p) { return p.id === id; })[0] || LIST[0]; } };
})();
