const crypto = require("crypto");
const User = require("../models/User");
const Session = require("../models/Session");
const { MAX, SESSION_HOURS, sha, hash, publicUser, log } = require("../utils/helpers");

async function startSession(u) {
  const token = crypto.randomBytes(32).toString("hex");
  await Session.create({ tokenHash: sha(token), userId: u.id, expiresAt: new Date(Date.now() + SESSION_HOURS * 3600e3) });
  return token;
}

exports.login = async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || "").trim().toLowerCase(), password = String(body.password || "");
  if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
  const u = await User.findOne({ email }).lean();
  const ok = u && crypto.timingSafeEqual(Buffer.from(hash(password, u.salt).hash), Buffer.from(u.hash));
  if (!ok) return res.status(401).json({ error: "Email or password is incorrect." });
  res.json({ message: "Login successful.", user: publicUser(u), token: await startSession(u) });
};

exports.register = async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || "").trim().toLowerCase(), password = String(body.password || "");
  const name = String(body.name || "").trim();
  if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required." });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
  if (name.length > MAX.name) return res.status(400).json({ error: `Name can be up to ${MAX.name} characters.` });
  if (email.length > MAX.email) return res.status(400).json({ error: `Email can be up to ${MAX.email} characters.` });
  if (password.length > MAX.password) return res.status(400).json({ error: `Password can be up to ${MAX.password} characters.` });
  const u = { id: Date.now(), name, email, role: "Staff", createdAt: new Date().toISOString(), ...hash(password) };
  try { await User.create(u); }
  catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "That email is already registered." });
    throw e;
  }
  res.status(201).json({ message: "Account created.", user: publicUser(u), token: await startSession(u) });
};

exports.getMe = (req, res) => res.json({ user: publicUser(req.user) });

exports.updateProfile = async (req, res) => {
  const me = req.user, body = req.body || {};
  const name = String(body.name || "").trim();
  const current = String(body.currentPassword || ""), next = String(body.newPassword || "");
  if (!name || name.length > MAX.name) return res.status(400).json({ error: `Enter a name (up to ${MAX.name} characters).` });
  const changes = { name };
  if (next) {
    if (next.length < 6 || next.length > MAX.password) return res.status(400).json({ error: `New password must be 6 to ${MAX.password} characters.` });
    const ok = current && crypto.timingSafeEqual(Buffer.from(hash(current, me.salt).hash), Buffer.from(me.hash));
    if (!ok) return res.status(400).json({ error: "Current password is incorrect." });
    Object.assign(changes, hash(next));
  }
  await User.updateOne({ id: me.id }, { $set: changes });
  if (next) await Session.deleteMany({ userId: me.id, tokenHash: { $ne: sha(req.token) } });
  await log("User: " + name, next ? "Password changed" : "Profile updated", { ...me, name });
  res.json({ user: publicUser({ ...me, ...changes }) });
};

exports.logout = async (req, res) => {
  await Session.deleteOne({ tokenHash: sha(req.token) });
  res.json({ message: "Logged out." });
};