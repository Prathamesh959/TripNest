const User = require("../models/user");
const Listing = require("../models/listing");
const Review = require("../models/review");
const { myBookings } = require("./booking");

module.exports.updateWishlist = async (req, res) => {
  const { id } = req.params;
  const saved = req.method === "PUT";
  if (!/^[a-f\d]{24}$/i.test(id) || (saved && !await Listing.exists({ _id: id }))) {
    return res.status(404).json({ message: "This listing is no longer available." });
  }
  const update = saved ? { $addToSet: { wishlist: id } } : { $pull: { wishlist: id } };
  await User.updateOne({ _id: req.user._id }, update);
  res.json({ saved });
};

function listingCards(filter) {
  return Listing.find(filter, "title location country category price image.url reviews")
    .sort({ _id: -1 }).populate("reviews", "rating").lean()
    .then(items => items.map(({ reviews, ...listing }) => ({
      ...listing,
      rating: reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null,
    })));
}

module.exports.getProfile = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const user = req.user;
  const [bookings, listings, wishlist, reviews] = await Promise.all([
    myBookings(user._id),
    listingCards({ owner: user._id }),
    listingCards({ _id: { $in: user.wishlist } }),
    Review.aggregate([
      { $match: { author: user._id } },
      { $sort: { createdAt: -1, _id: -1 } },
      { $lookup: {
        from: Listing.collection.name, localField: "_id", foreignField: "reviews",
        pipeline: [{ $project: { title: 1, "image.url": 1 } }], as: "listing",
      } },
      { $unwind: "$listing" },
      { $project: { listing: 1, comment: 1, rating: 1, createdAt: 1 } },
    ]),
  ]);
  res.json({
    username: user.username, email: user.email, reviews, listings, wishlist, bookings,
  });
};

function finish(req, res, next, message, destination, status = 200) {
    req.session.flash = { success: [message] };

    // Commit the regenerated session and flash before the browser follows the URL.
    req.session.save((err) => {
        if (err) return next(err);
        res.status(status).json({ redirectUrl: destination });
    });
}

module.exports.createSignup = async (req, res, next) => {
    const { username, email, password } = req.body;
    let user;
    try {
        user = await User.register(new User({ username, email }), password);
    } catch (err) {
        if (err.name !== "UserExistsError" && err.code !== 11000 && err.name !== "ValidationError") {
            return next(err);
        }
        const duplicate = err.name === "UserExistsError" || err.code === 11000;
        const message = duplicate ? "That username is already taken." : "Check your account details.";
        return res.status(duplicate ? 409 : 400).json({ message });
    }

    req.login(user, (err) => {
        if (err) return next(err);
        finish(req, res, next, "Welcome to TripNest!", res.locals.redirectUrl || "/listings", 201);
    });
};

module.exports.createLogin = (req, res, next) => {
    finish(req, res, next, "Welcome to TripNest!", res.locals.redirectUrl || "/listings");
};

module.exports.showLogout = (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        finish(req, res, next, "You are logged out!", "/listings");
    });
};

module.exports.getSession = (req, res) => {
  res.set("Cache-Control", "no-store");
  const page = req.query.returnTo;
  const saving = typeof page === "string" && /^\/listings\/[a-f\d]{24}$/i.test(page);
  if (!req.user && typeof page === "string" && (saving || page === "/profile" || /^\/listings\/(new|[a-f\d]{24}\/edit)\/?$/i.test(page))) {
    req.session.redirectUrl = page;
    const message = req.query.action === "book" ? "Log in to book this stay." : "Log in to save this stay.";
    req.session.flash = { error: [saving ? message : page === "/profile" ? "Log in to view your profile." : "Log in to manage your listings."] };
    return res.status(401).json({ message: "Login required." });
  }
  const { success = [], error = [] } = req.session.flash || {};
  delete req.session.flash;
  res.json({
    user: req.user ? { _id: req.user._id, username: req.user.username, wishlist: req.user.wishlist } : null,
    success,
    error,
  });
};
