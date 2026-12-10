import { useEffect, useState } from "react";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { IC } from "../components/Icons";
import Skeleton from "../components/Skeleton";
import Modal from "../components/Modal";
import PwField from "../components/PwField";
import { MAX } from "../utils";

const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-");

function UserModal({ u, onClose, onDone }) {
  const { toast } = useApp();
  const [name, setName] = useState(u ? u.name : "");
  const [email, setEmail] = useState(u ? u.email : "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Staff");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const d = { name: name.trim(), email: email.trim() };
    if (!d.name) return setErr("Enter a full name.");
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return setErr("Enter a valid email address.");
    if (!u) {
      d.password = password;
      d.role = role;
      if (d.password.length < 6) return setErr("Use a password with at least 6 characters.");
    }
    setBusy(true);
    try {
      await (u ? db.editUser(u.id, d) : db.addUser(d));
      onClose();
      toast(u ? "User updated." : "User added.");
      onDone();
    } catch (ex) {
      setBusy(false);
      setErr(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>{u ? "Edit user" : "Add user"}</h3>
      <form onSubmit={submit} noValidate>
        <label htmlFor="un">Full name</label>
        <input className="pill" id="un" maxLength={MAX.name} value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="ue">Email Address</label>
        <input className="pill" id="ue" type="email" maxLength={MAX.email} value={email} onChange={(e) => setEmail(e.target.value)} />
        {!u && (
          <>
            <label htmlFor="up">Temporary password</label>
            <PwField id="up" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            <label htmlFor="ur">Role</label>
            <select className="sel" id="ur" value={role} onChange={(e) => setRole(e.target.value)}>
              <option>Staff</option>
              <option>Administrator</option>
            </select>
          </>
        )}
        <p className="err" role="alert">{err}</p>
        <div className="btns">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{u ? "Save" : "Add"}</button>
        </div>
      </form>
    </Modal>
  );
}

function ResetModal({ u, onClose }) {
  const { toast } = useApp();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function yes() {
    if (pw.length < 6) return setErr("Use at least 6 characters.");
    if (pw !== pw2) return setErr("The passwords do not match.");
    setBusy(true);
    try {
      await db.resetPassword(u.id, pw);
      onClose();
      toast("Password reset.");
    } catch (ex) {
      setBusy(false);
      setErr(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>Reset password for {u.name}</h3>
      <p className="lead">They will be logged out and must use the new password.</p>
      <label htmlFor="np">New password</label>
      <PwField id="np" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
      <label htmlFor="np2">Confirm new password</label>
      <PwField id="np2" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
      <p className="err" role="alert">{err}</p>
      <div className="btns">
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn" disabled={busy} onClick={yes}>Reset</button>
      </div>
    </Modal>
  );
}

function DeleteModal({ u, onClose, onDone }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function yes() {
    setBusy(true);
    try {
      await db.deleteUser(u.id);
      onClose();
      toast("User deleted.");
      onDone();
    } catch (ex) {
      setBusy(false);
      toast(ex.message);
    }
  }

  return (
    <Modal onClose={onClose}>
      <h3>Delete {u.name}?</h3>
      <p>This removes the account and its active sessions.</p>
      <div className="btns">
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn danger" disabled={busy} onClick={yes}>Delete</button>
      </div>
    </Modal>
  );
}

export default function Users() {
  const { user, toast } = useApp();
  const [list, setList] = useState(null);
  const [modal, setModal] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => db.getUsers().then(setList);

  useEffect(() => {
    load().catch((ex) => toast(ex.message));
  }, []);

  async function changeRole(u, role) {
    setBusyId(u.id);
    try {
      await db.setRole(u.id, role);
      toast("Role updated.");
      await load();
    } catch (ex) {
      toast(ex.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!list) return <Skeleton />;

  const close = () => setModal(null);

  return (
    <>
      <div className="crumb">Administration</div>
      <div className="head">
        <div>
          <h1>Users</h1>
          <p className="lead">Manage who can use InSyst and what they can do.</p>
        </div>
        <button className="btn add" onClick={() => setModal({ type: "add" })}>{IC.plus}Add user</button>
      </div>

      <div className="box" style={{ marginTop: 28 }}>
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {list.length ? (
              list.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{fmt(u.createdAt)}</td>
                  <td>
                    <div className="act">
                      {u.id !== user.id ? (
                        <>
                          <select className="sel role" aria-label={"Role for " + u.name} value={u.role} disabled={busyId === u.id} onChange={(e) => changeRole(u, e.target.value)}>
                            <option>Staff</option>
                            <option>Administrator</option>
                          </select>
                          <button onClick={() => setModal({ type: "edit", u })}>Edit</button>
                          <button onClick={() => setModal({ type: "pw", u })}>Reset password</button>
                          <button className="arch" onClick={() => setModal({ type: "del", u })}>Delete</button>
                        </>
                      ) : (
                        <span>Current user</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="5" className="empty">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal?.type === "add" && <UserModal u={null} onClose={close} onDone={load} />}
      {modal?.type === "edit" && <UserModal u={modal.u} onClose={close} onDone={load} />}
      {modal?.type === "pw" && <ResetModal u={modal.u} onClose={close} />}
      {modal?.type === "del" && <DeleteModal u={modal.u} onClose={close} onDone={load} />}
    </>
  );
}