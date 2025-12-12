const mongoose = require("mongoose");
const { LeaderTitle } = require("./enums");

const LeaderSchema = new mongoose.Schema(
  {
    headName: { type: String, trim: true, required: true },
    headTitle: {
      type: String,
      enum: Object.values(LeaderTitle),
      required: true,
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Leader || mongoose.model("Leader", LeaderSchema);
