const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    product: { type: String, required: true },
    activity: { type: String, required: true },
    by: { type: String, required: true },
    byEmail: { type: String },
    at: { type: String, required: true },
  },
  { collection: "activities", versionKey: false }
);

module.exports = mongoose.model("Activity", activitySchema);