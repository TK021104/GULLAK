
const Customer = require("../models/Customer");
const Transaction = require("../models/Transaction");
const mongoose = require("mongoose");
const crypto = require("crypto");

// Generate a unique transaction reference
const generateReference = () => {
  return "TXN" + Date.now() + crypto.randomBytes(3).toString("hex").toUpperCase();
};

// ==========================================
// CREATE TRANSACTION
// ==========================================

const createTransaction = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      customerId,
      type,
      amount,
      description,
    } = req.body;

    const transactionAmount = Number(Number(amount).toFixed(2));

    // Validate required fields
    if (!customerId || !type || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: "Customer, transaction type and amount are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (!["Credit", "Debit"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Transaction type must be Credit or Debit.",
      });
    }

    if (
      !Number.isFinite(transactionAmount) ||
      transactionAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid transaction amount.",
      });
    }

    // Start atomic database transaction.
    // Requires MongoDB replica set support (Atlas supports this).
    let createdTransaction;

    await session.withTransaction(async () => {
     const customer = await Customer.findOne({
  _id: customerId,
  status: "Active",
})
  .populate("user", "name")
  .session(session);

      if (!customer) {
        throw new Error("ACTIVE_CUSTOMER_NOT_FOUND");
      }

      const previousBalance = Number(customer.balance);

      if (
        type === "Debit" &&
        previousBalance < transactionAmount
      ) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const newBalance =
        type === "Credit"
          ? previousBalance + transactionAmount
          : previousBalance - transactionAmount;

      // Round balance to two decimal places
      const roundedBalance = Number(newBalance.toFixed(2));

      customer.balance = roundedBalance;

      await customer.save({ session });

  const [transaction] = await Transaction.create(
  [
    {
      customer: customer._id,

      customerSnapshot: {
        name: customer.user?.name || "Unknown Customer",
        accountNumber: customer.accountNumber,
      },

      type,
      amount: transactionAmount,
      previousBalance,
      newBalance: roundedBalance,
      referenceNumber: generateReference(),

      description:
        description?.trim() || "Bank transaction",

      performedBy: req.user._id,

      performedBySnapshot: {
        name: req.user.name || "Unknown User",
        role: req.user.role || "",
      },

      status: "Success",
    },
  ],
  { session }
);

      createdTransaction = transaction;
    });

    res.status(201).json({
      success: true,
      message: "Transaction completed successfully.",
      transaction: createdTransaction,
    });

  } catch (error) {
    if (error.message === "ACTIVE_CUSTOMER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Active customer account not found.",
      });
    }

    if (error.message === "INSUFFICIENT_BALANCE") {
      return res.status(400).json({
        success: false,
        message: "Insufficient account balance.",
      });
    }

    console.error("Transaction Error:", error);

    res.status(500).json({
      success: false,
      message: "Transaction failed. Please try again.",
    });

  } finally {
    await session.endSession();
  }
};

// ==========================================
// GET ALL TRANSACTIONS
// ==========================================

const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate({
        path: "customer",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate("performedBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// GET CUSTOMER TRANSACTION HISTORY
// ==========================================

const getMyTransactions = async (req, res) => {
  try {
    const Customer = require("../models/Customer");

    const customer = await Customer.findOne({
      user: req.user._id,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    const transactions = await Transaction.find({
      customer: customer._id,
    })
      .populate("performedBy", "name role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getMyTransactions,
};
