// The AqarAI API app (used by index.js locally and by api/index.js on Vercel)
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./db");

const app = express();
app.use(cors()); // lets the React frontend call this API
app.use(express.json({ limit: "20mb" })); // photos are sent as base64 for now

// make sure the database is connected before any request
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB error:", err.message);
    res.status(500).json({ message: "Could not connect to the database" });
  }
});

// Test route
app.get("/", (req, res) => {
  res.json({ message: "AqarAI API is working" });
});

// GET /api  -> list of all the API links
app.get("/api", (req, res) => {
  res.json({
    name: "AqarAI API",
    endpoints: {
      register: "POST /api/auth/register",
      login: "POST /api/auth/login",
      me: "GET /api/auth/me",
      properties: "GET /api/properties  (filters: transaction_type, governorate, district, property_type, bedrooms, minPrice, maxPrice, minArea, maxArea)",
      oneProperty: "GET /api/properties/:listing_id",
      myProperties: "GET /api/properties/mine",
      addProperty: "POST /api/properties",
      editProperty: "PUT /api/properties/:listing_id",
      markSoldOrRented: "PATCH /api/properties/:listing_id/status",
      deleteProperty: "DELETE /api/properties/:listing_id",
      favorites: "GET | POST | DELETE /api/me/favorites/:listing_id",
      compare: "GET | POST | DELETE /api/me/compare/:listing_id",
      preferences: "GET | PUT /api/me/preferences",
      adminQueue: "GET /api/admin/properties?status=pending|flagged|published|rejected|all",
      adminReview: "PATCH /api/admin/properties/:listing_id  { decision: approve | reject }",
      adminStats: "GET /api/admin/stats",
    },
  });
});

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/properties", require("./routes/properties"));
app.use("/api/me", require("./routes/me"));
app.use("/api/admin", require("./routes/admin"));

// Any error that was not handled
app.use((err, req, res, next) => {
  console.error(err);
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
