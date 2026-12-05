import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { formatInrPrice } from "../Common/helpers";
import "./Catalogue.css";

export function ProductCard({ product }) {
  const categoryName =
    product.subCategoryId?.name || product.mainCategoryId?.name || "";
  const primaryImage = product.images?.[0] || "/images/products/uv-purifier.svg";

  return (
    <article className="ws-catalogue-card group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:border-sky-300 hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-slate-50"
      >
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-105"
        />
        {product.isFeatured ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-sky-700/95 px-2.5 py-1 text-xs font-semibold text-white shadow-xs">
            <Sparkles className="h-3 w-3" />
            Featured
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          {categoryName ? (
            <span className="truncate rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              {categoryName}
            </span>
          ) : (
            <span />
          )}
          {product.productCode ? (
            <span className="shrink-0 text-xs font-medium text-slate-400">
              {product.productCode}
            </span>
          ) : null}
        </div>

        <Link to={`/products/${product.slug}`} className="group-hover:text-sky-700">
          <h3 className="text-lg font-bold text-slate-900">{product.name}</h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {product.description}
        </p>

        {product.showPrice && product.price !== null && product.price !== undefined ? (
          <p className="mt-3 text-base font-bold text-sky-900">{formatInrPrice(product.price)}</p>
        ) : (
          <p className="mt-3 text-xs font-medium text-slate-500">
            Request tailored quote &amp; site consultation
          </p>
        )}

        <div className="mt-4 flex items-center gap-2.5 pt-2">
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900"
          >
            View Specs
          </Link>
          <Link
            to={`/interested/${product.slug}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
          >
            I&apos;m Interested
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
