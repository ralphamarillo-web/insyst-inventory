import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { IC } from "../components/Icons";
import Skeleton from "../components/Skeleton";
import AdjustModal from "../components/AdjustModal";
import Who from "../components/Who";
import { DEFAULT_LOW, isLow, peso, units, when } from "../utils";

export default function Dashboard() {
  const { user, toast } = useApp();
  const [data, setData] = useState(null);
  const [adjusting, setAdjusting] = useState(null);

  const load = () => Promise.all([db.getProducts(), db.getActivities(5)]).then(([prods, acts]) => setData({ prods, acts }));

  useEffect(() => {
    load().catch((ex) => toast(ex.message));
  }, []);

  if (!data) return <Skeleton />;

  const { prods, acts } = data;
  const total = prods.reduce((s, p) => s + p.qty, 0);
  const value = prods.reduce((s, p) => s + p.price * p.qty, 0);
  const low = prods.filter(isLow).sort((a, b) => a.qty - b.qty);
  const cats = Object.values(
    prods.reduce((a, p) => {
      (a[p.category] ||= { name: p.category, qty: 0, n: 0 });
      a[p.category].qty += p.qty;
      a[p.category].n++;
      return a;
    }, {})
  ).sort((a, b) => b.qty - a.qty);
  const max = Math.max(1, ...cats.map((c) => c.qty));
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <>
      <div className="head">
        <div>
          <div className="crumb">Overview</div>
          <h1>Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="lead">Here's what's happening with your inventory today.</p>
        </div>
        <div className="date">{today}</div>
      </div>

      <div className="stats">
        <Link className="stat" to="/products">
          <div className="ic-chip">{IC.box}</div><span>Total products</span><b>{prods.length}</b><span>Products in your inventory</span>
        </Link>
        <Link className="stat" to="/products">
          <div className="ic-chip">{IC.layers}</div><span>Available stocks</span><b>{total.toLocaleString()}</b><span>Total units in hand</span>
        </Link>
        <Link className={"stat" + (low.length ? " warn" : "")} to="/products/low">
          <div className="ic-chip">{IC.alert}</div><span>Low-stock items</span><b>{low.length}</b><span>{DEFAULT_LOW} units or fewer</span>
        </Link>
        <Link className="stat" to="/products">
          <div className="ic-chip">{IC.peso}</div><span>Inventory value</span><b>{peso(value)}</b><span>Price times quantity</span>
        </Link>
      </div>

      <div className="cols">
        <section className="panel">
          <h2 className="sec">Needs restocking</h2>
          {low.length ? (
            low.slice(0, 5).map((p) => (
              <div className="lrow" key={p.id}>
                <div>{p.name}<small>{units(p.qty)} left</small></div>
                <button className="btn sm" onClick={() => setAdjusting(p)}>Restock</button>
              </div>
            ))
          ) : (
            <p className="empty">All products are well stocked.</p>
          )}
          {low.length > 5 && <Link className="more" to="/products/low">View all {low.length} low-stock items</Link>}
        </section>
        <section className="panel">
          <h2 className="sec">Stock by category</h2>
          {cats.length ? (
            cats.map((c) => (
              <div className="lrow col" key={c.name}>
                <div className="cat"><span>{c.name}</span><small>{units(c.qty)}</small></div>
                <div className="bar"><span style={{ width: Math.round((c.qty / max) * 100) + "%" }}></span></div>
              </div>
            ))
          ) : (
            <p className="empty">No products yet.</p>
          )}
        </section>
      </div>

      <div className="head">
        <div>
          <h2 className="sec">Recent inventory activities</h2>
          <p className="lead">The latest changes in your products and stocks</p>
        </div>
        <Link to="/activity">View all</Link>
      </div>
      <div className="box">
        <table>
          <thead>
            <tr><th>Product</th><th>Activity</th><th>Changed by</th><th>When</th></tr>
          </thead>
          <tbody>
            {acts.length ? (
              acts.map((a, i) => (
                <tr key={i}>
                  <td>{a.product}</td><td>{a.activity}</td><td><Who a={a} /></td><td>{when(a.at)}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="4" className="empty">No activity yet. Add a product to get started.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {adjusting && <AdjustModal product={adjusting} onClose={() => setAdjusting(null)} onDone={load} />}
    </>
  );
}