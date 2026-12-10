const Activity = require("../models/Activity");

exports.listActivities = async (req, res) => {
  const n = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 500);
  res.json(await Activity.find({}, { _id: 0 }).sort({ at: -1 }).limit(n).lean());
};