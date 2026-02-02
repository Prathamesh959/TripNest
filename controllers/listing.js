const Listing = require("../models/listing");
const { geocodeLocation } = require("../utils/geocode");


module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("./listings/index.ejs", { allListings });
};

module.exports.renderNewForm = (req, res) => {
    res.render("./listings/new.ejs");
}

module.exports.createListing = async (req, res, next) => {
    const newlisting = new Listing(req.body.listing);

    const geoData = await geocodeLocation(req.body.listing.location);

    if (!geoData) {
        req.flash("error", "Location not found. Please enter a valid place.");
        return res.redirect("/listings/new");
    }

    newlisting.geometry = {
        type: "Point",
        coordinates: [geoData.lng, geoData.lat],
    };

    newlisting.owner = req.user._id;

    if (req.file) {
        newlisting.image = {
            url: req.file.path,
            filename: req.file.filename,
        };
    }
    await newlisting.save();
    req.flash("success", "New listing created!");
    res.redirect("/listings");
}

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: {
                path: "author"
            }
        }).populate("owner");

    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }
    res.render("./listings/show.ejs", { listing });
}

module.exports.editListing = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);

    let originalImageUrl = listing.image.url;
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250");
    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }
    res.render("./listings/edit.ejs", { listing, originalImageUrl });
}

module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findByIdAndUpdate(id, req.body.listing);

    const geoData = await geocodeLocation(req.body.listing.location);

    if (!geoData) {
        req.flash("error", "Location not found. Please enter a valid place.");
        return res.redirect("/listings/:id/edit");
    }

    listing.geometry = {
        type: "Point",
        coordinates: [geoData.lng, geoData.lat],
    };
    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename };
        await listing.save();
    }
    await listing.save();
    req.flash("success", "Listing Edited!");
    res.redirect(`/listings/${id}`);
}

module.exports.deleteListing = async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
}