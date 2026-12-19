const Listing = require("../models/listing");
const Review = require("../models/review");

const sortOrders = {
    newest: { _id: -1 },
    "price-asc": { price: 1, _id: -1 },
    "price-desc": { price: -1, _id: -1 },
    rating: { rating: -1, reviewCount: -1, _id: -1 },
    trending: { reviewCount: -1, _id: -1 },
};

function filters({ q, category, minPrice, maxPrice }) {
    const match = {};
    if (category) match.category = category;
    if (minPrice !== undefined || maxPrice !== undefined) {
        match.price = {};
        if (minPrice !== undefined) match.price.$gte = minPrice;
        if (maxPrice !== undefined) match.price.$lte = maxPrice;
    }
    if (q) {
        // Each word can match a different field. Treat punctuation as literal text.
        const words = q.split(/[\s,]+/).filter(Boolean);
        match.$and = (words.length ? words : [q]).map(word => {
            const literal = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
            return { $or: [{ title: literal }, { location: literal }, { country: literal }] };
        });
    }
    return match;
}

module.exports = async function searchListings(options) {
    const { page, limit, sort } = options;
    const ratingStages = [
        { $lookup: {
            from: Review.collection.name, localField: "reviews", foreignField: "_id",
            pipeline: [{ $project: { rating: 1, _id: 0 } }], as: "scores",
        } },
        { $set: { rating: { $avg: "$scores.rating" } } },
        { $unset: "scores" },
    ];
    // Rating sort needs all matching averages. Other sorts only join the visible page.
    const [result] = await Listing.aggregate([
        { $match: filters(options) },
        { $project: {
            title: 1, location: 1, country: 1, category: 1, price: 1, "image.url": 1,
            reviews: 1, reviewCount: { $size: { $ifNull: ["$reviews", []] } },
        } },
        { $facet: {
            stats: [{ $group: { _id: null, total: { $sum: 1 }, averagePrice: { $avg: "$price" } } }],
            listings: [
                ...(sort === "rating" ? ratingStages : []),
                { $sort: sortOrders[sort] },
                { $skip: (page - 1) * limit },
                { $limit: limit },
                ...(sort === "rating" ? [] : ratingStages),
                { $unset: "reviews" },
            ],
        } },
    ]);
    const { total = 0, averagePrice = null } = result.stats[0] || {};
    return { listings: result.listings, total, averagePrice, page, limit, totalPages: Math.ceil(total / limit) };
};
