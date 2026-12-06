
const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    // Customer reference. Becomes null if the customer is deleted.
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    // Customer details preserved even after deletion
    customerSnapshot: {
      name: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
    },

    type: {
      type: String,
      enum: ["Credit", "Debit"],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: [0.01, "Transaction amount must be greater than zero"],
    },

    previousBalance: {
      type: Number,
      required: true,
      min: 0,
    },

    newBalance: {
      type: Number,
      required: true,
      min: 0,
    },

    referenceNumber: {
      type: String,
      required: true,
      unique: true,
    },

    description: {
      type: String,
      trim: true,
      default: "Bank transaction",
    },

    // User reference. Becomes null if the employee/admin is deleted.
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Employee/admin details preserved after deletion
    performedBySnapshot: {
      name: { type: String, default: "" },
      role: { type: String, default: "" },
    },

    status: {
      type: String,
      enum: ["Success", "Failed"],
      default: "Success",
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model("Transaction", transactionSchema);

module.exports = Transaction;
