const express = require("express");
const mongoose = require("mongoose");
const Property = require("../models/Property");
const { requireLogin, requireRole } = require("../middleware/auth");

const router = express.Router();
const OWNER_FIELDS = "name phone role isAgent";

// fields the owner is allowed to send
const EDITABLE = [
  "title", "description", "transaction_type", "property_type", "governorate", "district",
  "street", "area_sqm", "bedrooms", "bathrooms", "floor", "price", "finishing_status",
  "payment", "furnishing", "rental_term", "amenities", "photoUrls", "photos", "phone",
  "price_estimate", "price_gap", "risk_flag", "owner_response",
];

function pick(body) {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
}

// find a listing by its listing_id ("AQ-10428") or by its MongoDB _id
function findListing(id) {
  if (mongoose.isValidObjectId(id)) return Property.findById(id);
  return Property.findOne({ listing_id: id });
}

// GET /api/properties  -> published listings, with search filters
// example: /api/properties?transaction_type=sale&district=New Cairo&maxPrice=5000000&bedrooms=3
router.get("/", async (req, res) => {
  const q = req.query;
  const filter = { status: "published" };

  if (q.transaction_type) filter.transaction_type = q.transaction_type;
  if (q.property_type) filter.property_type = q.property_type;
  if (q.governorate) filter.governorate = q.governorate;
  if (q.district) filter.district = { $in: String(q.district).split(",") };
  if (q.bedrooms) filter.bedrooms = Number(q.bedrooms);

  if (q.minPrice || q.maxPrice) {
    filter.price = {};
    if (q.minPrice) filter.price.$gte = Number(q.minPrice);
    if (q.maxPrice) filter.price.$lte = Number(q.maxPrice);
  }
  if (q.minArea || q.maxArea) {
    filter.area_sqm = {};
    if (q.minArea) filter.area_sqm.$gte = Number(q.minArea);
    if (q.maxArea) filter.area_sqm.$lte = Number(q.maxArea);
  }

  const items = await Property.find(filter)
    .sort({ createdAt: -1 })
    .limit(Number(q.limit) || 200)
    .populate("owner", OWNER_FIELDS);
  res.json(items);
});

// GET /api/properties/mine  -> my own listings (any status)
router.get("/mine", requireLogin, async (req, res) => {
  const items = await Property.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate("owner", OWNER_FIELDS);
  res.json(items);
});

// GET /api/properties/:id  -> one listing (counts a view)
router.get("/:id", async (req, res) => {
  const property = await findListing(req.params.id).populate("owner", OWNER_FIELDS);
  if (!property) return res.status(404).json({ message: "Property not found" });
  property.views += 1;
  await property.save();
  res.json(property);
});

// POST /api/properties  -> add a listing (owner)
router.post("/", requireLogin, requireRole("owner"), async (req, res) => {
  const property = await Property.create({
    ...pick(req.body),
    owner: req.user._id,
    // always waits for the admin; flagged ones go to the "flagged" queue
    status: req.body.status === "flagged" ? "flagged" : "pending",
  });
  await property.populate("owner", OWNER_FIELDS);
  res.status(201).json(property);
});

// PUT /api/properties/:id  -> edit my listing (goes back to admin review)
router.put("/:id", requireLogin, async (req, res) => {
  const property = await findListing(req.params.id);
  if (!property) return res.status(404).json({ message: "Property not found" });
  if (!property.owner.equals(req.user._id)) {
    return res.status(403).json({ message: "This is not your listing" });
  }

  Object.assign(property, pick(req.body));
  property.status = "pending";
  property.rejectReason = undefined;
  await property.save();
  res.json(property);
});

// PATCH /api/properties/:id/status   body: { "status": "sold" | "rented" }
router.patch("/:id/status", requireLogin, async (req, res) => {
  const property = await findListing(req.params.id);
  if (!property) return res.status(404).json({ message: "Property not found" });
  if (!property.owner.equals(req.user._id)) {
    return res.status(403).json({ message: "This is not your listing" });
  }
  if (!["sold", "rented"].includes(req.body?.status)) {
    return res.status(400).json({ message: "Status must be sold or rented" });
  }

  property.status = req.body.status;
  await property.save();
  res.json(property);
});

// DELETE /api/properties/:id  -> delete my listing (admin can delete any)
router.delete("/:id", requireLogin, async (req, res) => {
  const property = await findListing(req.params.id);
  if (!property) return res.status(404).json({ message: "Property not found" });
  if (!property.owner.equals(req.user._id) && req.user.role !== "admin") {
    return res.status(403).json({ message: "This is not your listing" });
  }

  await property.deleteOne();
  res.json({ message: "Property deleted" });
});

module.exports = router;
