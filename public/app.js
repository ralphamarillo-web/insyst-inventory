const LOGO = "images/logo.png";
const DEFAULT_LOW = 10, PER_PAGE = 5, LOG_PER_PAGE = 10;
const MAX = { name: 60, category: 40, email: 100, password: 100, price: 1000000, qty: 100000 };
const AUTH_KEY = "insyst_auth";

const auth = {
  get() { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } },
  set(u, token) { localStorage.setItem(AUTH_KEY, JSON.stringify({ user: u, token })); },
  clear() { localStorage.removeItem(AUTH_KEY); localStorage.removeItem("insyst_session"); },
};

async function call(method, url, body) {
  const a = auth.get();
  const headers = { "Content-Type": "application/json" };
  if (a?.token) headers.Authorization = "Bearer " + a.token;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error("Cannot reach the server. Start it with: node server.js"); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith("/api/login") && !url.startsWith("/api/register")) {
    auth.clear(); user = null; verified = false; location.hash = "#/login";
    throw new Error("Please log in again.");
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
const post = (url, body) => call("POST", url, body);
const db = {
  async login(email, password) { const d = await post("/api/login", { email, password }); auth.set(d.user, d.token); return d.user; },
  async register(name, email, password) { const d = await post("/api/register", { name, email, password }); auth.set(d.user, d.token); return d.user; },
  me: () => call("GET", "/api/me"),
  updateProfile: (d) => call("PUT", "/api/me", d),
  async logout() { try { await post("/api/logout"); } catch { } auth.clear(); },
  getProducts: (archived = false) => call("GET", "/api/products?archived=" + archived),
  getProduct: (id) => call("GET", "/api/products/" + id),
  saveProduct: (d) => d.id ? call("PUT", "/api/products/" + d.id, d) : call("POST", "/api/products", d),
  archiveProduct: (id) => call("DELETE", "/api/products/" + id),
  restoreProduct: (id) => post(`/api/products/${id}/restore`),
  deleteProduct: (id) => call("DELETE", "/api/products/" + id + "/delete"),
  adjustProduct: (id, delta, reason) => post(`/api/products/${id}/adjust`, { delta, reason }),
  getActivities: (limit = 5) => call("GET", "/api/activities?limit=" + limit),
  getUsers: () => call("GET", "/api/users"),
  addUser: (d) => post("/api/users", d),
  editUser: (id, d) => call("PUT", `/api/users/${id}/details`, d),
  setRole: (id, role) => call("PUT", "/api/users/" + id, { role }),
  resetPassword: (id, password) => call("PUT", `/api/users/${id}/password`, { password }),
  deleteUser: (id) => call("DELETE", "/api/users/" + id),
};

const ico = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  grid: ico('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
  box: ico('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>'),
  archive: ico('<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8M10 12h4"/>'),
  plus: ico('<path d="M12 5v14M5 12h14"/>'),
  search: ico('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  alert: ico('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/>'),
  layers: ico('<path d="M12 2l10 5-10 5L2 7l10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>'),
  out: ico('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'),
  undo: ico('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 00-15-6.7L3 13"/>'),
  clock: ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  peso: ico('<path d="M7 21V3h6a5 5 0 010 10H7M4 6.5h16M4 9.5h16"/>'),
  user: ico('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'),
  adjust: ico('<path d="M12 3v8M8 7h8M8 17h8"/>'),
  users: ico('<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>'),
};

const $ = (s, el = document) => el.querySelector(s);
const root = $("#root");
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
const units = (n) => `${n} unit${n === 1 ? "" : "s"}`;
const isLow = (p) => p.qty <= DEFAULT_LOW;
const who = (a) => esc(a.by) + (a.byEmail ? `<br><small>${esc(a.byEmail)}</small>` : "");
const pageCount = (n, per) => Math.max(1, Math.ceil(n / per));

let user = null, nav = 0, verified = false;
const isAdmin = () => user?.role === "Administrator";
const state = { q: "", page: 1, cat: "", low: false, sort: { key: "id", dir: 1 } };
const astate = { q: "", type: "", page: 1 };

function when(iso) {
  const d = new Date(iso), t = new Date();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "").toLowerCase();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(t) - day(d)) / 864e5);
  if (diff <= 0) return "Today, " + time;
  if (diff === 1) return "Yesterday, " + time;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " + time;
}
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function modal(html) {
  const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener("click", e => { if (e.target === m) m.remove(); });
  document.body.appendChild(m);
  document.addEventListener("keydown", function k(e) { if (e.key === "Escape" || !m.isConnected) { m.remove(); document.removeEventListener("keydown", k); } });
  m.querySelector("input,select,button")?.focus(); return m;
}
const skeleton = () => `<div class="box"><div class="skel" style="width:35%"></div><div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div></div>`;

const pwField = (id, extra) => `<div class="field"><input class="pill" id="${id}" type="password" maxlength="${MAX.password}" ${extra}><button type="button" data-eye="${id}">Show</button></div>`;
function bindEyes(box) {
  box.querySelectorAll("[data-eye]").forEach(b => b.onclick = () => {
    const i = $("#" + b.dataset.eye, box), show = i.type === "password";
    i.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show";
  });
}

function pagerHtml(total, page, per, noun) {
  const pages = pageCount(total, per), from = (page - 1) * per, shown = Math.max(0, Math.min(per, total - from));
  return `<div class="pager"><span>${total ? `Showing ${from + 1}-${from + shown} of ${total} ${noun}` : `Showing 0 ${noun}`}</span>
    ${pages < 2 ? "" : `<div class="pg"><button data-go="prev" ${page <= 1 ? "disabled" : ""}>Previous</button>
    ${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === page ? "on" : ""}" data-p="${i + 1}">${i + 1}</button>`).join("")}
    <button data-go="next" ${page >= pages ? "disabled" : ""}>Next</button></div>`}</div>`;
}
function bindPager(box, page, set) {
  if (!box.querySelector(".pg")) return;
  box.querySelector("[data-go=prev]").onclick = () => set(page - 1);
  box.querySelector("[data-go=next]").onclick = () => set(page + 1);
  box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => set(+b.dataset.p));
}

function shell(active, title, body) {
  const link = (k, href, icon, label) => `<a class="nav ${active === k ? "on" : ""}" href="${href}">${icon}${label}</a>`;
  root.innerHTML = `
  <div class="app">
    <aside class="side">
      <div class="brand"><img src="${LOGO}" alt=""><span>InSyst.</span></div>
      <h4>Workspace</h4>
      ${link("dash", "#/dashboard", IC.grid, "Dashboard")}
      ${link("prod", "#/products", IC.box, "Products")}
      ${isAdmin() ? link("arch", "#/archived", IC.archive, "Archived") : ""}
      ${link("act", "#/activity", IC.clock, "Activity log")}
      ${isAdmin() ? link("users", "#/users", IC.users, "Users") : ""}
      ${link("me", "#/profile", IC.user, "My profile")}
      <div class="foot"><b>Office Supplies</b><small>Small business workspace</small>
        <button class="link serif" id="logout">${IC.out}Log out</button></div>
    </aside>
    <div>
      <header class="top"><h3>${title}</h3><div class="who">${esc(user.name)}<span>${esc(user.role)}</span></div></header>
      <main class="main">${body}</main>
    </div>
  </div>`;
  $("#logout").onclick = async () => { await db.logout(); user = null; verified = false; location.hash = "#/login"; };
}

function openAdjust(p, done) {
  let mode = 1;
  const reasons = { 1: ["Restock", "Returned", "Correction"], "-1": ["Sold", "Damaged", "Used", "Correction"] };
  const m = modal(`<h3>Adjust stock</h3><p class="lead">${esc(p.name)}. Now: ${units(p.qty)}</p>
    <div class="seg"><button type="button" class="on" data-m="1">Add stock</button><button type="button" data-m="-1">Remove stock</button></div>
    <label for="amt">Amount</label><input class="pill" id="amt" type="number" max="${MAX.qty}" min="1" step="1" value="1">
    <label for="why">Reason</label><select class="sel" id="why"></select>
    <p class="note" id="prev"></p><p class="err" id="aerr" role="alert"></p>
    <div class="btns"><button type="button" class="btn ghost" id="no">Cancel</button><button type="button" class="btn" id="ok">Save</button></div>`);
  const amt = $("#amt", m), why = $("#why", m), prev = $("#prev", m), err = $("#aerr", m);
  const update = () => { const n = +amt.value, next = p.qty + mode * (Number.isInteger(n) ? n : 0); prev.textContent = "New quantity: " + units(next); err.textContent = ""; };
  const setMode = () => { why.innerHTML = reasons[mode].map(r => `<option>${r}</option>`).join(""); update(); };
  m.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    mode = +b.dataset.m; m.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b)); setMode();
  });
  amt.oninput = update; setMode();
  $("#no", m).onclick = () => m.remove();
  $("#ok", m).onclick = async (e) => {
    const n = +amt.value;
    if (!Number.isInteger(n) || n < 1) return (err.textContent = "Enter a whole number of 1 or more.");
    if (mode < 0 && n > p.qty) return (err.textContent = "You only have " + units(p.qty) + " to remove.");
    if (mode > 0 && p.qty + n > MAX.qty) return (err.textContent = "Quantity can be up to " + MAX.qty.toLocaleString("en-US") + ".");
    e.target.disabled = true;
    try { await db.adjustProduct(p.id, mode * n, why.value); m.remove(); toast("Stock updated."); done(); }
    catch (ex) { e.target.disabled = false; err.textContent = ex.message; }
  };
}

function loginView(mode = "login") {
  const reg = mode === "register";
  root.innerHTML = `
  <div class="login">
    <section class="login-l">
      <div class="brand"><img src="${LOGO}" alt=""><span>InSyst.</span></div>
      <div class="tag"><small>SMALL BUSINESS SIMPLIFIED</small><h2>Less guesswork.<br>More in stock.</h2></div>
      <p>Your inventory, all in one place</p>
    </section>
    <section class="login-r">
      <form id="f" novalidate>
        <p class="hi">${reg ? "Get started" : "Welcome back"}</p>
        <h1>${reg ? "Create your InSyst account" : "Log in to InSyst"}</h1>
        <p class="sub">${reg ? "Enter your details to set up access." : "Enter your information to access your inventory system."}</p>
        ${reg ? `<label for="name">Full name</label><input class="pill" id="name" autocomplete="name" maxlength="${MAX.name}">` : ""}
        <label for="email">Email Address</label>
        <input class="pill" id="email" type="email" maxlength="${MAX.email}" autocomplete="username" placeholder="you@example.com">
        <label for="pw">Password</label>
        <div class="field"><input class="pill" id="pw" type="password" maxlength="${MAX.password}" autocomplete="${reg ? "new-password" : "current-password"}" placeholder="••••••••"><button type="button" id="eye">Show</button></div>
        ${reg ? "" : `<button type="button" class="link dark" id="forgot">Forgot password</button>`}
        <p class="err" id="err" role="alert"></p>
        <button class="btn wide">${reg ? "Create account" : "Log in"}</button>
        <p style="margin:18px 0 0"><button type="button" class="link" id="swap">${reg ? "Back to log in" : "Register"}</button></p>
      </form>
    </section>
  </div>`;
  const err = (m) => $("#err").textContent = m;
  $("#eye").onclick = () => { const p = $("#pw"), s = p.type === "password"; p.type = s ? "text" : "password"; $("#eye").textContent = s ? "Hide" : "Show"; };
  $("#swap").onclick = () => loginView(reg ? "login" : "register");
  if (!reg) $("#forgot").onclick = () => toast("Password reset isn't set up yet. Ask your administrator.");
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("#email").value.trim(), pw = $("#pw").value, name = reg ? $("#name").value.trim() : "";
    if (reg && !name) return err("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return err("Enter a valid email address.");
    if (!pw || (reg && pw.length < 6)) return err(reg ? "Use a password with at least 6 characters." : "Enter your password.");
    const lb = $(".btn.wide"); lb.disabled = true;
    try {
      user = reg ? await db.register(name, email, pw) : await db.login(email, pw);
      if (!user) return err("Email or password is incorrect.");
      verified = true;
      location.hash = "#/dashboard";
    } catch (ex) { err(ex.message); } finally { lb.disabled = false; }
  };
}

async function dashboardView() {
  const t = nav; shell("dash", "Inventory management", skeleton());
  const [prods, acts] = await Promise.all([db.getProducts(), db.getActivities(5)]);
  if (t !== nav) return;
  const total = prods.reduce((s, p) => s + p.qty, 0), value = prods.reduce((s, p) => s + p.price * p.qty, 0);
  const low = prods.filter(isLow).sort((a, b) => a.qty - b.qty);
  const cats = Object.values(prods.reduce((a, p) => { (a[p.category] ||= { name: p.category, qty: 0, n: 0 }); a[p.category].qty += p.qty; a[p.category].n++; return a; }, {})).sort((a, b) => b.qty - a.qty);
  const max = Math.max(1, ...cats.map(c => c.qty));
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  shell("dash", "Inventory management", `
    <div class="head"><div><div class="crumb">Overview</div><h1>Welcome back, ${esc(user.name.split(" ")[0])}</h1>
      <p class="lead">Here's what's happening with your inventory today.</p></div><div class="date">${today}</div></div>
    <div class="stats">
      <a class="stat" href="#/products"><div class="ic-chip">${IC.box}</div><span>Total products</span><b>${prods.length}</b><span>Products in your inventory</span></a>
      <a class="stat" href="#/products"><div class="ic-chip">${IC.layers}</div><span>Available stocks</span><b>${total.toLocaleString()}</b><span>Total units in hand</span></a>
      <a class="stat ${low.length ? "warn" : ""}" href="#/products/low"><div class="ic-chip">${IC.alert}</div><span>Low-stock items</span><b>${low.length}</b><span>${DEFAULT_LOW} units or fewer</span></a>
      <a class="stat" href="#/products"><div class="ic-chip">${IC.peso}</div><span>Inventory value</span><b>${peso(value)}</b><span>Price times quantity</span></a>
    </div>
    <div class="cols">
      <section class="panel"><h2 class="sec">Needs restocking</h2>
        ${low.length ? low.slice(0, 5).map(p => `<div class="lrow"><div>${esc(p.name)}<small>${units(p.qty)} left</small></div><button class="btn sm" data-adj="${p.id}">Restock</button></div>`).join("")
      : `<p class="empty">All products are well stocked.</p>`}
        ${low.length > 5 ? `<a class="more" href="#/products/low">View all ${low.length} low-stock items</a>` : ""}
      </section>
      <section class="panel"><h2 class="sec">Stock by category</h2>
        ${cats.length ? cats.map(c => `<div class="lrow col"><div class="cat"><span>${esc(c.name)}</span><small>${units(c.qty)}</small></div><div class="bar"><span style="width:${Math.round(c.qty / max * 100)}%"></span></div></div>`).join("")
      : `<p class="empty">No products yet.</p>`}
      </section>
    </div>
    <div class="head"><div><h2 class="sec">Recent inventory activities</h2><p class="lead">The latest changes in your products and stocks</p></div><a href="#/activity">View all</a></div>
    <div class="box"><table><thead><tr><th>Product</th><th>Activity</th><th>Changed by</th><th>When</th></tr></thead><tbody>
      ${acts.length ? acts.map(a => `<tr><td>${esc(a.product)}</td><td>${esc(a.activity)}</td><td>${who(a)}</td><td>${when(a.at)}</td></tr>`).join("")
      : `<tr><td colspan="4" class="empty">No activity yet. Add a product to get started.</td></tr>`}
    </tbody></table></div>`);
  document.querySelectorAll("[data-adj]").forEach(b => b.onclick = () => openAdjust(prods.find(x => x.id === b.dataset.adj), dashboardView));
}

async function productsView() {
  const t = nav; shell("prod", "Inventory management", skeleton());
  let allp = await db.getProducts();
  if (t !== nav) return;
  const cats = [...new Set(allp.map(p => p.category))].sort();
  if (state.cat && !cats.includes(state.cat)) state.cat = "";
  shell("prod", "Inventory management", `
    <div class="crumb">Inventory</div>
    <div class="head"><div><h1>Product Management</h1><p class="lead">Search, sort and manage your products.</p></div>
      <a class="btn add" href="#/products/new">${IC.plus}Add product</a></div>
    <div class="tools"><div class="sbox">${IC.search}<input class="search" id="q" placeholder="Search by Product name or ID" aria-label="Search products" value="${esc(state.q)}"></div>
      <select class="sel" id="cat" aria-label="Filter by category"><option value="">All categories</option>${cats.map(c => `<option ${c === state.cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
      ${state.low ? `<button class="chip" id="lowx">Low stock only ✕</button>` : ""}</div>
    <div class="box" id="list"></div>`);
  $("#q").oninput = (e) => { state.q = e.target.value; state.page = 1; draw(); };
  $("#cat").onchange = (e) => { state.cat = e.target.value; state.page = 1; draw(); };
  if (state.low) $("#lowx").onclick = () => location.hash = "#/products";
  const cols = [["id", "ID"], ["name", "Product"], ["category", "Category"], ["price", "Price"], ["qty", "Quantity"]];
  const reload = async () => { allp = await db.getProducts(); draw(); };

  function filtered() {
    const q = state.q.trim().toLowerCase(), { key, dir } = state.sort;
    return allp.filter(p => (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)) && (!state.cat || p.category === state.cat) && (!state.low || isLow(p)))
      .sort((a, b) => (typeof a[key] === "number" ? a[key] - b[key] : String(a[key]).localeCompare(String(b[key]))) * dir);
  }
  draw();

  function draw() {
    const all = filtered(), q = state.q.trim(), { key, dir } = state.sort;
    state.page = Math.min(state.page, pageCount(all.length, PER_PAGE));
    const from = (state.page - 1) * PER_PAGE, rows = all.slice(from, from + PER_PAGE);
    $("#list").innerHTML = `<table><thead><tr>${cols.map(([k, n]) => `<th aria-sort="${key === k ? (dir > 0 ? "ascending" : "descending") : "none"}"><button class="th" data-s="${k}">${n}${key === k ? (dir > 0 ? " ▲" : " ▼") : ""}</button></th>`).join("")}<th>Actions</th></tr></thead><tbody>
      ${rows.length ? rows.map(p => `<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${peso(p.price)}</td>
        <td class="${isLow(p) ? "low" : ""}">${units(p.qty)}${isLow(p) ? `<span class="badge">Low</span>` : ""}</td>
        <td><div class="act"><button data-j="${p.id}">${IC.adjust}Adjust</button><button data-e="${p.id}">Edit</button><button class="arch" data-a="${p.id}">Archive</button></div></td></tr>`).join("")
        : `<tr><td colspan="6" class="empty">${q || state.cat || state.low ? "No products match your filters." : "No products yet. Select Add product to create one."}</td></tr>`}
      </tbody></table>${pagerHtml(all.length, state.page, PER_PAGE, "products")}`;
    bindPager($("#list"), state.page, (n) => { state.page = n; draw(); });
    document.querySelectorAll("[data-s]").forEach(b => b.onclick = () => {
      state.sort = state.sort.key === b.dataset.s ? { key: b.dataset.s, dir: -state.sort.dir } : { key: b.dataset.s, dir: 1 }; draw();
    });
    document.querySelectorAll("[data-j]").forEach(b => b.onclick = () => openAdjust(allp.find(x => x.id === b.dataset.j), reload));
    document.querySelectorAll("[data-e]").forEach(b => b.onclick = () => location.hash = "#/products/edit/" + b.dataset.e);
    document.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
      const p = allp.find(x => x.id === b.dataset.a);
      const m = modal(`<h3>Archive ${esc(p.name)}?</h3><p>It moves to the Archived page. An administrator can restore it there.</p><div class="btns"><button class="btn ghost" id="no">Cancel</button><button class="btn danger" id="yes">Archive</button></div>`);
      $("#no", m).onclick = () => m.remove();
      $("#yes", m).onclick = async (e) => {
        e.target.disabled = true;
        try { await db.archiveProduct(p.id); m.remove(); toast(p.name + " archived."); await reload(); }
        catch (ex) { e.target.disabled = false; toast(ex.message); }
      };
    });
  }
}

async function archivedView() {
  const t = nav; shell("arch", "Inventory management", skeleton());
  const items = await db.getProducts(true);
  if (t !== nav) return;
  shell("arch", "Inventory management", `
    <div class="crumb">Inventory</div><h1>Archived products</h1><p class="lead">Restore a product to put it back in your inventory, or delete it permanently.</p>
    <div class="box" style="margin-top:28px"><table><thead><tr><th>ID</th><th>Product</th><th>Category</th><th>Price</th><th>Quantity</th><th>Actions</th></tr></thead><tbody>
      ${items.length ? items.map(p => `<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${peso(p.price)}</td><td>${units(p.qty)}</td>
        <td><div class="act"><button data-r="${p.id}">${IC.undo} Restore</button><button class="arch" data-d="${p.id}">Delete</button></div></td></tr>`).join("")
      : `<tr><td colspan="6" class="empty">No archived products.</td></tr>`}</tbody></table></div>`);
  document.querySelectorAll("[data-r]").forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { await db.restoreProduct(b.dataset.r); toast("Product restored."); archivedView(); }
    catch (ex) { b.disabled = false; toast(ex.message); }
  });
  document.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
    const p = items.find(x => x.id === b.dataset.d);
    const m = modal(`<h3>Delete ${esc(p.name)} permanently?</h3><p>This removes the product from the database. It cannot be undone.</p><div class="btns"><button class="btn ghost" id="no">Cancel</button><button class="btn danger" id="yes">Delete</button></div>`);
    $("#no", m).onclick = () => m.remove();
    $("#yes", m).onclick = async (e) => {
      e.target.disabled = true;
      try { await db.deleteProduct(p.id); m.remove(); toast(p.name + " deleted."); archivedView(); }
      catch (ex) { e.target.disabled = false; toast(ex.message); }
    };
  });
}

const kindOf = (a) => a.activity.startsWith("+") ? "in" : a.activity.startsWith("-") ? "out" : /^(Archived|Restored|Deleted)/.test(a.activity) ? "arch" : "edit";
const KIND = { in: ["Stock in", "ok"], out: ["Stock out", "warn"], arch: ["Archive", "mute"], edit: ["Edit", "mute"] };

async function activityView() {
  const t = nav; shell("act", "Inventory management", skeleton());
  const all = await db.getActivities(500);
  if (t !== nav) return;
  shell("act", "Inventory management", `
    <div class="crumb">Inventory</div><h1>Activity log</h1><p class="lead">Every change made to your products and stocks.</p>
    <div class="tools"><div class="sbox">${IC.search}<input class="search" id="aq" placeholder="Search product, activity or name" aria-label="Search activity" value="${esc(astate.q)}"></div>
      <select class="sel" id="at" aria-label="Filter by type">
        ${[["", "All activity"], ["in", "Stock in"], ["out", "Stock out"], ["arch", "Archive and restore"], ["edit", "Edits"]].map(([v, n]) => `<option value="${v}" ${astate.type === v ? "selected" : ""}>${n}</option>`).join("")}
      </select></div>
    <div class="box" id="list"></div>`);
  $("#aq").oninput = (e) => { astate.q = e.target.value; astate.page = 1; draw(); };
  $("#at").onchange = (e) => { astate.type = e.target.value; astate.page = 1; draw(); };
  draw();

  function draw() {
    const q = astate.q.trim().toLowerCase();
    const list = all.filter(a => (!astate.type || kindOf(a) === astate.type) && (!q || `${a.product} ${a.activity} ${a.by} ${a.byEmail || ""}`.toLowerCase().includes(q)));
    astate.page = Math.min(astate.page, pageCount(list.length, LOG_PER_PAGE));
    const from = (astate.page - 1) * LOG_PER_PAGE, rows = list.slice(from, from + LOG_PER_PAGE);
    $("#list").innerHTML = `<table><thead><tr><th>Product</th><th>Type</th><th>Activity</th><th>Changed by</th><th>When</th></tr></thead><tbody>
      ${rows.length ? rows.map(a => { const [n, c] = KIND[kindOf(a)]; return `<tr><td>${esc(a.product)}</td><td><span class="badge ${c}" style="margin:0">${n}</span></td><td>${esc(a.activity)}</td><td>${who(a)}</td><td>${when(a.at)}</td></tr>`; }).join("")
        : `<tr><td colspan="5" class="empty">${q || astate.type ? "No activity matches your filters." : "No activity yet."}</td></tr>`}
      </tbody></table>${pagerHtml(list.length, astate.page, LOG_PER_PAGE, "activities")}`;
    bindPager($("#list"), astate.page, (n) => { astate.page = n; draw(); });
  }
}

// Add user (u is null) or edit a user's name and email
function openUser(u, done) {
  const m = modal(`<h3>${u ? "Edit user" : "Add user"}</h3>
    <form novalidate>
      <label for="un">Full name</label><input class="pill" id="un" maxlength="${MAX.name}" value="${u ? esc(u.name) : ""}">
      <label for="ue">Email Address</label><input class="pill" id="ue" type="email" maxlength="${MAX.email}" value="${u ? esc(u.email) : ""}">
      ${u ? "" : `<label for="up">Temporary password</label>${pwField("up", 'autocomplete="new-password"')}
      <label for="ur">Role</label><select class="sel" id="ur"><option>Staff</option><option>Administrator</option></select>`}
      <p class="err" id="uerr" role="alert"></p>
      <div class="btns"><button type="button" class="btn ghost" id="no">Cancel</button><button class="btn" id="yes">${u ? "Save" : "Add"}</button></div>
    </form>`);
  bindEyes(m);
  $("#no", m).onclick = () => m.remove();
  $("form", m).onsubmit = async (e) => {
    e.preventDefault();
    const err = (t) => $("#uerr", m).textContent = t;
    const d = { name: $("#un", m).value.trim(), email: $("#ue", m).value.trim() };
    if (!d.name) return err("Enter a full name.");
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return err("Enter a valid email address.");
    if (!u) {
      d.password = $("#up", m).value; d.role = $("#ur", m).value;
      if (d.password.length < 6) return err("Use a password with at least 6 characters.");
    }
    const sb = $("#yes", m); sb.disabled = true;
    try { await (u ? db.editUser(u.id, d) : db.addUser(d)); m.remove(); toast(u ? "User updated." : "User added."); done(); }
    catch (ex) { sb.disabled = false; err(ex.message); }
  };
}

async function usersView() {
  const t = nav; shell("users", "Inventory management", skeleton());
  const list = await db.getUsers();
  if (t !== nav) return;
  const fmt = (iso) => iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-";
  shell("users", "Inventory management", `
    <div class="crumb">Administration</div>
    <div class="head"><div><h1>Users</h1><p class="lead">Manage who can use InSyst and what they can do.</p></div>
      <button class="btn add" id="adduser">${IC.plus}Add user</button></div>
    <div class="box" style="margin-top:28px"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead><tbody>
      ${list.length ? list.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td>${fmt(u.createdAt)}</td>
        <td><div class="act">${u.id !== user.id ? `<select class="sel role" data-role="${u.id}" aria-label="Role for ${esc(u.name)}"><option ${u.role === "Staff" ? "selected" : ""}>Staff</option><option ${u.role === "Administrator" ? "selected" : ""}>Administrator</option></select><button data-edit="${u.id}">Edit</button><button data-pw="${u.id}">Reset password</button><button class="arch" data-del="${u.id}">Delete</button>` : `<span>Current user</span>`}</div></td></tr>`).join("")
      : `<tr><td colspan="5" class="empty">No users found.</td></tr>`}
    </tbody></table></div>`);
  $("#adduser").onclick = () => openUser(null, usersView);
  document.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => openUser(list.find(x => x.id === +b.dataset.edit), usersView));
  document.querySelectorAll("[data-role]").forEach(s => s.onchange = async () => {
    s.disabled = true;
    try { await db.setRole(+s.dataset.role, s.value); toast("Role updated."); usersView(); }
    catch (ex) { s.disabled = false; toast(ex.message); }
  });
  document.querySelectorAll("[data-pw]").forEach(b => b.onclick = () => {
    const u = list.find(x => x.id === +b.dataset.pw);
    const m = modal(`<h3>Reset password for ${esc(u.name)}</h3><p class="lead">They will be logged out and must use the new password.</p>
      <label for="np">New password</label>${pwField("np", 'autocomplete="new-password"')}
      <label for="np2">Confirm new password</label>${pwField("np2", 'autocomplete="new-password"')}
      <p class="err" id="perr" role="alert"></p>
      <div class="btns"><button class="btn ghost" id="no">Cancel</button><button class="btn" id="yes">Reset</button></div>`);
    bindEyes(m);
    $("#no", m).onclick = () => m.remove();
    $("#yes", m).onclick = async (e) => {
      const pw = $("#np", m).value, err = $("#perr", m);
      if (pw.length < 6) return (err.textContent = "Use at least 6 characters.");
      if (pw !== $("#np2", m).value) return (err.textContent = "The passwords do not match.");
      e.target.disabled = true;
      try { await db.resetPassword(u.id, pw); m.remove(); toast("Password reset."); }
      catch (ex) { e.target.disabled = false; err.textContent = ex.message; }
    };
  });
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    const u = list.find(x => x.id === +b.dataset.del);
    const m = modal(`<h3>Delete ${esc(u.name)}?</h3><p>This removes the account and its active sessions.</p><div class="btns"><button class="btn ghost" id="no">Cancel</button><button class="btn danger" id="yes">Delete</button></div>`);
    $("#no", m).onclick = () => m.remove();
    $("#yes", m).onclick = async (e) => {
      e.target.disabled = true;
      try { await db.deleteUser(u.id); m.remove(); toast("User deleted."); usersView(); }
      catch (ex) { e.target.disabled = false; toast(ex.message); }
    };
  });
}

async function formView(id) {
  const t = nav;
  shell("prod", "Inventory management", skeleton());
  const [p, all] = await Promise.all([id ? db.getProduct(id) : null, db.getProducts()]);
  if (t !== nav) return;
  if (id && !p) { location.hash = "#/products"; return; }
  const cats = [...new Set([...all.map(x => x.category), ...(p ? [p.category] : [])])].sort();
  const NEW = "__new__";
  shell("prod", "Inventory management", `
    <a href="#/products" style="font-size:15px">&lt; back to products</a>
    <h1>${p ? "Edit product" : "Add product"}</h1><p class="lead">${p ? "Update product information and stock levels." : "Create a new product in your inventory."}</p>
    <form id="f" class="formcard" novalidate>
      <h3>Product details</h3><p class="lead">Keep product information and stock quantities up to date.</p>
      <div class="grid2">
        <div><label for="name">Product name</label><input class="pill" id="name" maxlength="${MAX.name}" placeholder="Enter name" value="${p ? esc(p.name) : ""}"><div class="fe" data-f="name"></div></div>
        <div><label for="cat">Category</label><select class="pill" id="cat"><option value="">Select category</option>${cats.map(c => `<option value="${esc(c)}" ${p?.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}<option value="${NEW}">+ Add new category</option></select>
          <input class="pill newcat" id="newcat" maxlength="${MAX.category}" placeholder="Enter new category" aria-label="New category name" hidden><div class="fe" data-f="cat"></div></div>
        <div><label for="price">Price (Peso)</label><input class="pill" id="price" type="number" max="${MAX.price}" min="0" step="0.01" placeholder="Enter price" value="${p ? p.price : ""}"><div class="fe" data-f="price"></div></div>
        <div><label for="qty">Quantity</label><input class="pill" id="qty" type="number" max="${MAX.qty}" min="0" step="1" placeholder="Enter amount" value="${p ? p.qty : ""}"><div class="fe" data-f="qty"></div></div>
      </div>
      <div class="btns"><button type="button" class="btn ghost" id="cancel">Cancel</button><button class="btn" style="min-width:190px">${p ? "Save changes" : "Add"}</button></div>
    </form>`);
  $("#cancel").onclick = () => location.hash = "#/products";
  $("#cat").onchange = () => { const on = $("#cat").value === NEW; $("#newcat").hidden = !on; if (on) $("#newcat").focus(); };
  $("#f").oninput = (e) => {
    const key = e.target.id === "newcat" ? "cat" : e.target.id, msg = $(`[data-f="${key}"]`);
    if (msg) { msg.textContent = ""; $("#" + key).classList.remove("bad"); }
  };
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const category = $("#cat").value === NEW ? $("#newcat").value.trim() : $("#cat").value;
    const v = { name: $("#name").value.trim(), category, price: $("#price").value, qty: $("#qty").value };
    const bad = {};
    if (!v.name) bad.name = "Enter a product name.";
    if (!v.category) bad.cat = "Choose or enter a category.";
    if (v.price === "" || +v.price < 0) bad.price = "Enter a price of 0 or more.";
    if (v.qty === "" || +v.qty < 0 || !Number.isInteger(+v.qty)) bad.qty = "Enter a whole number, 0 or more.";
    if (+v.price > MAX.price) bad.price = "Price can be up to " + MAX.price.toLocaleString("en-US") + ".";
    if (+v.qty > MAX.qty) bad.qty = "Quantity can be up to " + MAX.qty.toLocaleString("en-US") + ".";
    document.querySelectorAll("[data-f]").forEach(d => { d.textContent = bad[d.dataset.f] || ""; $("#" + d.dataset.f).classList.toggle("bad", !!bad[d.dataset.f]); });
    if (Object.keys(bad).length) return;
    const sb = $("#f .btn:not(.ghost)"); sb.disabled = true;
    try {
      await db.saveProduct({ id: p?.id, name: v.name, category: v.category, price: +v.price, qty: +v.qty });
      toast(p ? "Changes saved." : "Product added.");
      state.page = 1;
      location.hash = "#/products";
    } catch (ex) { sb.disabled = false; toast(ex.message); }
  };
}

function profileView() {
  shell("me", "Account", `
    <div class="crumb">Account</div><h1>My profile</h1><p class="lead">Update your name or change your password.</p>
    <form id="f" class="formcard wide" novalidate>
      <div class="grid2">
        <div>
          <h3>Profile details</h3><p class="lead">${esc(user.email)} (${esc(user.role)})</p>
          <label for="name">Full name</label><input class="pill" id="name" autocomplete="name" maxlength="${MAX.name}" value="${esc(user.name)}">
        </div>
        <div>
          <h3>Change password</h3><p class="lead">Leave blank to keep your current one.</p>
          <label for="cur">Current password</label>${pwField("cur", 'autocomplete="current-password"')}
          <label for="new">New password</label>${pwField("new", 'autocomplete="new-password"')}
          <label for="again">Confirm new password</label>${pwField("again", 'autocomplete="new-password"')}
        </div>
      </div>
      <p class="err" id="err" role="alert"></p>
      <div class="btns"><button class="btn">Save changes</button></div>
    </form>`);
  bindEyes($("#f"));
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const err = (m) => $("#err").textContent = m;
    const name = $("#name").value.trim(), cur = $("#cur").value, next = $("#new").value, again = $("#again").value;
    err("");
    if (!name) return err("Enter your full name.");
    if (cur || next || again) {
      if (!cur) return err("Enter your current password.");
      if (next.length < 6) return err("Use a new password with at least 6 characters.");
      if (next !== again) return err("The new passwords do not match.");
    }
    const sb = $("#f .btn"); sb.disabled = true;
    try {
      const d = await db.updateProfile({ name, currentPassword: cur, newPassword: next });
      user = d.user;
      auth.set(user, auth.get().token);
      profileView();
      toast("Profile saved.");
    } catch (ex) { sb.disabled = false; err(ex.message); }
  };
}

async function route() {
  nav++;
  const h = location.hash || "#/login";
  try {
    if (auth.get()?.token) {
      const d = await db.me();
      user = d.user;
      verified = true;
    } else {
      user = null;
      verified = false;
    }
  } catch {
    user = null;
    verified = false;
  }
  if (!verified && h !== "#/login" && h !== "#/register") { location.hash = "#/login"; return; }
  if (verified && (h === "#/login" || h === "#/register")) { location.hash = "#/dashboard"; return; }
  if (h === "#/login") return loginView("login");
  if (h === "#/register") return loginView("register");
  if (h === "#/dashboard") return dashboardView();
  if (h === "#/products" || h === "#/products/low") { state.low = h.endsWith("/low"); state.page = 1; return productsView(); }
  if (h === "#/archived") return isAdmin() ? archivedView() : dashboardView();
  if (h === "#/activity") return activityView();
  if (h === "#/profile") return profileView();
  if (h === "#/users") return isAdmin() ? usersView() : dashboardView();
  if (h === "#/products/new") return formView();
  if (h.startsWith("#/products/edit/")) return formView(decodeURIComponent(h.split("/").pop()));
  location.hash = "#/dashboard";
}

addEventListener("hashchange", route);
route();
addEventListener("unhandledrejection", (e) => toast(e.reason?.message || "Something went wrong."));