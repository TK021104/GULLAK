
const mongoose = require("mongoose");

const brandingSchema = new mongoose.Schema(
  {
    bankName: {
      type: String,
      required: true,
      trim: true,
      default: "GULLAK",
    },

    tagline: {
      type: String,
      trim: true,
      default: "Banking Made Simple",
    },

    logo: {
      type: String,
      default: "",
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

const Branding = mongoose.model("Branding", brandingSchema);

module.exports = Branding;
