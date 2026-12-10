const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 100 },
    role: { type: String, enum: ["Administrator", "Staff"], default: "Staff" },
    salt: { type: String, required: true },
    hash: { type: String, required: true },
    createdAt: { type: String },
  },
  { collection: "users", versionKey: false }
);

module.exports = mongoose.model("User", userSchema);