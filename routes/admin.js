const express = require("express");
const mongoose = require("mongoose");
const Property = require("../models/Property");
const User = require("../models/User");
const { requireLogin, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireLogin, requireRole("admin"));

// GET /api/admin/properties?status=pending
// status can be: pending, flagged, published, rejected, or "waiting" (pending + flagged), or "all"
router.get("/properties", async (req, res) => {
  const status = req.query.status || "waiting";
  let filter = { status };
  if (status === "all") filter = {};
  if (status === "waiting") filter = { status: { $in: ["pending", "flagged"] } };

  const items = await Property.find(filter)
    .sort({ createdAt: 1 })
    .populate("owner", "name email phone role isAgent");
  res.json(items);
});

// PATCH /api/admin/properties/:id   body: { "decision": "approve" | "reject", "reason": "..." }
router.patch("/properties/:id", async (req, res) => {
  const id = req.params.id;
  const property = mongoose.isValidObjectId(id)
    ? await Property.findById(id)
    : await Property.findOne({ listing_id: id });
  if (!property) return res.status(404).json({ message: "Property not found" });

  const decision = req.body?.decision;
  if (!["approve", "reject"].includes(decision)) {
    return res.status(400).json({ message: "decision must be approve or reject" });
  }

  property.status = decision === "approve" ? "published" : "rejected";
  property.reviewedBy = req.user._id;
  property.rejectReason = decision === "reject" ? req.body.reason || "" : undefined;
  if (property.risk_flag) {
    property.risk_flag = { ...property.risk_flag, reviewed: true };
    property.markModified("risk_flag");
  }
  await property.save();
  await property.populate("owner", "name email phone role isAgent");
  res.json(property);
});

// GET /api/admin/stats  -> numbers for the dashboard
router.get("/stats", async (req, res) => {
  const [users, pending, flagged, published, rejected] = await Promise.all([
    User.countDocuments(),
    Property.countDocuments({ status: "pending" }),
    Property.countDocuments({ status: "flagged" }),
    Property.countDocuments({ status: "published" }),
    Property.countDocuments({ status: "rejected" }),
  ]);
  res.json({ users, pending, flagged, published, rejected });
});

module.exports = router;
