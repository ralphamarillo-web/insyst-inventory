const crypto = require("crypto");
const Activity = require("../models/Activity");

const MAX = { name: 60, category: 40, email: 100, password: 100, price: 1000000, qty: 100000 };
const SESSION_HOURS = 8;

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

function hash(password, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const isAdmin = (u) => u.role === "Administrator";
const unitsText = (n) => `${n} ${Math.abs(n) === 1 ? "unit" : "units"}`;

async function log(product, activity, by) {
  await Activity.create({ product, activity, by: by.name, byEmail: by.email, at: new Date().toISOString() });
}

function checkProduct(b) {
  const tidy = (s) => String(s || "").trim().replace(/\s+/g, " ");
  const name = tidy(b.name), category = tidy(b.category), price = Number(b.price), qty = Number(b.qty);
  if (!name || !category) return { error: "Name and category are required." };
  if (b.price === undefined || b.price === "" || !(price >= 0)) return { error: "Price must be 0 or more." };
  if (b.qty === undefined || b.qty === "" || !Number.isInteger(qty) || qty < 0) return { error: "Quantity must be a whole number, 0 or more." };
  if (name.length > MAX.name) return { error: `Product name can be up to ${MAX.name} characters.` };
  if (category.length > MAX.category) return { error: `Category can be up to ${MAX.category} characters.` };
  if (price > MAX.price) return { error: `Price can be up to ${MAX.price.toLocaleString("en-US")}.` };
  if (qty > MAX.qty) return { error: `Quantity can be up to ${MAX.qty.toLocaleString("en-US")}.` };
  return { value: { name, category, price, qty } };
}

function checkAccount(b) {
  const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase();
  if (!name || name.length > MAX.name) return { error: `Enter a name (up to ${MAX.name} characters).` };
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > MAX.email) return { error: "Enter a valid email address." };
  return { value: { name, email } };
}

module.exports = { MAX, SESSION_HOURS, sha, hash, publicUser, isAdmin, unitsText, log, checkProduct, checkAccount };