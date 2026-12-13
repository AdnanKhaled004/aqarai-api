const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String },
    isAgent: { type: Boolean, default: false }, // owner account that is a real estate agent
    // same role names the frontend uses: buyer (buyer/tenant), owner (owner/agent), admin
    role: { type: String, enum: ["buyer", "owner", "admin"], default: "buyer" },
    // listing_id values, e.g. "AQ-10428"
    favorites: [{ type: String }],
    compare: [{ type: String }],
    // same shape as DEFAULT_PREFERENCES in the frontend
    preferences: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

// what the frontend receives: no password, plus id and initials
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = String(ret._id);
    ret.initials = (ret.name || "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "?";
    ret.registered = true;
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
