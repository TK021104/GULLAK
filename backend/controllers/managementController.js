
const User = require("../models/User");
const Customer = require("../models/Customer");
const Branding = require("../models/Branding");
const Transaction = require("../models/Transaction");
const { hashPassword } = require("../utils/passwordUtils");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");

// ==========================================
// EMAIL CONFIGURATION
// ==========================================

const sendCredentialsEmail = async ({ name, email, password, role }) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USE,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USE,
    to: email,
    subject: "Your GULLAK Login Credentials",
    text: `
Hello ${name},

Your GULLAK ${role} account has been created successfully.

Login Email: ${email}
Password: ${password}

Login URL: ${process.env.LOGIN_URL || "http://localhost:5173/login"}

Regards,
GULLAK Team
    `,
  });
};

// ==========================================
// GENERATE ACCOUNT NUMBER
// ==========================================

const generateAccountNumber = () => {
  return "10" + Date.now().toString().slice(-10);
};

// ==========================================
// EMPLOYEE MANAGEMENT
// ==========================================

// GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
  try {
    const employees = await User.find({
      role: "employee",
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: employees.length,
      employees,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE EMPLOYEE
const createEmployee = async (req, res) => {
  let createdEmployee = null;

  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists.",
      });
    }

    const hashedPassword = await hashPassword(password);

    createdEmployee = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "employee",
      isActive: true,
    });

    // Send credentials to the employee
    try {
      await sendCredentialsEmail({
        name: createdEmployee.name,
        email: createdEmployee.email,
        password,
        role: "Employee",
      });
    } catch (emailError) {
      await User.deleteOne({ _id: createdEmployee._id });
      createdEmployee = null;

      console.error("Employee email error:", emailError);

      return res.status(502).json({
        success: false,
        message:
          "Unable to send login credentials. Please check email configuration. Employee account was not created.",
      });
    }

    res.status(201).json({
      success: true,
      message: "Employee created and login credentials emailed successfully.",
      employee: {
        id: createdEmployee._id,
        name: createdEmployee.name,
        email: createdEmployee.email,
        role: createdEmployee.role,
      },
    });
  } catch (error) {
    console.error("Create employee error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, isActive } = req.body;

    const employee = await User.findOne({
      _id: id,
      role: "employee",
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    if (email) {
      const normalizedEmail = email.toLowerCase().trim();

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email already exists.",
        });
      }

      employee.email = normalizedEmail;
    }

    if (name !== undefined) employee.name = name.trim();
    if (isActive !== undefined) employee.isActive = isActive;

    await employee.save();

    res.status(200).json({
      success: true,
      message: "Employee updated successfully.",
      employee: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        isActive: employee.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PERMANENTLY DELETE EMPLOYEE
const deleteEmployee = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const employee = await User.findOne({
        _id: req.params.id,
        role: "employee",
      }).session(session);

      if (!employee) {
        throw new Error("EMPLOYEE_NOT_FOUND");
      }

      // Preserve employee details in transaction history
      await Transaction.updateMany(
        { performedBy: employee._id },
        {
          $set: {
            performedBy: null,
            performedBySnapshot: {
              name: employee.name,
              role: employee.role,
            },
          },
        },
        { session }
      );

      // Preserve employee details in customer creation records.
      // Requires the Customer.js schema update provided below.
      await Customer.updateMany(
        { createdBy: employee._id },
        {
          $set: {
            createdBy: null,
            createdBySnapshot: {
              name: employee.name,
              role: employee.role,
            },
          },
        },
        { session }
      );

      await User.deleteOne(
        { _id: employee._id },
        { session }
      );
    });

    res.status(200).json({
      success: true,
      message: "Employee permanently deleted. History preserved.",
    });
  } catch (error) {
    console.error("Delete employee error:", error);

    res.status(
      error.message === "EMPLOYEE_NOT_FOUND" ? 404 : 500
    ).json({
      success: false,
      message:
        error.message === "EMPLOYEE_NOT_FOUND"
          ? "Employee not found."
          : "Unable to delete employee.",
    });
  } finally {
    await session.endSession();
  }
};

// ==========================================
// CUSTOMER MANAGEMENT
// ==========================================

// GET ALL CUSTOMERS
const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find()
      .populate("user", "name email isActive")
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE CUSTOMER
const createCustomer = async (req, res) => {
  let createdUser = null;
  let createdCustomer = null;

  try {
    const {
      name,
      email,
      password,
      phone,
      address,
      dateOfBirth,
      accountType,
    } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      !phone ||
      !address ||
      !dateOfBirth
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required customer details.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists.",
      });
    }

    if (Number.isNaN(Date.parse(dateOfBirth))) {
      return res.status(400).json({
        success: false,
        message: "Invalid date of birth.",
      });
    }

    const hashedPassword = await hashPassword(password);

    // Create customer login account
    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "customer",
      isActive: true,
    });

    // Create banking profile
    createdCustomer = await Customer.create({
      user: createdUser._id,
      accountNumber: generateAccountNumber(),
      phone,
      address,
      dateOfBirth,
      accountType: accountType || "Savings",
      balance: 0,
      status: "Active",
      createdBy: req.user._id,
    });

    // Send login credentials to customer
    try {
      await sendCredentialsEmail({
        name: createdUser.name,
        email: createdUser.email,
        password,
        role: "Customer",
      });
    } catch (emailError) {
      await Customer.deleteOne({ _id: createdCustomer._id });
      await User.deleteOne({ _id: createdUser._id });

      createdCustomer = null;
      createdUser = null;

      console.error("Customer email error:", emailError);

      return res.status(502).json({
        success: false,
        message:
          "Unable to send login credentials. Please check email configuration. Customer account was not created.",
      });
    }

    res.status(201).json({
      success: true,
      message: "Customer created and login credentials emailed successfully.",
      customer: {
        id: createdCustomer._id,
        name: createdUser.name,
        email: createdUser.email,
        accountNumber: createdCustomer.accountNumber,
        accountType: createdCustomer.accountType,
        balance: createdCustomer.balance,
      },
    });
  } catch (error) {
    // Clean up partially created records
    if (createdCustomer) {
      await Customer.deleteOne({ _id: createdCustomer._id });
    }

    if (createdUser) {
      await User.deleteOne({ _id: createdUser._id });
    }

    console.error("Create customer error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE CUSTOMER
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      email,
      phone,
      address,
      dateOfBirth,
      accountType,
      status,
    } = req.body;

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const user = await User.findById(customer.user);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer login account not found.",
      });
    }

    if (email) {
      const normalizedEmail = email.toLowerCase().trim();

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email already exists.",
        });
      }

      user.email = normalizedEmail;
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) customer.phone = phone;
    if (address !== undefined) customer.address = address;

    if (dateOfBirth !== undefined) {
      customer.dateOfBirth = dateOfBirth;
    }

    if (accountType !== undefined) {
      customer.accountType = accountType;
    }

    if (status !== undefined) {
      if (!["Active", "Inactive", "Blocked"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer status.",
        });
      }

      customer.status = status;
      user.isActive = status === "Active";
    }

    await user.save();
    await customer.save();

    res.status(200).json({
      success: true,
      message: "Customer updated successfully.",
      customer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PERMANENTLY DELETE CUSTOMER
const deleteCustomer = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const customer = await Customer.findById(req.params.id)
        .populate("user", "name email")
        .session(session);

      if (!customer) {
        throw new Error("CUSTOMER_NOT_FOUND");
      }

      const customerName =
        customer.user?.name || "Deleted Customer";

      // Preserve customer details in transaction history
      await Transaction.updateMany(
        { customer: customer._id },
        {
          $set: {
            customer: null,
            customerSnapshot: {
              name: customerName,
              accountNumber: customer.accountNumber,
            },
          },
        },
        { session }
      );

      const userId = customer.user?._id;

      await Customer.deleteOne(
        { _id: customer._id },
        { session }
      );

      if (userId) {
        await User.deleteOne(
          { _id: userId },
          { session }
        );
      }
    });

    res.status(200).json({
      success: true,
      message: "Customer permanently deleted. Transaction history preserved.",
    });
  } catch (error) {
    console.error("Delete customer error:", error);

    res.status(
      error.message === "CUSTOMER_NOT_FOUND" ? 404 : 500
    ).json({
      success: false,
      message:
        error.message === "CUSTOMER_NOT_FOUND"
          ? "Customer not found."
          : "Unable to delete customer.",
    });
  } finally {
    await session.endSession();
  }
};


// ==========================================
// GET LOGGED-IN CUSTOMER PROFILE
// ==========================================

const getMyProfile = async (req, res) => {
  try {
    const customer = await Customer.findOne({
      user: req.user._id,
    }).populate("user", "name email");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    res.status(200).json({
      success: true,
      customer,
    });
  } catch (error) {
    console.error("Get customer profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customer profile.",
    });
  }
};



// ==========================================
// BANK BRANDING
// ==========================================

// GET BANK BRANDING
const getBranding = async (req, res) => {
  try {
    let branding = await Branding.findOne();

    if (!branding) {
      branding = await Branding.create({});
    }

    res.status(200).json({
      success: true,
      branding,
    });
  } catch (error) {
    console.error("Get branding error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch bank branding.",
    });
  }
};

// UPDATE BANK BRANDING
const updateBranding = async (req, res) => {
  try {
    const { bankName, tagline, logo } = req.body;

    if (!bankName || !bankName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Bank name is required.",
      });
    }

    const branding = await Branding.findOneAndUpdate(
      {},
      {
        $set: {
          bankName: bankName.trim(),
          tagline: (tagline || "").trim(),
          logo: (logo || "").trim(),
          updatedBy: req.user._id,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Bank branding updated successfully.",
      branding,
    });
  } catch (error) {
    console.error("Update branding error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update bank branding.",
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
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
};
