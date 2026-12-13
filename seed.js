// Fills the database with the demo listings and demo accounts used by the frontend.
// Run: npm run seed
// Demo accounts (password for all: demo1234):
//   buyer@demo.com  (buyer)     mostafa@demo.com (owner/agent)     admin@demo.com (admin)
// It does NOT delete your own users or listings.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Property = require("./models/Property");
const { owners, listings } = require("./seed/listings.json");

const PASSWORD = "demo1234";

// mock owner id -> demo account email
const OWNER_EMAILS = {
  "owner-mostafa": "mostafa@demo.com",
  "owner-nour": "nour@demo.com",
  "owner-saeed": "saeed@demo.com",
  "owner-hana": "hana@demo.com",
};

async function upsertUser({ email, name, role, phone, isAgent }) {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  return User.findOneAndUpdate(
    { email },
    { $set: { name, role, phone, isAgent: !!isAgent, passwordHash } },
    { upsert: true, returnDocument: "after" }
  );
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  await upsertUser({ email: "buyer@demo.com", name: "Omar Khaled", role: "buyer", phone: "01000000009" });
  await upsertUser({ email: "admin@demo.com", name: "Ahmed", role: "admin", phone: "01000000010" });

  const ownerIds = {};
  for (const [key, info] of Object.entries(owners)) {
    const user = await upsertUser({
      email: OWNER_EMAILS[key],
      name: info.name,
      role: "owner",
      phone: info.phone.replace(/\s/g, ""),
      isAgent: info.role === "Agent",
    });
    ownerIds[key] = user._id;
  }

  // replace only the demo listings
  await Property.deleteMany({ listing_id: { $in: listings.map((l) => l.listing_id) } });

  const docs = listings.map((l) => {
    const { owner_id, listed_days_ago, ...rest } = l;
    const created = new Date(Date.now() - (listed_days_ago || 0) * 86400000);
    return { ...rest, owner: ownerIds[owner_id], createdAt: created, updatedAt: created };
  });
  await Property.insertMany(docs);

  console.log(`Done: ${docs.length} demo listings and ${Object.keys(owners).length + 2} demo accounts.`);
  console.log(`Demo password for all demo accounts: ${PASSWORD}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
