const mongoose = require("mongoose");
const Review = require("./review");
const User = require("./user");
const categories = require("../../shared/listingCategories.json");
const Schema = mongoose.Schema;

const listingSchema = new Schema({
    bookings: { type: [require("./booking")], select: false, default: undefined },
    title: {
        type: String,
        required: true,
    },
    description: String,
    image: {
        url: String,
        filename: String,
    },
    price: Number,
    category: { type: String, enum: Object.keys(categories) },
    location: String,
    country: String,

    geometry: {
        type: {
            type: String,
            enum: ["Point"],
            required: true,
        },
        coordinates: {
            type: [Number],
            required: true,
        },
    },

    reviews: [{
        type: Schema.Types.ObjectId,
        ref: "Review"
    }],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User"
    }
})

listingSchema.index({ category: 1, price: 1 });
listingSchema.index({ "bookings.guest": 1 }, { sparse: true });

listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        await Promise.all([
            Review.deleteMany({ _id: { $in: listing.reviews } }),
            User.updateMany({ wishlist: listing._id }, { $pull: { wishlist: listing._id } }),
        ]);
    }
})

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
