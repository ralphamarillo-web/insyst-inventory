import { useEffect, useState } from "react";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { IC } from "../components/Icons";
import Skeleton from "../components/Skeleton";
import Modal from "../components/Modal";
import { peso, units } from "../utils";

function DeleteModal({ product, onClose, onDone }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function yes() {
    setBusy(true);
    try {
      await db.deleteProduct(product.id);
      onClose();
      toast(product.name + " deleted.");
      await onDone();
    } catch (ex) {
      setBusy(false);
      toast(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>Delete {product.name} permanently?</h3>
      <p>This removes the product from the database. It cannot be undone.</p>
      <div className="btns">
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn danger" disabled={busy} onClick={yes}>Delete</button>
      </div>
    </Modal>
  );
}

export default function Archived() {
  const { toast } = useApp();
  const [items, setItems] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => db.getProducts(true).then(setItems);

  useEffect(() => {
    load().catch((ex) => toast(ex.message));
  }, []);

  async function restore(p) {
    setBusyId(p.id);
    try {
      await db.restoreProduct(p.id);
      toast("Product restored.");
      await load();
    } catch (ex) {
      toast(ex.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!items) return <Skeleton />;

  return (
    <>
      <div className="crumb">Inventory</div>
      <h1>Archived products</h1>
      <p className="lead">Restore a product to put it back in your inventory, or delete it permanently.</p>
      <div className="box" style={{ marginTop: 28 }}>
        <table>
          <thead>
            <tr><th>ID</th><th>Product</th><th>Category</th><th>Price</th><th>Quantity</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {items.length ? (
              items.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{peso(p.price)}</td>
                  <td>{units(p.qty)}</td>
                  <td>
                    <div className="act">
                      <button disabled={busyId === p.id} onClick={() => restore(p)}>{IC.undo} Restore</button>
                      <button className="arch" onClick={() => setDeleting(p)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="6" className="empty">No archived products.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {deleting && <DeleteModal product={deleting} onClose={() => setDeleting(null)} onDone={load} />}
    </>
  );
}