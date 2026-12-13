// Connects to MongoDB once and reuses the connection
// (needed on Vercel, where the server starts again for many requests).
const mongoose = require("mongoose");

let connecting = null;

function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGO_URI).catch((err) => {
      connecting = null; // try again on the next request
      throw err;
    });
  }
  return connecting;
}

module.exports = connectDB;
