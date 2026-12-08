require("dotenv").config();
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { MongoClient } = require("mongodb");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const SESSION_HOURS = 8;
const MAX = { name: 60, category: 40, email: 100, password: 100, price: 1000000, qty: 100000 };

if (!process.env.MONGODB_URI) {
  console.error("Missing MONGODB_URI. Add it to your .env file.");
  process.exit(1);
}
const client = new MongoClient(process.env.MONGODB_URI);
let usersCol, productsCol, actsCol, sessionsCol;
const NO_ID = { projection: { _id: 0 } };

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
function hash(password, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 1e5) req.destroy(); });
    req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error("bad json")); } });
  });
}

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

async function log(product, activity, by) {
  await actsCol.insertOne({ product, activity, by: by.name, byEmail: by.email, at: new Date().toISOString() });
}
const unitsText = (n) => `${n} ${Math.abs(n) === 1 ? "unit" : "units"}`;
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

async function seedAdmin() {
  if (await usersCol.findOne({ role: "Administrator" })) return;
  await usersCol.insertOne({
    id: 1,
    name: process.env.ADMIN_NAME || "Stephen Escasa",
    email: (process.env.ADMIN_EMAIL || "admin@insyst.ph").toLowerCase(),
    role: "Administrator",
    createdAt: new Date().toISOString(),
    ...hash(process.env.ADMIN_PASSWORD || "admin123"),
  });
}
async function connectDb() {
  await client.connect();
  const db = client.db("insyst");
  usersCol = db.collection("users");
  productsCol = db.collection("products");
  actsCol = db.collection("activities");
  sessionsCol = db.collection("sessions");
  await usersCol.createIndex({ email: 1 }, { unique: true });
  await productsCol.createIndex({ id: 1 }, { unique: true });
  await sessionsCol.createIndex({ tokenHash: 1 }, { unique: true });
  await sessionsCol.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await seedAdmin();
  if ((await productsCol.countDocuments()) === 0) await productsCol.insertMany(seedProducts());
  if ((await actsCol.countDocuments()) === 0) await actsCol.insertMany(seedActs());
  console.log("Connected to MongoDB");
}

async function startSession(u) {
  const token = crypto.randomBytes(32).toString("hex");
  await sessionsCol.insertOne({ tokenHash: sha(token), userId: u.id, expiresAt: new Date(Date.now() + SESSION_HOURS * 3600e3) });
  return token;
}
async function getAuth(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  const token = h.slice(7);
  const s = await sessionsCol.findOne({ tokenHash: sha(token), expiresAt: { $gt: new Date() } });
  if (!s) return null;
  const user = await usersCol.findOne({ id: s.userId }, NO_ID);
  return user ? { user, token } : null;
}
const isAdmin = (u) => u.role === "Administrator";

async function api(req, res) {
  const u = new URL(req.url, "http://localhost"), p = u.pathname.split("/").filter(Boolean);
  let body = {};
  if (req.method === "POST" || req.method === "PUT") {
    try { body = await readBody(req); } catch { return send(res, 400, { error: "Request body must be valid JSON." }); }
  }
  if (p[1] === "login" || p[1] === "register") return auth(req, res, p[1], body);

  const a = await getAuth(req);
  if (!a) return send(res, 401, { error: "Please log in again." });
  const me = a.user;

  if (p[1] === "me" && req.method === "GET") return send(res, 200, { user: publicUser(me) });
  if (p[1] === "me" && req.method === "PUT") return updateProfile(res, body, a);
  if (p[1] === "logout" && req.method === "POST") {
    await sessionsCol.deleteOne({ tokenHash: sha(a.token) });
    return send(res, 200, { message: "Logged out." });
  }
  if (p[1] === "products") return products(req, res, p, u, body, me);
  if (p[1] === "users") return users(req, res, p, body, me);
  if (p[1] === "activities" && req.method === "GET") {
    const n = Math.min(Math.max(parseInt(u.searchParams.get("limit")) || 5, 1), 500);
    return send(res, 200, await actsCol.find({}, NO_ID).sort({ at: -1 }).limit(n).toArray());
  }
  send(res, 404, { error: "Endpoint not found." });
}

async function auth(req, res, action, body) {
  if (req.method !== "POST") return send(res, 405, { error: "Use POST for this endpoint." });
  const email = String(body.email || "").trim().toLowerCase(), password = String(body.password || "");
  if (action === "login") {
    if (!email || !password) return send(res, 400, { error: "Email and password are required." });
    const u = await usersCol.findOne({ email });
    const ok = u && crypto.timingSafeEqual(Buffer.from(hash(password, u.salt).hash), Buffer.from(u.hash));
    if (!ok) return send(res, 401, { error: "Email or password is incorrect." });
    return send(res, 200, { message: "Login successful.", user: publicUser(u), token: await startSession(u) });
  }
  const name = String(body.name || "").trim();
  if (!name || !email || !password) return send(res, 400, { error: "Name, email and password are required." });
  if (!/^\S+@\S+\.\S+$/.test(email)) return send(res, 400, { error: "Enter a valid email address." });
  if (password.length < 6) return send(res, 400, { error: "Password must be at least 6 characters." });
  if (name.length > MAX.name) return send(res, 400, { error: `Name can be up to ${MAX.name} characters.` });
  if (email.length > MAX.email) return send(res, 400, { error: `Email can be up to ${MAX.email} characters.` });
  if (password.length > MAX.password) return send(res, 400, { error: `Password can be up to ${MAX.password} characters.` });
  const u = { id: Date.now(), name, email, role: "Staff", createdAt: new Date().toISOString(), ...hash(password) };
  try { await usersCol.insertOne(u); }
  catch (e) { if (e.code === 11000) return send(res, 409, { error: "That email is already registered." }); throw e; }
  send(res, 201, { message: "Account created.", user: publicUser(u), token: await startSession(u) });
}

async function updateProfile(res, body, a) {
  const me = a.user;
  const name = String(body.name || "").trim();
  const current = String(body.currentPassword || ""), next = String(body.newPassword || "");
  if (!name || name.length > MAX.name) return send(res, 400, { error: `Enter a name (up to ${MAX.name} characters).` });
  const changes = { name };
  if (next) {
    if (next.length < 6 || next.length > MAX.password) return send(res, 400, { error: `New password must be 6 to ${MAX.password} characters.` });
    const ok = current && crypto.timingSafeEqual(Buffer.from(hash(current, me.salt).hash), Buffer.from(me.hash));
    if (!ok) return send(res, 400, { error: "Current password is incorrect." });
    Object.assign(changes, hash(next));
  }
  await usersCol.updateOne({ id: me.id }, { $set: changes });
  // A new password logs out this account on every other device
  if (next) await sessionsCol.deleteMany({ userId: me.id, tokenHash: { $ne: sha(a.token) } });
  await log("User: " + name, next ? "Password changed" : "Profile updated", { ...me, name });
  send(res, 200, { user: publicUser({ ...me, ...changes }) });
}

// Shared checks for accounts the admin adds or edits
function checkAccount(b) {
  const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase();
  if (!name || name.length > MAX.name) return { error: `Enter a name (up to ${MAX.name} characters).` };
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > MAX.email) return { error: "Enter a valid email address." };
  return { value: { name, email } };
}
const emailTaken = (res, e) => { if (e.code !== 11000) throw e; send(res, 409, { error: "That email is already registered." }); };

async function addUser(res, body, me) {
  const c = checkAccount(body); if (c.error) return send(res, 400, { error: c.error });
  const password = String(body.password || ""), role = body.role;
  if (password.length < 6 || password.length > MAX.password) return send(res, 400, { error: `Password must be 6 to ${MAX.password} characters.` });
  if (!["Administrator", "Staff"].includes(role)) return send(res, 400, { error: "Role must be Administrator or Staff." });
  const user = { id: Date.now(), ...c.value, role, createdAt: new Date().toISOString(), ...hash(password) };
  try { await usersCol.insertOne(user); } catch (e) { return emailTaken(res, e); }
  await log("User: " + user.name, "Account created", me);
  send(res, 201, publicUser(user));
}

async function users(req, res, p, body, me) {
  if (!isAdmin(me)) return send(res, 403, { error: "Only administrators can manage users." });
  const m = req.method;
  if (!p[2]) {
    if (m === "POST") return addUser(res, body, me);
    if (m !== "GET") return send(res, 405, { error: "Method not allowed." });
    const list = await usersCol.find({}, { projection: { _id: 0, id: 1, name: 1, email: 1, role: 1, createdAt: 1 } }).sort({ id: 1 }).toArray();
    return send(res, 200, list);
  }
  const id = Number(p[2]);
  const target = await usersCol.findOne({ id }, NO_ID);
  if (!target) return send(res, 404, { error: "User not found." });
  const admins = await usersCol.countDocuments({ role: "Administrator" });

  if (p[3] === "password" && m === "PUT") {
    const password = String(body.password || "");
    if (target.id === me.id) return send(res, 400, { error: "Change your own password in My profile." });
    if (password.length < 6 || password.length > MAX.password) return send(res, 400, { error: `Password must be 6 to ${MAX.password} characters.` });
    await usersCol.updateOne({ id }, { $set: hash(password) });
    await sessionsCol.deleteMany({ userId: id });
    await log("User: " + target.name, "Password reset", me);
    return send(res, 200, { message: "Password reset." });
  }
  if (p[3] === "details" && m === "PUT") {
    if (target.id === me.id) return send(res, 400, { error: "Edit your own account in My profile." });
    const c = checkAccount(body); if (c.error) return send(res, 400, { error: c.error });
    try { await usersCol.updateOne({ id }, { $set: c.value }); } catch (e) { return emailTaken(res, e); }
    await log("User: " + c.value.name, "Account edited", me);
    return send(res, 200, publicUser({ ...target, ...c.value }));
  }
  if (p[3]) return send(res, 404, { error: "Endpoint not found." });

  if (m === "PUT") {
    const role = body.role;
    if (!["Administrator", "Staff"].includes(role)) return send(res, 400, { error: "Role must be Administrator or Staff." });
    if (target.id === me.id) return send(res, 400, { error: "You can't change your own role." });
    if (target.role === "Administrator" && role !== "Administrator" && admins <= 1) return send(res, 400, { error: "There must be at least one administrator." });
    await usersCol.updateOne({ id }, { $set: { role } });
    await log("User: " + target.name, "Role changed to " + role, me);
    return send(res, 200, { id, name: target.name, email: target.email, role, createdAt: target.createdAt });
  }
  if (m === "DELETE") {
    if (target.id === me.id) return send(res, 400, { error: "You can't delete your own account." });
    if (target.role === "Administrator" && admins <= 1) return send(res, 400, { error: "You can't delete the last administrator." });
    await usersCol.deleteOne({ id });
    await sessionsCol.deleteMany({ userId: id });
    await log("User: " + target.name, "Account deleted", me);
    return send(res, 200, { message: "User deleted." });
  }
  send(res, 405, { error: "Method not allowed." });
}

// Blocks a repeated product name and reuses the existing spelling of a category (capitals ignored)
async function matchExisting(value, ownId) {
  const others = (await productsCol.find({}, NO_ID).toArray()).filter((x) => x.id !== ownId);
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const twin = others.find((x) => same(x.name, value.name));
  if (twin) return `"${twin.name}" already exists${twin.archived ? " in Archived" : ""}.`;
  const cat = others.find((x) => same(x.category, value.category));
  if (cat) value.category = cat.category;
  return null;
}

async function products(req, res, p, u, body, me) {
  const id = p[2], act = p[3], m = req.method;
  const adminOnly = () => (isAdmin(me) ? false : (send(res, 403, { error: "Only administrators can do that." }), true));
  if (!id) {
    if (m === "GET") {
      const archived = u.searchParams.get("archived") === "true";
      if (archived && adminOnly()) return;
      return send(res, 200, await productsCol.find({ archived }, NO_ID).sort({ id: 1 }).toArray());
    }
    if (m === "POST") {
      const c = checkProduct(body); if (c.error) return send(res, 400, { error: c.error });
      const dup = await matchExisting(c.value); if (dup) return send(res, 409, { error: dup });
      const ids = await productsCol.find({}, { projection: { id: 1, _id: 0 } }).toArray();
      const n = ids.reduce((mx, x) => Math.max(mx, parseInt(x.id.slice(1))), 0) + 1;
      const prod = { id: "P" + String(n).padStart(3, "0"), ...c.value, archived: false };
      await productsCol.insertOne(prod); delete prod._id;
      await log(prod.name, "+" + unitsText(prod.qty), me);
      return send(res, 201, prod);
    }
    return send(res, 405, { error: "Method not allowed." });
  }
  const prod = await productsCol.findOne({ id }, NO_ID);
  if (!prod) return send(res, 404, { error: "Product not found." });
  if (!act && m === "GET") return send(res, 200, prod);
  if (!act && m === "PUT") {
    const c = checkProduct(body); if (c.error) return send(res, 400, { error: c.error });
    const dup = await matchExisting(c.value, id); if (dup) return send(res, 409, { error: dup });
    const diff = c.value.qty - prod.qty;
    await productsCol.updateOne({ id }, { $set: c.value }); Object.assign(prod, c.value);
    await log(prod.name, diff ? (diff > 0 ? "+" : "") + unitsText(diff) : "Details updated", me);
    return send(res, 200, prod);
  }
  if (!act && m === "DELETE") {
    await productsCol.updateOne({ id }, { $set: { archived: true } }); prod.archived = true;
    await log(prod.name, "Archived", me);
    return send(res, 200, { message: "Product archived.", product: prod });
  }
  if (act === "restore" && m === "POST") {
    if (adminOnly()) return;
    await productsCol.updateOne({ id }, { $set: { archived: false } }); prod.archived = false;
    await log(prod.name, "Restored", me);
    return send(res, 200, prod);
  }
  if (act === "delete" && m === "DELETE") {
    if (adminOnly()) return;
    if (!prod.archived) return send(res, 400, { error: "Archive the product first." });
    await productsCol.deleteOne({ id });
    await log(prod.name, "Deleted permanently", me);
    return send(res, 200, { message: "Product deleted." });
  }
  if (act === "adjust" && m === "POST") {
    const delta = Number(body.delta);
    if (!Number.isInteger(delta) || delta === 0) return send(res, 400, { error: "Enter a whole number that is not 0." });
    if (prod.qty + delta > MAX.qty) return send(res, 400, { error: `Quantity can be up to ${MAX.qty.toLocaleString("en-US")}.` });
    const r = await productsCol.updateOne({ id, qty: { $gte: Math.max(0, -delta) } }, { $inc: { qty: delta } });
    if (!r.matchedCount) return send(res, 400, { error: `Not enough stock. Only ${unitsText(prod.qty)} available.` });
    const reason = String(body.reason || "").trim().slice(0, 40);
    await log(prod.name, (delta > 0 ? "+" : "") + unitsText(delta) + (reason ? ` (${reason})` : ""), me);
    return send(res, 200, await productsCol.findOne({ id }, NO_ID));
  }
  send(res, 405, { error: "Method not allowed." });
}

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".json": "application/json" };
function serve(req, res) {
  const url = req.url.split("?")[0];
  const file = path.normalize(path.join(PUBLIC, url === "/" ? "index.html" : url));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}

connectDb().then(() => {
  http.createServer((req, res) => {
    if (req.url.startsWith("/api/")) {
      api(req, res).catch((err) => { console.error(err); send(res, 500, { error: "Server error. Try again." }); });
    } else serve(req, res);
  }).listen(PORT, () => console.log(`InSyst running at http://localhost:${PORT}`));
}).catch((err) => {
  console.error("Could not connect to MongoDB:", err.message);
  process.exit(1);
});