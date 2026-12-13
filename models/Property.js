const mongoose = require("mongoose");

// Field names match the frontend (mockData.js) and the data mapping (section 26)
const propertySchema = new mongoose.Schema(
  {
    listing_id: { type: String, unique: true }, // e.g. AQ-48213
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    transaction_type: { type: String, enum: ["sale", "rent"], required: true },
    property_type: { type: String, required: true }, // Apartment, Duplex, Villa, Studio
    governorate: { type: String, required: true }, // Cairo, Giza, Alexandria
    district: { type: String, required: true }, // Nasr City, New Cairo ...
    street: { type: String },
    area_sqm: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, default: 0 },
    floor: { type: Number, default: 0 },
    price: { type: Number, required: true }, // sale price, or monthly rent
    finishing_status: { type: String }, // sale only
    payment: { type: String }, // sale only
    furnishing: { type: String }, // rent only
    rental_term: { type: String }, // rent only
    amenities: [{ type: String }],
    photoUrls: [{ type: String }],
    photos: { type: Number, default: 0 },
    phone: { type: String },
    views: { type: Number, default: 0 },

    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // listing lifecycle (state diagram)
    status: {
      type: String,
      enum: ["pending", "flagged", "published", "rejected", "sold", "rented"],
      default: "pending",
    },

    // AI results (for now they come from the frontend; later the server computes them)
    price_estimate: { type: mongoose.Schema.Types.Mixed, default: null },
    price_gap: { type: Number, default: null },
    risk_flag: { type: mongoose.Schema.Types.Mixed, default: null },
    owner_response: { type: String, default: null },

    // admin review
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rejectReason: { type: String },
  },
  { timestamps: true }
);

// give every new listing an id like the frontend's: AQ-xxxxx
propertySchema.pre("save", function () {
  if (!this.listing_id) {
    this.listing_id = `AQ-${Math.floor(20000 + Math.random() * 79999)}`;
  }
});

propertySchema.set("toJSON", {
  transform: (doc, ret) => {
    const o = ret.owner;
    ret.owner_id = o && o._id ? String(o._id) : String(o);
    // owner details for the listing page (only when the owner was loaded)
    if (o && o.name) {
      ret.owner_info = {
        name: o.name,
        role: o.isAgent ? "Agent" : "Owner",
        initials: o.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join(""),
        phone: ret.phone || o.phone || "",
      };
    }
    ret.listed_days_ago = Math.floor((Date.now() - new Date(ret.createdAt)) / 86400000);
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Property", propertySchema);
