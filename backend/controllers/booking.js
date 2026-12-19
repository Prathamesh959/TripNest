const { Types } = require("mongoose");
const Joi = require("joi");
const Listing = require("../models/listing");
const User = require("../models/user");
const ExpressError = require("../utils/expressError");

const today = () => new Date().toISOString().slice(0, 10);
const validId = id => /^[a-f\d]{24}$/i.test(id);
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value)
    ? value : helpers.error("any.invalid");
}).required();
const stay = Joi.object({
  checkIn: date, checkOut: date, guests: Joi.number().integer().positive().required(),
}).required();
const reservation = stay.keys({ total: Joi.number().min(0).required() });

async function quote(id, input, confirm) {
  const { error, value } = (confirm ? reservation : stay).validate(input);
  if (error || value.checkIn < today() || value.checkOut <= value.checkIn) {
    throw new ExpressError(400, "Choose valid stay dates and a positive whole number of guests.");
  }
  const { checkIn, checkOut, guests } = value;
  const listing = validId(id) && await Listing.findById(id, "owner price").lean();
  if (!listing) throw new ExpressError(404, "Listing not found.");
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000;
  const nightlyPrice = listing.price;
  const paise = Math.round(nightlyPrice * 100) * nights;
  if (!listing.owner || !Number.isFinite(nightlyPrice) || nightlyPrice < 0 || !Number.isSafeInteger(paise)) {
    throw new ExpressError(400, "This stay cannot be booked at the current rate.");
  }
  const total = paise / 100;
  if (confirm && value.total !== total) throw new ExpressError(409, "The price changed. Check availability again.");
  // Checkout is exclusive, so the next guest can arrive that same day.
  const filter = {
    _id: listing._id, price: nightlyPrice, owner: listing.owner,
    bookings: { $not: { $elemMatch: {
      cancelled: false, checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn },
    } } },
  };
  return { filter, nights, details: { checkIn, checkOut, guests, nightlyPrice, total } };
}

module.exports.availability = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const { filter, nights, details } = await quote(req.params.id, req.query, false);
  const available = Boolean(await Listing.exists(filter));
  res.json({ available, nights, ...details });
};

module.exports.reserve = async (req, res) => {
  const { filter, details } = await quote(req.params.id, req.body, true);
  if (filter.owner.equals(req.user._id)) throw new ExpressError(403, "You cannot book your own listing.");
  const booking = { ...details, _id: new Types.ObjectId(), guest: req.user._id, cancelled: false };
  const result = await Listing.updateOne(filter, { $push: { bookings: booking } }, { runValidators: true });
  if (!result.modifiedCount) throw new ExpressError(409, "This stay is no longer available at that price. Check again.");
  res.status(201).json({ bookingId: booking._id, total: booking.total });
};

module.exports.cancel = async (req, res) => {
  const { id, bookingId } = req.params;
  if (!validId(id) || !validId(bookingId)) throw new ExpressError(404, "Booking not found.");
  const result = await Listing.updateOne({
    _id: id, bookings: { $elemMatch: {
      _id: bookingId, guest: req.user._id, cancelled: false, checkIn: { $gt: today() },
    } },
  }, { $set: { "bookings.$.cancelled": true } });
  if (!result.modifiedCount) throw new ExpressError(404, "No upcoming booking found to cancel.");
  res.json({ cancelled: true });
};

module.exports.myBookings = user => Listing.aggregate([
  { $match: { $or: [{ "bookings.guest": user }, { owner: user, "bookings.0": { $exists: true } }] } },
  { $unwind: "$bookings" },
  { $match: { $or: [{ "bookings.guest": user }, { owner: user }] } },
  { $sort: { "bookings.createdAt": -1 } },
  { $lookup: {
    from: User.collection.name, localField: "bookings.guest", foreignField: "_id",
    pipeline: [{ $project: { _id: 0, username: 1 } }], as: "account",
  } },
  { $project: {
    hosting: { $eq: ["$owner", user] }, guestName: { $first: "$account.username" },
    _id: "$bookings._id", checkIn: "$bookings.checkIn", checkOut: "$bookings.checkOut",
    total: "$bookings.total", guests: "$bookings.guests", cancelled: "$bookings.cancelled",
    listing: { _id: "$_id", title: "$title", image: { url: "$image.url" } },
  } },
]);
