import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PublicCategories, PublicWebsiteContent, apiClient } from "../../ApiConfig";
import { captureLeadSourceFromUrl } from "../Common/helpers";
import { Footer } from "../Footer/Footer";
import { Header } from "../Header/Header";
import "./PublicLayout.css";

export function PublicLayout() {
  const [content, setContent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    captureLeadSourceFromUrl();
  }, [location.search]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get(PublicWebsiteContent), apiClient.get(PublicCategories)])
      .then(([siteRes, catRes]) => {
        if (!active) return;
        setContent(siteRes.data.data);
        setCategories(catRes.data.data);
      })
      .catch(() => {
        // Pages handle empty/retry states gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="ws-public-shell flex flex-col bg-white text-slate-900">
      <Header
        content={content}
        categories={categories}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />
      <main className="flex-1">
        <Outlet context={{ content, categories }} />
      </main>
      <Footer content={content} categories={categories} />
    </div>
  );
}
