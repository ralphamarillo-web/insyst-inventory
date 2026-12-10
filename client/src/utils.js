export const MAX = { name: 60, category: 40, email: 100, password: 100, price: 1000000, qty: 100000 };
export const DEFAULT_LOW = 10, PER_PAGE = 5, LOG_PER_PAGE = 10;

export const peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
export const units = (n) => `${n} unit${n === 1 ? "" : "s"}`;
export const isLow = (p) => p.qty <= DEFAULT_LOW;
export const pageCount = (n, per) => Math.max(1, Math.ceil(n / per));

export function when(iso) {
  const d = new Date(iso), t = new Date();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(t) - day(d)) / 864e5);
  if (diff <= 0) return "Today, " + time;
  if (diff === 1) return "Yesterday, " + time;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " + time;
}