const mongoose = require("mongoose");
const { InstitutionOwner, InstitutionType } = require("./enums");

const InstitutionSchema = new mongoose.Schema(
  {
    owner: {
      type: String,
      enum: Object.values(InstitutionOwner),
      required: true,
      index: true,
    },
    institutionName: { type: String, unique: true, required: true, trim: true },
    institutionType: {
      type: String,
      enum: Object.values(InstitutionType),
      required: true,
      index: true,
    },
    leaderShipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Leader",
      required: true,
      index: true,
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Location",
      required: true,
      index: true,
    },
    website: { type: String, default: null, trim: true },
    programs: { type: [String], default: [] },
    accredition_note: { type: String, default: null },
    additional_details: { type: String, default: null },
    year_of_est: { type: String, default: null },
    contact_phone: { type: String, default: null },
    contact_email: { type: String, default: null },
  },
  { timestamps: true }
);

// text index for quick search by name/note
InstitutionSchema.index({ institutionName: "text", accredition_note: "text" });

module.exports =
  mongoose.models.Institution ||
  mongoose.model("Institution", InstitutionSchema);
