const Review = require("../models/review");
const Listing = require("../models/listing");
const ExpressError = require("../utils/expressError");

module.exports.createReview = async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id) || !await Listing.exists({ _id: id })) {
        throw new ExpressError(404, "Listing not found.");
    }
    const review = await Review.create({ ...req.body.review, author: req.user._id });
    try {
        const result = await Listing.updateOne({ _id: id }, { $push: { reviews: review._id } });
        if (!result.matchedCount) throw new ExpressError(404, "Listing not found.");
    } catch (err) {
        await Review.deleteOne({ _id: review._id });
        throw err;
    }
    res.status(201).json({ message: "Review added.", reviewId: review._id });
}

module.exports.deleteReview = async (req, res) => {
    const { id, reviewId } = req.params;
    const result = await Listing.updateOne({ _id: id, reviews: reviewId }, { $pull: { reviews: reviewId } });
    if (!result.modifiedCount) throw new ExpressError(404, "Review not found on this listing.");
    await Review.deleteOne({ _id: reviewId, author: req.user._id });
    res.json({ message: "Review deleted." });
}
