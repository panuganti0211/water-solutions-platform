import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminMainCategories } from "./Components/AdminMainCategories/AdminMainCategories";
import { AdminSubCategories } from "./Components/AdminSubCategories/AdminSubCategories";
import { AdminDashboard } from "./Components/AdminDashboard/AdminDashboard";
import { AdminLayout } from "./Components/AdminLayout/AdminLayout";
import { AdminLeads } from "./Components/AdminLeads/AdminLeads";
import { AdminLogin } from "./Components/AdminLogin/AdminLogin";
import { AdminProducts } from "./Components/AdminProducts/AdminProducts";
import { AdminReports } from "./Components/AdminReports/AdminReports";
import { AdminSettings } from "./Components/AdminSettings/AdminSettings";
import { Catalogue } from "./Components/Catalogue/Catalogue";
import { Category } from "./Components/Category/Category";
import { ProtectedRoute } from "./Components/Common/ProtectedRoute";
import { Enquiry } from "./Components/Enquiry/Enquiry";
import { Home } from "./Components/Home/Home";
import { ProductDetail } from "./Components/ProductDetail/ProductDetail";
import { PublicLayout } from "./Components/PublicLayout/PublicLayout";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Discovery & Enquiry Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Catalogue />} />
        <Route path="/category/:slug" element={<Category />} />
        <Route path="/products/:slug" element={<ProductDetail />} />
        <Route path="/interested/:productSlug" element={<Enquiry />} />
      </Route>

      {/* Admin Authentication */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected Admin Dashboard & CMS */}
      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="main-categories" element={<AdminMainCategories />} />
          <Route path="sub-categories" element={<AdminSubCategories />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="leads" element={<AdminLeads />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
