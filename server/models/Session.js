const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Number, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { collection: "sessions", versionKey: false }
);

module.exports = mongoose.model("Session", sessionSchema);