const AUTH_KEY = "insyst_auth";

export const auth = {
  get() { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } },
  set(user, token) { localStorage.setItem(AUTH_KEY, JSON.stringify({ user, token })); },
  clear() { localStorage.removeItem(AUTH_KEY); },
};

let onUnauthorized = () => { };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function call(method, url, body) {
  const a = auth.get();
  const headers = { "Content-Type": "application/json" };
  if (a?.token) headers.Authorization = "Bearer " + a.token;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Cannot reach the server. Start it with: npm run dev");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith("/api/login") && !url.startsWith("/api/register")) {
    auth.clear();
    onUnauthorized();
    throw new Error("Please log in again.");
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

const post = (url, body) => call("POST", url, body);

export const db = {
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