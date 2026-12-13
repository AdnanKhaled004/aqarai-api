const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireLogin, JWT_SECRET } = require("../middleware/auth");

const router = express.Router();

function makeToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
}

// POST /api/auth/register
// body: { name, email, password, phone, accountType: "buyer" | "owner" }
router.post("/register", async (req, res) => {
  const { name, email, password, phone, accountType } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(400).json({ message: "An account with this email already exists" });

  // nobody can register as admin from the website
  const role = accountType === "owner" ? "owner" : "buyer";

  const user = await User.create({
    name,
    email,
    phone,
    role,
    passwordHash: await bcrypt.hash(password, 10),
  });

  res.status(201).json({ token: makeToken(user), user });
});

// POST /api/auth/login   body: { email, password }
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(400).json({ message: "No account with this email. Create one first." });
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(400).json({ message: "Wrong password" });
  }

  res.json({ token: makeToken(user), user });
});

// GET /api/auth/me  (who am I?)
router.get("/me", requireLogin, (req, res) => {
  res.json(req.user);
});

module.exports = router;
