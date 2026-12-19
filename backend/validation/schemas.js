const Joi = require('joi');
const category = Joi.string().valid(...Object.keys(require("../../shared/listingCategories.json")));

module.exports.searchSchema = Joi.object({
    q: Joi.string().trim().max(100).empty(""),
    category,
    minPrice: Joi.number().min(0),
    maxPrice: Joi.number().min(0),
    sort: Joi.string().valid("newest", "price-asc", "price-desc", "rating", "trending").default("newest"),
    page: Joi.number().integer().min(1).max(1000000).default(1),
    limit: Joi.number().integer().min(1).max(48).default(9),
});

module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().trim().required(),
        category: category.allow(""),
        description: Joi.string().trim().required(),
        location: Joi.string().trim().required(),
        country: Joi.string().trim().required(),
        price: Joi.number().required().min(0),
        image: Joi.string().valid("").allow(null).strip()
    }).required()
}).required()

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().integer().required().min(1).max(5),
        comment: Joi.string().trim().required()
    }).required()
}).required()

const credentials = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});
const registration = credentials.keys({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
});
module.exports.credentials = credentials;
module.exports.registration = registration;
