const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    price: { type: Number, required: true, min: 0, max: 1000000 },
    qty: { type: Number, required: true, min: 0, max: 100000 },
    archived: { type: Boolean, default: false },
  },
  { collection: "products", versionKey: false }
);

module.exports = mongoose.model("Product", productSchema);