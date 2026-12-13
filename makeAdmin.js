// Make an existing user an admin.
// Usage: npm run make-admin -- someone@email.com
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

const email = (process.argv[2] || "").toLowerCase();
if (!email) {
  console.log("Write the email: npm run make-admin -- someone@email.com");
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const user = await User.findOneAndUpdate({ email }, { role: "admin" }, { returnDocument: "after" });
  console.log(user ? `${user.email} is now admin` : "No user with this email");
  await mongoose.disconnect();
});
