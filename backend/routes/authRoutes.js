
const express = require("express");

const router = express.Router();

const {
  login,
  getMe,
} = require("../controllers/authController");

const {
  protect,
} = require("../middleware/authMiddleware");

// Public login route
router.post("/login", login);

// Protected profile route
router.get("/me", protect, getMe);

module.exports = router;
