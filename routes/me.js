// Things that belong to the logged-in user: favorites, compare list, preferences
// Properties are referred to by their listing_id, e.g. "AQ-10428"
const express = require("express");
const Property = require("../models/Property");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();
router.use(requireLogin);

const MAX_COMPARE = 4;

async function listingsOf(ids) {
  const items = await Property.find({ listing_id: { $in: ids } });
  // keep the same order the user added them
  return ids.map((id) => items.find((p) => p.listing_id === id)).filter(Boolean);
}

// ---------- Favorites ----------
router.get("/favorites", async (req, res) => {
  res.json(await listingsOf(req.user.favorites));
});

router.post("/favorites/:listingId", async (req, res) => {
  const id = req.params.listingId;
  if (!(await Property.exists({ listing_id: id }))) {
    return res.status(404).json({ message: "Property not found" });
  }
  if (!req.user.favorites.includes(id)) {
    req.user.favorites.push(id);
    await req.user.save();
  }
  res.json(req.user.favorites);
});

router.delete("/favorites/:listingId", async (req, res) => {
  req.user.favorites = req.user.favorites.filter((x) => x !== req.params.listingId);
  await req.user.save();
  res.json(req.user.favorites);
});

// ---------- Compare ----------
router.get("/compare", async (req, res) => {
  res.json(await listingsOf(req.user.compare));
});

router.post("/compare/:listingId", async (req, res) => {
  const id = req.params.listingId;
  if (!(await Property.exists({ listing_id: id }))) {
    return res.status(404).json({ message: "Property not found" });
  }
  if (!req.user.compare.includes(id)) {
    if (req.user.compare.length >= MAX_COMPARE) {
      return res.status(400).json({ message: "You can compare up to 4 properties" });
    }
    req.user.compare.push(id);
    await req.user.save();
  }
  res.json(req.user.compare);
});

router.delete("/compare/:listingId", async (req, res) => {
  req.user.compare = req.user.compare.filter((x) => x !== req.params.listingId);
  await req.user.save();
  res.json(req.user.compare);
});

// ---------- Preferences (used by recommendations) ----------
router.get("/preferences", (req, res) => {
  res.json(req.user.preferences);
});

router.put("/preferences", async (req, res) => {
  req.user.preferences = req.body;
  req.user.markModified("preferences");
  await req.user.save();
  res.json(req.user.preferences);
});

module.exports = router;
