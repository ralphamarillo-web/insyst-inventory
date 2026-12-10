import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { IC } from "./Icons";

export default function Layout() {
  const { user, logout } = useApp();
  const { pathname } = useLocation();
  const admin = user.role === "Administrator";
  const title = pathname.startsWith("/profile") ? "Account" : "Inventory management";
  const nav = ({ isActive }) => "nav" + (isActive ? " on" : "");

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><img src="/images/logo.png" alt="" /><span>InSyst.</span></div>
        <h4>Workspace</h4>
        <NavLink className={nav} to="/dashboard">{IC.grid}Dashboard</NavLink>
        <NavLink className={nav} to="/products">{IC.box}Products</NavLink>
        {admin && <NavLink className={nav} to="/archived">{IC.archive}Archived</NavLink>}
        <NavLink className={nav} to="/activity">{IC.clock}Activity log</NavLink>
        {admin && <NavLink className={nav} to="/users">{IC.users}Users</NavLink>}
        <NavLink className={nav} to="/profile">{IC.user}My profile</NavLink>
        <div className="foot">
          <b>Office Supplies</b>
          <small>Small business workspace</small>
          <button className="link serif" onClick={logout}>{IC.out}Log out</button>
        </div>
      </aside>
      <div>
        <header className="top">
          <h3>{title}</h3>
          <div className="who">{user.name}<span>{user.role}</span></div>
        </header>
        <main className="main"><Outlet /></main>
      </div>
    </div>
  );
}