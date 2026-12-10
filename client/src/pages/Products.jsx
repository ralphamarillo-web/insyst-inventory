import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { IC } from "../components/Icons";
import Skeleton from "../components/Skeleton";
import Modal from "../components/Modal";
import Pager from "../components/Pager";
import AdjustModal from "../components/AdjustModal";
import { PER_PAGE, isLow, pageCount, peso, units } from "../utils";

const COLS = [["id", "ID"], ["name", "Product"], ["category", "Category"], ["price", "Price"], ["qty", "Quantity"]];

function ArchiveModal({ product, onClose, onDone }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function yes() {
    setBusy(true);
    try {
      await db.archiveProduct(product.id);
      onClose();
      toast(product.name + " archived.");
      await onDone();
    } catch (ex) {
      setBusy(false);
      toast(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>Archive {product.name}?</h3>
      <p>It moves to the Archived page. An administrator can restore it there.</p>
      <div className="btns">
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn danger" disabled={busy} onClick={yes}>Archive</button>
      </div>
    </Modal>
  );
}

export default function Products({ lowOnly = false }) {
  const { toast } = useApp();
  const navigate = useNavigate();
  const [allp, setAllp] = useState(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: "id", dir: 1 });
  const [adjusting, setAdjusting] = useState(null);
  const [archiving, setArchiving] = useState(null);

  const load = () => db.getProducts().then(setAllp);

  useEffect(() => {
    load().catch((ex) => toast(ex.message));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [lowOnly]);

  if (!allp) return <Skeleton />;

  const cats = [...new Set(allp.map((p) => p.category))].sort();
  const catValue = cats.includes(cat) ? cat : "";
  const ql = q.trim().toLowerCase();
  const all = allp
    .filter((p) => (!ql || p.name.toLowerCase().includes(ql) || p.id.toLowerCase().includes(ql)) && (!catValue || p.category === catValue) && (!lowOnly || isLow(p)))
    .sort((a, b) => (typeof a[sort.key] === "number" ? a[sort.key] - b[sort.key] : String(a[sort.key]).localeCompare(String(b[sort.key]))) * sort.dir);
  const curPage = Math.min(page, pageCount(all.length, PER_PAGE));
  const from = (curPage - 1) * PER_PAGE;
  const rows = all.slice(from, from + PER_PAGE);

  return (
    <>
      <div className="crumb">Inventory</div>
      <div className="head">
        <div>
          <h1>Product Management</h1>
          <p className="lead">Search, sort and manage your products.</p>
        </div>
        <Link className="btn add" to="/products/new">{IC.plus}Add product</Link>
      </div>

      <div className="tools">
        <div className="sbox">
          {IC.search}
          <input className="search" placeholder="Search by Product name or ID" aria-label="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className="sel" aria-label="Filter by category" value={catValue} onChange={(e) => { setCat(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        {lowOnly && <button className="chip" onClick={() => navigate("/products")}>Low stock only ✕</button>}
      </div>

      <div className="box">
        <table>
          <thead>
            <tr>
              {COLS.map(([k, n]) => (
                <th key={k} aria-sort={sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
                  <button className="th" onClick={() => setSort(sort.key === k ? { key: k, dir: -sort.dir } : { key: k, dir: 1 })}>
                    {n}{sort.key === k ? (sort.dir > 0 ? " ▲" : " ▼") : ""}
                  </button>
                </th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{peso(p.price)}</td>
                  <td className={isLow(p) ? "low" : ""}>{units(p.qty)}{isLow(p) && <span className="badge">Low</span>}</td>
                  <td>
                    <div className="act">
                      <button onClick={() => setAdjusting(p)}>{IC.adjust}Adjust</button>
                      <button onClick={() => navigate(`/products/edit/${p.id}`)}>Edit</button>
                      <button className="arch" onClick={() => setArchiving(p)}>Archive</button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="empty">
                  {ql || catValue || lowOnly ? "No products match your filters." : "No products yet. Select Add product to create one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager total={all.length} page={curPage} per={PER_PAGE} noun="products" onPage={setPage} />
      </div>

      {adjusting && <AdjustModal product={adjusting} onClose={() => setAdjusting(null)} onDone={load} />}
      {archiving && <ArchiveModal product={archiving} onClose={() => setArchiving(null)} onDone={load} />}
    </>
  );
}