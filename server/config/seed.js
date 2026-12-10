const User = require("../models/User");
const Product = require("../models/Product");
const Activity = require("../models/Activity");
const Session = require("../models/Session");
const { hash } = require("../utils/helpers");

const seedProducts = () => [
  ["P001", "A4 Bond Paper", "Paper", 3, 132], ["P002", "USB Flash Drive", "File handling", 1850, 15],
  ["P003", "DDR4 64 GB", "Hardware", 3000, 4], ["P004", "Desk", "Stationery", 13000, 3],
  ["P005", "Printer", "Printing", 29000, 32], ["P006", "Ballpen (box)", "Stationery", 180, 7],
  ["P007", "Stapler", "Stationery", 250, 40], ["P008", "Notebook", "Paper", 45, 25],
].map(([id, name, category, price, qty]) => ({ id, name, category, price, qty, archived: false }));

const seedActs = () => [
  ["A4 Bond Paper", "+20 units", "Stephen", 0.3], ["USB Flash Drive", "+5 units", "Stephen", 2.5],
  ["DDR4 64 GB", "+3 units", "Ethan", 13], ["Desk", "+1 unit", "Ethan", 16], ["Printer", "+8 units", "John", 18],
].map(([product, activity, by, h]) => ({ product, activity, by, at: new Date(Date.now() - h * 3600e3).toISOString() }));

async function seedAdmin() {
  if (await User.findOne({ role: "Administrator" })) return;
  await User.create({
    id: 1,
    name: process.env.ADMIN_NAME || "Stephen Escasa",
    email: (process.env.ADMIN_EMAIL || "admin@insyst.ph").toLowerCase(),
    role: "Administrator",
    createdAt: new Date().toISOString(),
    ...hash(process.env.ADMIN_PASSWORD || "admin123"),
  });
}

async function seedAll() {
  await Promise.all([User.init(), Product.init(), Session.init()]);
  await seedAdmin();
  if ((await Product.countDocuments()) === 0) await Product.insertMany(seedProducts());
  if ((await Activity.countDocuments()) === 0) await Activity.insertMany(seedActs());
}

module.exports = { seedAll };