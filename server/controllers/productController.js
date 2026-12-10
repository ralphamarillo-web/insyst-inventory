const Product = require("../models/Product");
const { MAX, isAdmin, unitsText, log, checkProduct } = require("../utils/helpers");

const NO_ID = { _id: 0 };

const adminOnly = (req, res) => {
  if (isAdmin(req.user)) return false;
  res.status(403).json({ error: "Only administrators can do that." });
  return true;
};

async function matchExisting(value, ownId) {
  const others = (await Product.find({}, NO_ID).lean()).filter((x) => x.id !== ownId);
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const twin = others.find((x) => same(x.name, value.name));
  if (twin) return `"${twin.name}" already exists${twin.archived ? " in Archived" : ""}.`;
  const cat = others.find((x) => same(x.category, value.category));
  if (cat) value.category = cat.category;
  return null;
}

exports.loadProduct = async (req, res, next, id) => {
  const prod = await Product.findOne({ id }, NO_ID).lean();
  if (!prod) return res.status(404).json({ error: "Product not found." });
  req.product = prod;
  next();
};

exports.listProducts = async (req, res) => {
  const archived = req.query.archived === "true";
  if (archived && adminOnly(req, res)) return;
  res.json(await Product.find({ archived }, NO_ID).sort({ id: 1 }).lean());
};

exports.createProduct = async (req, res) => {
  const c = checkProduct(req.body || {});
  if (c.error) return res.status(400).json({ error: c.error });
  const dup = await matchExisting(c.value);
  if (dup) return res.status(409).json({ error: dup });
  const ids = await Product.find({}, { id: 1, _id: 0 }).lean();
  const n = ids.reduce((mx, x) => Math.max(mx, parseInt(x.id.slice(1))), 0) + 1;
  const prod = { id: "P" + String(n).padStart(3, "0"), ...c.value, archived: false };
  await Product.create(prod);
  await log(prod.name, "+" + unitsText(prod.qty), req.user);
  res.status(201).json(prod);
};

exports.getProduct = (req, res) => res.json(req.product);

exports.updateProduct = async (req, res) => {
  const prod = req.product;
  const c = checkProduct(req.body || {});
  if (c.error) return res.status(400).json({ error: c.error });
  const dup = await matchExisting(c.value, prod.id);
  if (dup) return res.status(409).json({ error: dup });
  const diff = c.value.qty - prod.qty;
  await Product.updateOne({ id: prod.id }, { $set: c.value });
  Object.assign(prod, c.value);
  await log(prod.name, diff ? (diff > 0 ? "+" : "") + unitsText(diff) : "Details updated", req.user);
  res.json(prod);
};

exports.archiveProduct = async (req, res) => {
  const prod = req.product;
  await Product.updateOne({ id: prod.id }, { $set: { archived: true } });
  prod.archived = true;
  await log(prod.name, "Archived", req.user);
  res.json({ message: "Product archived.", product: prod });
};

exports.restoreProduct = async (req, res) => {
  if (adminOnly(req, res)) return;
  const prod = req.product;
  await Product.updateOne({ id: prod.id }, { $set: { archived: false } });
  prod.archived = false;
  await log(prod.name, "Restored", req.user);
  res.json(prod);
};

exports.deleteProduct = async (req, res) => {
  if (adminOnly(req, res)) return;
  const prod = req.product;
  if (!prod.archived) return res.status(400).json({ error: "Archive the product first." });
  await Product.deleteOne({ id: prod.id });
  await log(prod.name, "Deleted permanently", req.user);
  res.json({ message: "Product deleted." });
};

exports.adjustProduct = async (req, res) => {
  const prod = req.product, body = req.body || {};
  const delta = Number(body.delta);
  if (!Number.isInteger(delta) || delta === 0) return res.status(400).json({ error: "Enter a whole number that is not 0." });
  if (prod.qty + delta > MAX.qty) return res.status(400).json({ error: `Quantity can be up to ${MAX.qty.toLocaleString("en-US")}.` });
  const r = await Product.updateOne({ id: prod.id, qty: { $gte: Math.max(0, -delta) } }, { $inc: { qty: delta } });
  if (!r.matchedCount) return res.status(400).json({ error: `Not enough stock. Only ${unitsText(prod.qty)} available.` });
  const reason = String(body.reason || "").trim().slice(0, 40);
  await log(prod.name, (delta > 0 ? "+" : "") + unitsText(delta) + (reason ? ` (${reason})` : ""), req.user);
  res.json(await Product.findOne({ id: prod.id }, NO_ID).lean());
};