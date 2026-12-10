import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { auth, db, setUnauthorizedHandler } from "../api";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const toast = useCallback((text) => setToastMsg({ text, id: Date.now() }), []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    if (!auth.get()?.token) { setReady(true); return; }
    db.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const login = async (email, password) => { const u = await db.login(email, password); setUser(u); return u; };
  const register = async (name, email, password) => { const u = await db.register(name, email, password); setUser(u); return u; };
  const logout = async () => { await db.logout(); setUser(null); };

  return (
    <AppContext.Provider value={{ user, setUser, ready, login, register, logout, toast }}>
      {children}
      {toastMsg && <div className="toast" role="status">{toastMsg.text}</div>}
    </AppContext.Provider>
  );
}