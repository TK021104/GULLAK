
const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // Link customer profile to login account
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Bank account number
    accountNumber: {
      type: String,
      required: true,
      unique: true,
    },

    // Personal details
    phone: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    dateOfBirth: {
      type: Date,
      required: true,
    },

    // Bank account information
    accountType: {
      type: String,
      enum: ["Savings", "Current"],
      default: "Savings",
    },

    balance: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Account status
    status: {
      type: String,
      enum: ["Active", "Inactive", "Blocked"],
      default: "Active",
    },

    // Employee or admin who created this customer
   createdBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  default: null,
},

createdBySnapshot: {
  name: {
    type: String,
    default: "",
  },
  role: {
    type: String,
    default: "",
  },
},

  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model("Customer", customerSchema);

module.exports = Customer;
