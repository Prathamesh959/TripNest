const { cloudinary, uploadImage } = require("../config/cloudinary");
const ExpressError = require("../utils/expressError");
const Listing = require("../models/listing");
const { geocodeLocation } = require("../utils/geocode");
const { searchSchema } = require("../validation/schemas");
const searchListings = require("../services/searchListings");


function finish(req, res, message, redirectUrl, status = 200) {
    req.session.flash = { success: [message] };
    return res.status(status).json({ redirectUrl });
}

module.exports.saveListing = async (req, res) => {
    const fields = req.body.listing;
    const existing = res.locals.listing;
    const listing = existing || new Listing({ owner: req.user._id });
    if (!existing || listing.location !== fields.location || listing.country !== fields.country ||
        listing.geometry?.coordinates?.length !== 2) {
        let point;
        try {
            point = await geocodeLocation(fields.location);
        } catch {
            throw new ExpressError(502, "Location lookup failed. Please try again.");
        }
        if (!point || !Number.isFinite(point.lng) || !Number.isFinite(point.lat) ||
            Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) {
            throw new ExpressError(400, "Location not found. Please enter a valid place.");
        }
        listing.geometry = { type: "Point", coordinates: [point.lng, point.lat] };
    }

    if (fields.category === "") fields.category = undefined;
    listing.set(fields);
    await listing.validate();
    const photo = req.file ? await uploadImage(req.file.buffer) : null;
    if (photo) listing.image = photo;
    try {
        await listing.save();
    } catch (err) {
        if (photo) {
            await cloudinary.uploader.destroy(photo.filename).catch(() => {
                console.error("Failed to clean up the uncommitted listing photo.");
            });
        }
        throw err;
    }
    if (existing) return finish(req, res, "Listing Edited!", `/listings/${listing.id}`);
    return finish(req, res, "New listing created!", "/listings", 201);
};

function findPublicListing(id) {
    if (!/^[a-f\d]{24}$/i.test(id)) return null;
    return Listing.findById(id, "title description image.url price location country category geometry.coordinates reviews owner")
        .populate({
            path: "reviews",
            select: "author rating comment createdAt",
            populate: {
                path: "author",
                select: "username"
            }
        }).populate("owner", "username").lean();
}

module.exports.getListing = async (req, res) => {
    const listing = await findPublicListing(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing does not exist!" });
    res.json({ listing });
};

module.exports.deleteListing = async (req, res) => {
    const deleted = await Listing.findOneAndDelete({
        _id: req.params.id, owner: req.user._id,
        bookings: { $not: { $elemMatch: {
            cancelled: false, checkOut: { $gt: new Date().toISOString().slice(0, 10) },
        } } },
    });
    if (!deleted) throw new ExpressError(409, "You cannot delete a listing with upcoming or ongoing bookings.");
    finish(req, res, "Listing Deleted!", "/listings");
};

module.exports.getListings = async (req, res) => {
    const { error, value } = searchSchema.validate(req.query);
    if (error) throw new ExpressError(400, "Check the search terms, filters and page number.");
    if (value.minPrice > value.maxPrice) {
        throw new ExpressError(400, "Minimum price cannot exceed maximum price.");
    }
    res.json(await searchListings(value));
};
