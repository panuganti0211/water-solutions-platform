import { ArrowRight, CheckCircle2, Info, PhoneCall, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PublicProducts, apiClient } from "../../ApiConfig";
import { ProductCard } from "../Catalogue/ProductCard";
import { BreadcrumbTrail } from "../Category/BreadcrumbTrail";
import { EmptyState } from "../Common/EmptyState";
import { formatInrPrice } from "../Common/helpers";
import "./ProductDetail.css";

export function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError("");
    setActiveImageIndex(0);

    apiClient
      .get(`${PublicProducts}/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        const data = res.data.data;
        setProduct(data.product);
        setBreadcrumbs(data.breadcrumbs);
        setRelatedProducts(data.relatedProducts);
      })
      .catch(() => {
        if (active) setError("Product could not be found or is no longer active.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="aspect-[4/3] animate-pulse rounded-3xl bg-slate-100 lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-6 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Product Unavailable"
          description={error || "Please browse our active catalogue."}
          action={
            <Link
              to="/products"
              className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
            >
              Browse Catalogue
            </Link>
          }
        />
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : ["/images/products/uv-purifier.svg"];
  const activeImage = images[activeImageIndex] || images[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <BreadcrumbTrail items={breadcrumbs} currentLabel={product.name} />

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="ws-product-gallery-stage overflow-hidden rounded-3xl border border-slate-200 p-6">
            <img
              src={activeImage}
              alt={product.name}
              className="aspect-[4/3] w-full object-contain"
            />
          </div>

          {images.length > 1 ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`h-20 w-24 overflow-hidden rounded-xl border-2 bg-slate-50 p-1.5 transition ${
                    idx === activeImageIndex
                      ? "border-sky-600 shadow-xs"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={url}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {product.mainCategoryId?.slug ? (
              <Link
                to={`/category/${product.mainCategoryId.slug}`}
                className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800 hover:bg-sky-100"
              >
                {product.mainCategoryId.name}
              </Link>
            ) : null}
            {product.subCategoryId?.slug ? (
              <Link
                to={`/category/${product.subCategoryId.slug}`}
                className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
              >
                {product.subCategoryId.name}
              </Link>
            ) : null}
            {product.productCode ? (
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                Model Code: {product.productCode}
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-6 rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
            {product.showPrice && product.price !== null && product.price !== undefined ? (
              <div>
                <span className="text-xs font-semibold tracking-wider text-sky-800 uppercase">
                  Configured Price
                </span>
                <p className="mt-0.5 text-2xl font-extrabold text-sky-950">
                  {formatInrPrice(product.price)}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-sm text-sky-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                <div>
                  <span className="font-semibold">Custom Site Consultation &amp; Quotation</span>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Final sizing and pricing depend on source-water hardness/TDS and installation
                    requirements. Submit your interest for a direct callback.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to={`/interested/${product.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 py-4 text-base font-bold text-white shadow-lg shadow-sky-700/20 transition hover:bg-sky-800"
            >
              <PhoneCall className="h-5 w-5" />
              I&apos;m Interested — Request Callback
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>No online payment or cart needed. Direct callback from our water specialist.</span>
          </div>

          {product.description ? (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="text-lg font-bold text-slate-900">Product Overview</h2>
              <p className="mt-2.5 leading-relaxed whitespace-pre-line text-slate-600">
                {product.description}
              </p>
            </div>
          ) : null}

          {product.features && product.features.length > 0 ? (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="text-lg font-bold text-slate-900">Key Features</h2>
              <ul className="mt-3 space-y-2.5">
                {product.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {product.specifications && product.specifications.length > 0 ? (
        <section className="mt-14 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-extrabold text-slate-900">Technical Specifications</h2>
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-slate-200">
                {product.specifications.map((spec, idx) => (
                  <tr
                    key={`${spec.key}-${idx}`}
                    className={idx % 2 === 0 ? "bg-slate-50/70" : "bg-white"}
                  >
                    <th className="w-2/5 px-5 py-3.5 font-semibold text-slate-700">{spec.key}</th>
                    <td className="px-5 py-3.5 text-slate-900">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {relatedProducts.length > 0 ? (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold text-slate-900">Related Products</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
