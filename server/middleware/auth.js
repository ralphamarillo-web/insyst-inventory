const Session = require("../models/Session");
const User = require("../models/User");
const { sha, isAdmin } = require("../utils/helpers");

async function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return res.status(401).json({ error: "Please log in again." });
  const token = h.slice(7);
  const s = await Session.findOne({ tokenHash: sha(token), expiresAt: { $gt: new Date() } }).lean();
  if (!s) return res.status(401).json({ error: "Please log in again." });
  const user = await User.findOne({ id: s.userId }).select("-_id").lean();
  if (!user) return res.status(401).json({ error: "Please log in again." });
  req.user = user;
  req.token = token;
  next();
}

function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) return res.status(403).json({ error: "Only administrators can manage users." });
  next();
}

module.exports = { requireAuth, requireAdmin };