
const express = require("express");
const router = express.Router();

const {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getMyProfile,
  getBranding,
  updateBranding,
} = require("../controllers/managementController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// ==========================================
// EMPLOYEE MANAGEMENT - ADMIN ONLY
// ==========================================

router.get(
  "/employees",
  protect,
  authorize("admin"),
  getEmployees
);

router.post(
  "/employees",
  protect,
  authorize("admin"),
  createEmployee
);

router.put(
  "/employees/:id",
  protect,
  authorize("admin"),
  updateEmployee
);

router.delete(
  "/employees/:id",
  protect,
  authorize("admin"),
  deleteEmployee
);

// ==========================================
// CUSTOMER MANAGEMENT - ADMIN AND EMPLOYEE
// ==========================================

router.get(
  "/customers",
  protect,
  authorize("admin", "employee"),
  getCustomers
);

router.post(
  "/customers",
  protect,
  authorize("admin", "employee"),
  createCustomer
);

router.put(
  "/customers/:id",
  protect,
  authorize("admin", "employee"),
  updateCustomer
);

router.delete(
  "/customers/:id",
  protect,
  authorize("admin", "employee"),
  deleteCustomer
);

// ==========================================
// CUSTOMER - OWN PROFILE
// ==========================================

router.get(
  "/my-profile",
  protect,
  authorize("customer"),
  getMyProfile
);

// ==========================================
// BANK BRANDING - ADMIN ONLY
// ==========================================

router.get(
  "/branding",
  protect,
  authorize("admin", "employee", "customer"),
  getBranding
);

router.put(
  "/branding",
  protect,
  authorize("admin"),
  updateBranding
);

module.exports = router;
