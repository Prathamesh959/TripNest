const Listing = require("../models/listing");
const ExpressError = require("../utils/expressError.js");
const { listingSchema, reviewSchema } = require("../validation/schemas.js");
const Review = require("../models/review.js");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Please log in to continue." });
    }
    next();
}

module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl === "/profile" || /^\/listings(?:\/|\?|$)/.test(req.session.redirectUrl)) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
}

module.exports.isOwner = async (req, res, next) => {
    let { id } = req.params;
    const listing = /^[a-f\d]{24}$/i.test(id) ? await Listing.findById(id) : null;
    if (!listing) throw new ExpressError(404, "Listing not found.");
    if (!listing.owner?.equals(req.user._id)) {
        throw new ExpressError(403, "Only the owner can change this listing.");
    }
    res.locals.listing = listing;
    next();
}

module.exports.validateListing = (req, res, next) => {
    const { error, value } = listingSchema.validate(req.body);
    if (error) {
        throw new ExpressError(400, "Complete all fields and enter a non-negative price.");
    }
    if (!req.file && !res.locals.listing) throw new ExpressError(400, "Choose a listing photo.");
    req.body = value;
    next();
}
module.exports.validateReview = (req, res, next) => {
    const { error, value } = reviewSchema.validate(req.body);
    if (error) {
        throw new ExpressError(400, "Choose a rating from 1 to 5 and enter a review.");
    }
    req.body = value;
    next();
}

module.exports.isReviewAuthor = async (req, res, next) => {
    const { id, reviewId } = req.params;
    if (![id, reviewId].every(value => /^[a-f\d]{24}$/i.test(value)) ||
        !await Listing.exists({ _id: id, reviews: reviewId })) {
        throw new ExpressError(404, "Review not found on this listing.");
    }
    const review = await Review.findById(reviewId, "author");
    if (!review) throw new ExpressError(404, "Review not found.");
    if (!review.author?.equals(req.user._id)) {
        throw new ExpressError(403, "Only the author can delete this review.");
    }
    next();
}
