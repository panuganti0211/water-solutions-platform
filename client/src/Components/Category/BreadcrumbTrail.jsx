import { ChevronRight, Home } from "lucide-react";
import { Link } from "react-router-dom";

export function BreadcrumbTrail({ items, currentLabel }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-slate-500"
    >
      <Link to="/" className="inline-flex items-center gap-1 hover:text-sky-700">
        <Home className="h-3.5 w-3.5" />
        <span>Home</span>
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
      <Link to="/products" className="hover:text-sky-700">
        Catalogue
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1 && !currentLabel;
        return (
          <span key={item._id} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            {isLast ? (
              <span className="font-semibold text-slate-900">{item.name}</span>
            ) : (
              <Link to={`/category/${item.slug}`} className="hover:text-sky-700">
                {item.name}
              </Link>
            )}
          </span>
        );
      })}
      {currentLabel ? (
        <span className="inline-flex items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-semibold text-slate-900">{currentLabel}</span>
        </span>
      ) : null}
    </nav>
  );
}
