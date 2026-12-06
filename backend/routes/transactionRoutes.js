
const express = require("express");
const router = express.Router();

const {
  createTransaction,
  getTransactions,
  getMyTransactions,
} = require("../controllers/transactionController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Admin and Employee: Perform transactions
router.post(
  "/",
  protect,
  authorize("admin", "employee"),
  createTransaction
);

// Admin and Employee: View all transactions
router.get(
  "/",
  protect,
  authorize("admin", "employee"),
  getTransactions
);

// Customer: View own transactions only
router.get(
  "/my",
  protect,
  authorize("customer"),
  getMyTransactions
);

module.exports = router;
