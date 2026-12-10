import { useState } from "react";
import Modal from "./Modal";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { MAX, units } from "../utils";

const REASONS = { 1: ["Restock", "Returned", "Correction"], "-1": ["Sold", "Damaged", "Used", "Correction"] };

export default function AdjustModal({ product, onClose, onDone }) {
  const { toast } = useApp();
  const [mode, setMode] = useState(1);
  const [amt, setAmt] = useState("1");
  const [why, setWhy] = useState(REASONS[1][0]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const n = +amt;
  const next = product.qty + mode * (Number.isInteger(n) ? n : 0);

  function pick(m) {
    setMode(m);
    setWhy(REASONS[m][0]);
    setErr("");
  }

  async function save() {
    if (!Number.isInteger(n) || n < 1) return setErr("Enter a whole number of 1 or more.");
    if (mode < 0 && n > product.qty) return setErr("You only have " + units(product.qty) + " to remove.");
    if (mode > 0 && product.qty + n > MAX.qty) return setErr("Quantity can be up to " + MAX.qty.toLocaleString("en-US") + ".");
    setBusy(true);
    try {
      await db.adjustProduct(product.id, mode * n, why);
      onClose();
      toast("Stock updated.");
      onDone();
    } catch (ex) {
      setBusy(false);
      setErr(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>Adjust stock</h3>
      <p className="lead">{product.name}. Now: {units(product.qty)}</p>
      <div className="seg">
        <button type="button" className={mode === 1 ? "on" : ""} onClick={() => pick(1)}>Add stock</button>
        <button type="button" className={mode === -1 ? "on" : ""} onClick={() => pick(-1)}>Remove stock</button>
      </div>
      <label htmlFor="amt">Amount</label>
      <input className="pill" id="amt" type="number" max={MAX.qty} min="1" step="1" value={amt} onChange={(e) => { setAmt(e.target.value); setErr(""); }} />
      <label htmlFor="why">Reason</label>
      <select className="sel" id="why" value={why} onChange={(e) => setWhy(e.target.value)}>
        {REASONS[mode].map((r) => <option key={r}>{r}</option>)}
      </select>
      <p className="note">New quantity: {units(next)}</p>
      <p className="err" role="alert">{err}</p>
      <div className="btns">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn" disabled={busy} onClick={save}>Save</button>
      </div>
    </Modal>
  );
}