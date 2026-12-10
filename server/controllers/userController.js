const User = require("../models/User");
const Session = require("../models/Session");
const { MAX, hash, publicUser, log, checkAccount } = require("../utils/helpers");

const ROLES = ["Administrator", "Staff"];

async function getTarget(req, res) {
  const id = Number(req.params.id);
  const target = Number.isFinite(id) ? await User.findOne({ id }).select("-_id").lean() : null;
  if (!target) { res.status(404).json({ error: "User not found." }); return null; }
  return target;
}

function emailTaken(res, e) {
  if (e.code !== 11000) throw e;
  res.status(409).json({ error: "That email is already registered." });
}

exports.listUsers = async (req, res) => {
  const list = await User.find({}, { _id: 0, id: 1, name: 1, email: 1, role: 1, createdAt: 1 }).sort({ id: 1 }).lean();
  res.json(list);
};

exports.addUser = async (req, res) => {
  const body = req.body || {};
  const c = checkAccount(body);
  if (c.error) return res.status(400).json({ error: c.error });
  const password = String(body.password || ""), role = body.role;
  if (password.length < 6 || password.length > MAX.password) return res.status(400).json({ error: `Password must be 6 to ${MAX.password} characters.` });
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Role must be Administrator or Staff." });
  const user = { id: Date.now(), ...c.value, role, createdAt: new Date().toISOString(), ...hash(password) };
  try { await User.create(user); } catch (e) { return emailTaken(res, e); }
  await log("User: " + user.name, "Account created", req.user);
  res.status(201).json(publicUser(user));
};

exports.updateRole = async (req, res) => {
  const target = await getTarget(req, res); if (!target) return;
  const role = (req.body || {}).role;
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Role must be Administrator or Staff." });
  if (target.id === req.user.id) return res.status(400).json({ error: "You can't change your own role." });
  const admins = await User.countDocuments({ role: "Administrator" });
  if (target.role === "Administrator" && role !== "Administrator" && admins <= 1) return res.status(400).json({ error: "There must be at least one administrator." });
  await User.updateOne({ id: target.id }, { $set: { role } });
  await log("User: " + target.name, "Role changed to " + role, req.user);
  res.json({ id: target.id, name: target.name, email: target.email, role, createdAt: target.createdAt });
};

exports.editDetails = async (req, res) => {
  const target = await getTarget(req, res); if (!target) return;
  if (target.id === req.user.id) return res.status(400).json({ error: "Edit your own account in My profile." });
  const c = checkAccount(req.body || {});
  if (c.error) return res.status(400).json({ error: c.error });
  try { await User.updateOne({ id: target.id }, { $set: c.value }); } catch (e) { return emailTaken(res, e); }
  await log("User: " + c.value.name, "Account edited", req.user);
  res.json(publicUser({ ...target, ...c.value }));
};

exports.resetPassword = async (req, res) => {
  const target = await getTarget(req, res); if (!target) return;
  const password = String((req.body || {}).password || "");
  if (target.id === req.user.id) return res.status(400).json({ error: "Change your own password in My profile." });
  if (password.length < 6 || password.length > MAX.password) return res.status(400).json({ error: `Password must be 6 to ${MAX.password} characters.` });
  await User.updateOne({ id: target.id }, { $set: hash(password) });
  await Session.deleteMany({ userId: target.id });
  await log("User: " + target.name, "Password reset", req.user);
  res.json({ message: "Password reset." });
};

exports.deleteUser = async (req, res) => {
  const target = await getTarget(req, res); if (!target) return;
  if (target.id === req.user.id) return res.status(400).json({ error: "You can't delete your own account." });
  const admins = await User.countDocuments({ role: "Administrator" });
  if (target.role === "Administrator" && admins <= 1) return res.status(400).json({ error: "You can't delete the last administrator." });
  await User.deleteOne({ id: target.id });
  await Session.deleteMany({ userId: target.id });
  await log("User: " + target.name, "Account deleted", req.user);
  res.json({ message: "User deleted." });
};