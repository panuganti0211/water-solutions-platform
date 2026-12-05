import { ChevronDown, Clock, Droplets, Mail, Menu, Phone, Search, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Header.css";

export function Header({
  content,
  categories,
  mobileMenuOpen,
  setMobileMenuOpen,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleHeaderSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  };

  const companyName = content?.companyName || "Water Solutions";

  return (
    <>
      <div className="ws-header-top-strip border-b border-sky-900/10 px-4 py-2 text-xs text-sky-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            {content?.phone ? (
              <a
                href={`tel:${content.phone}`}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Phone className="h-3.5 w-3.5 text-sky-300" />
                <span>{content.phone}</span>
              </a>
            ) : null}
            {content?.email ? (
              <a
                href={`mailto:${content.email}`}
                className="hidden items-center gap-1.5 hover:text-white sm:inline-flex"
              >
                <Mail className="h-3.5 w-3.5 text-sky-300" />
                <span>{content.email}</span>
              </a>
            ) : null}
          </div>
          <div className="flex items-center gap-4">
            {content?.businessHours ? (
              <span className="hidden items-center gap-1.5 text-sky-200 md:inline-flex">
                <Clock className="h-3.5 w-3.5 text-sky-300" />
                {content.businessHours}
              </span>
            ) : null}
            <Link
              to="/admin/login"
              className="text-sky-200 underline-offset-2 hover:text-white hover:underline"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            {content?.logoUrl ? (
              <img
                src={content.logoUrl}
                alt={companyName}
                className="h-10 w-10 rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-700 text-white shadow-sm">
                <Droplets className="h-6 w-6" />
              </div>
            )}
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900">
                {companyName}
              </span>
              {content?.tagline ? (
                <span className="hidden text-xs text-slate-500 sm:block">{content.tagline}</span>
              ) : null}
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            <Link
              to="/"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800"
            >
              Home
            </Link>
            <Link
              to="/products"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800"
            >
              All Products
            </Link>

            {categories.slice(0, 4).map((cat) => {
              const hasChildren = Boolean(cat.children && cat.children.length > 0);
              return (
                <div key={cat._id} className="group relative">
                  <Link
                    to={`/category/${cat.slug}`}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800"
                  >
                    <span>{cat.name}</span>
                    {hasChildren ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : null}
                  </Link>
                  {hasChildren ? (
                    <div className="invisible absolute top-full left-0 z-50 w-64 pt-1.5 opacity-0 transition group-hover:visible group-hover:opacity-100">
                      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                        {cat.children.map((child) => (
                          <Link
                            key={child._id}
                            to={`/category/${child.slug}`}
                            className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800"
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <form onSubmit={handleHeaderSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none lg:w-56"
              />
            </form>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <form onSubmit={handleHeaderSearch} className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search purifiers, softeners, ionizers..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm"
              />
            </form>
            <div className="space-y-1">
              <Link
                to="/"
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-sky-50"
              >
                Home
              </Link>
              <Link
                to="/products"
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-sky-50"
              >
                All Products
              </Link>
              {categories.map((cat) => (
                <div key={cat._id} className="space-y-1">
                  <Link
                    to={`/category/${cat.slug}`}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-sky-50"
                  >
                    {cat.name}
                  </Link>
                  {cat.children?.map((child) => (
                    <Link
                      key={child._id}
                      to={`/category/${child.slug}`}
                      className="block rounded-xl py-1.5 pr-3 pl-7 text-sm text-slate-600 hover:bg-sky-50"
                    >
                      {child.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
