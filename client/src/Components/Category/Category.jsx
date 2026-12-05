import { ArrowRight, FolderTree, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PublicCategories, PublicProducts, apiClient } from "../../ApiConfig";
import { ProductCard } from "../Catalogue/ProductCard";
import { EmptyState } from "../Common/EmptyState";
import { ProductGridSkeleton } from "../Common/LoadingSkeleton";
import { Pagination } from "../Common/Pagination";
import { BreadcrumbTrail } from "./BreadcrumbTrail";
import "./Category.css";

export function Category() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [children, setChildren] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("order");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
    setSearch("");
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError("");

    apiClient
      .get(`${PublicCategories}/${encodeURIComponent(slug)}`)
      .then(async (catRes) => {
        if (!active) return;
        const catData = catRes.data.data;
        setCategory(catData.category);
        setBreadcrumbs(catData.breadcrumbs);
        setChildren(catData.children);

        const prodRes = await apiClient.get(PublicProducts, {
          params: {
            categoryId: catData.category._id,
            includeDescendants: true,
            ...(search.trim() ? { search: search.trim() } : {}),
            sort,
            page,
            limit: 12,
          },
        });
        if (!active) return;
        setProducts(prodRes.data.data);
        setMeta(prodRes.data.meta ?? { total: prodRes.data.data.length, page: 1, limit: 12, totalPages: 1 });
      })
      .catch(() => {
        if (active) setError("The requested category could not be found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, search, sort, page]);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Category Not Found"
          description={error}
          action={
            <Link
              to="/products"
              className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
            >
              Browse All Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <BreadcrumbTrail items={breadcrumbs} />

      {category ? (
        <div className="ws-category-banner mb-10 flex flex-col justify-between gap-6 rounded-3xl border border-sky-100 p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold text-slate-900">{category.name}</h1>
            {category.description ? (
              <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                {category.description}
              </p>
            ) : null}
          </div>
          {category.imageUrl ? (
            <img
              src={category.imageUrl}
              alt={category.name}
              className="h-28 w-40 shrink-0 rounded-2xl bg-white object-contain p-2 shadow-xs"
            />
          ) : null}
        </div>
      ) : null}

      {children.length > 0 ? (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2">
            <FolderTree className="h-4 w-4 text-sky-700" />
            <h2 className="text-sm font-bold tracking-wider text-slate-800 uppercase">
              Subcategories
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((child) => (
              <Link
                key={child._id}
                to={`/category/${child.slug}`}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-300 hover:shadow-md"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-slate-900 group-hover:text-sky-700">
                    {child.name}
                  </h3>
                  {child.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{child.description}</p>
                  ) : null}
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-sky-700" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter in this category..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm focus:border-sky-600 focus:outline-none"
          />
        </div>

        <select
          aria-label="Sort category products"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700"
        >
          <option value="order">Recommended Order</option>
          <option value="newest">Newest First</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="name_desc">Name: Z to A</option>
        </select>
      </div>

      {loading ? (
        <ProductGridSkeleton count={6} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products in this category yet"
          description="Check back soon or browse our other water solution categories."
          action={
            <Link
              to="/products"
              className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
            >
              View All Products
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
