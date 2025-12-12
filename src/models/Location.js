const mongoose = require("mongoose");

const LocationSchema = new mongoose.Schema(
  {
    state: { type: String, trim: true, default: null, index: true },
    lga: { type: String, trim: true, default: null },
    city: { type: String, trim: true, default: null },
    address: { type: String, trim: true, default: null },
  },
  { timestamps: true }
);

// export model (guard against model recompilation in some environments)
module.exports =
  mongoose.models.Location || mongoose.model("Location", LocationSchema);
