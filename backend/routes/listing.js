const router = require("express").Router();
const multer = require("multer");
const { isLoggedIn, isOwner, validateListing } = require("../middleware");
const { getListings, getListing, saveListing, deleteListing } = require("../controllers/listing");
const ExpressError = require("../utils/expressError");
const booking = require("../controllers/booking");

const parsePhoto = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8 },
    fileFilter(req, file, done) {
        if (!["image/jpeg", "image/png"].includes(file.mimetype)) {
            return done(new ExpressError(400, "Choose a JPG or PNG photo."));
        }
        done(null, true);
    },
}).single("listing[image]");

function parseListing(req, res, next) {
    parsePhoto(req, res, (err) => {
        if (!err) return next();
        if (err instanceof ExpressError) return next(err);
        if (err.code === "LIMIT_FILE_SIZE") return next(new ExpressError(413, "Choose a photo up to 5 MB."));
        next(new ExpressError(400, "Submit one photo and the listing fields."));
    });
}

router.get("/", getListings);
router.get("/:id", getListing);
router.get("/:id/availability", booking.availability);
router.post("/:id/bookings", isLoggedIn, require("express").json({ limit: "4kb" }), booking.reserve);
router.delete("/:id/bookings/:bookingId", isLoggedIn, booking.cancel);
router.use("/:id/reviews", require("express").json(), require("./review"));
router.post("/", isLoggedIn, parseListing, validateListing, saveListing);
router.put("/:id", isLoggedIn, isOwner, parseListing, validateListing, saveListing);
router.delete("/:id", isLoggedIn, isOwner, deleteListing);

module.exports = router;
