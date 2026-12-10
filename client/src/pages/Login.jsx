import { useState } from "react";
import { useApp } from "../context/AppContext";
import { MAX } from "../utils";

export default function Login({ startAsRegister = false }) {
  const { login, register, toast } = useApp();
  const [reg, setReg] = useState(startAsRegister);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const em = email.trim(), nm = name.trim();
    if (reg && !nm) return setErr("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(em)) return setErr("Enter a valid email address.");
    if (!pw || (reg && pw.length < 6)) return setErr(reg ? "Use a password with at least 6 characters." : "Enter your password.");
    setBusy(true);
    setErr("");
    try {
      if (reg) await register(nm, em, pw);
      else await login(em, pw);
    } catch (ex) {
      setErr(ex.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="login-l">
        <div className="brand"><img src="/images/logo.png" alt="" /><span>InSyst.</span></div>
        <div className="tag">
          <small>SMALL BUSINESS SIMPLIFIED</small>
          <h2>Less guesswork.<br />More in stock.</h2>
        </div>
        <p>Your inventory, all in one place</p>
      </section>
      <section className="login-r">
        <form onSubmit={submit} noValidate>
          <p className="hi">{reg ? "Get started" : "Welcome back"}</p>
          <h1>{reg ? "Create your InSyst account" : "Log in to InSyst"}</h1>
          <p className="sub">{reg ? "Enter your details to set up access." : "Enter your information to access your inventory system."}</p>
          {reg && (
            <>
              <label htmlFor="name">Full name</label>
              <input className="pill" id="name" autoComplete="name" maxLength={MAX.name} value={name} onChange={(e) => setName(e.target.value)} />
            </>
          )}
          <label htmlFor="email">Email Address</label>
          <input className="pill" id="email" type="email" maxLength={MAX.email} autoComplete="username" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="pw">Password</label>
          <div className="field">
            <input className="pill" id="pw" type={show ? "text" : "password"} maxLength={MAX.password} autoComplete={reg ? "new-password" : "current-password"} placeholder="••••••••" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
          {!reg && (
            <button type="button" className="link dark" onClick={() => toast("Password reset isn't set up yet. Ask your administrator.")}>
              Forgot password
            </button>
          )}
          <p className="err" role="alert">{err}</p>
          <button className="btn wide" disabled={busy}>{reg ? "Create account" : "Log in"}</button>
          <p style={{ margin: "18px 0 0" }}>
            <button type="button" className="link" onClick={() => { setReg(!reg); setErr(""); }}>{reg ? "Back to log in" : "Register"}</button>
          </p>
        </form>
      </section>
    </div>
  );
}