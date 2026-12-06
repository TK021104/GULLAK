// Load environment variables
require("dotenv").config();
const transactionRoutes = require("./routes/transactionRoutes");

const express = require("express");
const cors = require("cors");
const managementRoutes = require("./routes/managementRoutes");



// Database connection
const connectDB = require("./config/db");

// Initialize Express
const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import authentication routes
const authRoutes = require("./routes/authRoutes");

// Test route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Bank Management System API is running",
  });
});

// Authentication API routes
app.use("/api/auth", authRoutes);
app.use("/api/management", managementRoutes);
app.use("/api/transactions", transactionRoutes);

// Start server after database connection
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
