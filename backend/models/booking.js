const { Schema } = require("mongoose");

// Embedded so overlap checks and reservations share one atomic listing write.
module.exports = new Schema({
  guest: { type: Schema.Types.ObjectId, ref: "User", required: true },
  checkIn: { type: String, required: true },
  checkOut: { type: String, required: true },
  guests: { type: Number, min: 1, required: true },
  nightlyPrice: { type: Number, required: true },
  total: { type: Number, required: true },
  cancelled: { type: Boolean, default: false },
}, { timestamps: true });
