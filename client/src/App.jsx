import { HashRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import ProductForm from "./pages/ProductForm";
import Archived from "./pages/Archived";
import Activity from "./pages/Activity";
import Users from "./pages/Users";
import Profile from "./pages/Profile";

function RequireAuth() {
  const { user, ready } = useApp();
  if (!ready) return null;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

function RequireAdmin() {
  const { user } = useApp();
  return user.role === "Administrator" ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function GuestOnly({ children }) {
  const { user, ready } = useApp();
  if (!ready) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><Login startAsRegister /></GuestOnly>} />
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/low" element={<Products lowOnly />} />
            <Route path="/products/new" element={<ProductForm />} />
            <Route path="/products/edit/:id" element={<ProductForm />} />
            <Route element={<RequireAdmin />}>
              <Route path="/archived" element={<Archived />} />
              <Route path="/users" element={<Users />} />
            </Route>
            <Route path="/activity" element={<Activity />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}