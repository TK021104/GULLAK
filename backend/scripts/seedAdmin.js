
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const { hashPassword } = require("../utils/passwordUtils");

const resetAdmin = async () => {
  try {
    await connectDB();

    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("Admin credentials missing in .env");
    }

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters");
    }

    // Generate a fresh bcrypt hash
    const hashedPassword = await hashPassword(password);

    // Find existing admin
    let admin = await User.findOne({ role: "admin" });

    if (admin) {
      admin.name = name;
      admin.email = email;
      admin.password = hashedPassword;
      admin.isActive = true;

      await admin.save();

      console.log("Existing Admin password updated!");
    } else {
      admin = await User.create({
        name,
        email,
        password: hashedPassword,
        role: "admin",
        isActive: true,
      });

      console.log("New Admin created!");
    }

    console.log("Admin Email:", admin.email);
    console.log("Admin setup successful!");

  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdmin();
