import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import Skeleton from "../components/Skeleton";
import { MAX } from "../utils";

const NEW = "__new__";
const BLANK = { name: "", category: "", newcat: "", price: "", qty: "" };

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useApp();
  const [info, setInfo] = useState(null);
  const [f, setF] = useState(BLANK);
  const [bad, setBad] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInfo(null);
    Promise.all([id ? db.getProduct(id) : null, db.getProducts()])
      .then(([p, all]) => {
        const cats = [...new Set([...all.map((x) => x.category), ...(p ? [p.category] : [])])].sort();
        setF(p ? { name: p.name, category: p.category, newcat: "", price: String(p.price), qty: String(p.qty) } : BLANK);
        setBad({});
        setInfo({ p, cats });
      })
      .catch((ex) => {
        toast(ex.message);
        navigate("/products", { replace: true });
      });
  }, [id]);

  if (!info) return <Skeleton />;
  const { p, cats } = info;

  const set = (key) => (e) => {
    setF({ ...f, [key]: e.target.value });
    setBad({ ...bad, [key === "newcat" ? "category" : key]: "" });
  };

  async function submit(e) {
    e.preventDefault();
    const category = f.category === NEW ? f.newcat.trim() : f.category;
    const v = { name: f.name.trim(), category, price: f.price, qty: f.qty };
    const b = {};
    if (!v.name) b.name = "Enter a product name.";
    if (!v.category) b.category = "Choose or enter a category.";
    if (v.price === "" || +v.price < 0) b.price = "Enter a price of 0 or more.";
    if (v.qty === "" || +v.qty < 0 || !Number.isInteger(+v.qty)) b.qty = "Enter a whole number, 0 or more.";
    if (+v.price > MAX.price) b.price = "Price can be up to " + MAX.price.toLocaleString("en-US") + ".";
    if (+v.qty > MAX.qty) b.qty = "Quantity can be up to " + MAX.qty.toLocaleString("en-US") + ".";
    setBad(b);
    if (Object.keys(b).length) return;
    setBusy(true);
    try {
      await db.saveProduct({ id: p?.id, name: v.name, category: v.category, price: +v.price, qty: +v.qty });
      toast(p ? "Changes saved." : "Product added.");
      navigate("/products");
    } catch (ex) {
      setBusy(false);
      toast(ex.message);
    }
  }

  return (
    <>
      <Link to="/products" style={{ fontSize: 15 }}>&lt; back to products</Link>
      <h1>{p ? "Edit product" : "Add product"}</h1>
      <p className="lead">{p ? "Update product information and stock levels." : "Create a new product in your inventory."}</p>
      <form className="formcard" onSubmit={submit} noValidate>
        <h3>Product details</h3>
        <p className="lead">Keep product information and stock quantities up to date.</p>
        <div className="grid2">
          <div>
            <label htmlFor="name">Product name</label>
            <input className={"pill" + (bad.name ? " bad" : "")} id="name" maxLength={MAX.name} placeholder="Enter name" value={f.name} onChange={set("name")} />
            <div className="fe">{bad.name}</div>
          </div>
          <div>
            <label htmlFor="cat">Category</label>
            <select className={"pill" + (bad.category ? " bad" : "")} id="cat" value={f.category} onChange={set("category")}>
              <option value="">Select category</option>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value={NEW}>+ Add new category</option>
            </select>
            {f.category === NEW && (
              <input className="pill newcat" maxLength={MAX.category} placeholder="Enter new category" aria-label="New category name" value={f.newcat} onChange={set("newcat")} autoFocus />
            )}
            <div className="fe">{bad.category}</div>
          </div>
          <div>
            <label htmlFor="price">Price (Peso)</label>
            <input className={"pill" + (bad.price ? " bad" : "")} id="price" type="number" max={MAX.price} min="0" step="0.01" placeholder="Enter price" value={f.price} onChange={set("price")} />
            <div className="fe">{bad.price}</div>
          </div>
          <div>
            <label htmlFor="qty">Quantity</label>
            <input className={"pill" + (bad.qty ? " bad" : "")} id="qty" type="number" max={MAX.qty} min="0" step="1" placeholder="Enter amount" value={f.qty} onChange={set("qty")} />
            <div className="fe">{bad.qty}</div>
          </div>
        </div>
        <div className="btns">
          <button type="button" className="btn ghost" onClick={() => navigate("/products")}>Cancel</button>
          <button className="btn" style={{ minWidth: 190 }} disabled={busy}>{p ? "Save changes" : "Add"}</button>
        </div>
      </form>
    </>
  );
}