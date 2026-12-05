import { Filter, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PublicCategories, PublicProducts, apiClient } from "../../ApiConfig";
import { EmptyState } from "../Common/EmptyState";
import { ProductGridSkeleton } from "../Common/LoadingSkeleton";
import { Pagination } from "../Common/Pagination";
import { CategoryTreeNav } from "./CategoryTreeNav";
import { ProductCard } from "./ProductCard";
import "./Catalogue.css";

export function Catalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const selectedCategoryId = searchParams.get("categoryId") || undefined;
  const searchTerm = searchParams.get("search") || "";
  const sortBy = searchParams.get("sort") || "order";
  const page = Number(searchParams.get("page") || 1);
  const [searchInput, setSearchInput] = useState(searchTerm);

  useEffect(() => {
    setSearchInput(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    apiClient
      .get(PublicCategories)
      .then((res) => setCategories(res.data.data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .get(PublicProducts, {
        params: {
          ...(selectedCategoryId ? { categoryId: selectedCategoryId } : {}),
          includeDescendants: true,
          ...(searchTerm ? { search: searchTerm } : {}),
          sort: sortBy,
          page,
          limit: 12,
        },
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.data);
        setMeta(
          res.data.meta ?? {
            total: res.data.data.length,
            page: 1,
            limit: 12,
            totalPages: 1,
          }
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategoryId, searchTerm, sortBy, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || undefined, page: "1" });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-slate-200 pb-6">
        <span className="text-xs font-bold tracking-wider text-sky-700 uppercase">
          Dynamic Product Catalogue
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">All Water Solutions</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Filter across categories, compare technical specifications, and request specialist guidance
          on any model.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name, code, or keyword..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 lg:hidden"
          >
            <Filter className="h-4 w-4" />
            Categories
          </button>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="hidden h-4 w-4 text-slate-500 sm:block" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => updateParams({ sort: e.target.value, page: "1" })}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="order">Recommended Order</option>
              <option value="newest">Newest Added</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className={`lg:col-span-3 ${mobileFilterOpen ? "block" : "hidden lg:block"}`}>
          <CategoryTreeNav
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectAll={() => updateParams({ categoryId: undefined, page: "1" })}
            onSelectCategory={(cat) => updateParams({ categoryId: cat._id, page: "1" })}
          />
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing your search filter or choosing another category."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearchParams({});
                  }}
                  className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination
                meta={meta}
                onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
