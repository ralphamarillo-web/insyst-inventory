import { useState } from "react";
import { auth, db } from "../api";
import { useApp } from "../context/AppContext";
import PwField from "../components/PwField";
import { MAX } from "../utils";

export default function Profile() {
  const { user, setUser, toast } = useApp();
  const [name, setName] = useState(user.name);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    const nm = name.trim();
    if (!nm) return setErr("Enter your full name.");
    if (cur || next || again) {
      if (!cur) return setErr("Enter your current password.");
      if (next.length < 6) return setErr("Use a new password with at least 6 characters.");
      if (next !== again) return setErr("The new passwords do not match.");
    }
    setBusy(true);
    try {
      const d = await db.updateProfile({ name: nm, currentPassword: cur, newPassword: next });
      setUser(d.user);
      auth.set(d.user, auth.get().token);
      setName(d.user.name);
      setCur("");
      setNext("");
      setAgain("");
      toast("Profile saved.");
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="crumb">Account</div>
      <h1>My profile</h1>
      <p className="lead">Update your name or change your password.</p>
      <form className="formcard wide" onSubmit={submit} noValidate>
        <div className="grid2">
          <div>
            <h3>Profile details</h3>
            <p className="lead">{user.email} ({user.role})</p>
            <label htmlFor="name">Full name</label>
            <input className="pill" id="name" autoComplete="name" maxLength={MAX.name} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <h3>Change password</h3>
            <p className="lead">Leave blank to keep your current one.</p>
            <label htmlFor="cur">Current password</label>
            <PwField id="cur" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
            <label htmlFor="new">New password</label>
            <PwField id="new" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
            <label htmlFor="again">Confirm new password</label>
            <PwField id="again" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
          </div>
        </div>
        <p className="err" role="alert">{err}</p>
        <div className="btns">
          <button className="btn" disabled={busy}>Save changes</button>
        </div>
      </form>
    </>
  );
}