import { ArrowRight, CheckCircle2, Droplets, Mail, MapPin, Phone, QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  PublicCategories,
  PublicProducts,
  PublicWebsiteContent,
  apiClient,
} from "../../ApiConfig";
import { ProductCard } from "../Catalogue/ProductCard";
import { DynamicIcon } from "../Common/DynamicIcon";
import { ProductGridSkeleton } from "../Common/LoadingSkeleton";
import "./Home.css";

export function Home() {
  const outletCtx = useOutletContext();
  const [content, setContent] = useState(outletCtx?.content ?? null);
  const [homepageCategories, setHomepageCategories] = useState([]);
  const [categoryTree, setCategoryTree] = useState(outletCtx?.categories ?? []);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (outletCtx?.content) setContent(outletCtx.content);
    if (outletCtx?.categories?.length) setCategoryTree(outletCtx.categories);
  }, [outletCtx]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiClient.get(PublicWebsiteContent),
      apiClient.get(PublicCategories, { params: { homepage: "true" } }),
      apiClient.get(PublicCategories),
      apiClient.get(PublicProducts, { params: { featured: "true", limit: 6 } }),
    ])
      .then(([siteRes, homeCatsRes, treeRes, featuredRes]) => {
        if (!active) return;
        setContent(siteRes.data.data);
        setHomepageCategories(homeCatsRes.data.data);
        setCategoryTree(treeRes.data.data);
        setFeaturedProducts(featuredRes.data.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const findTreeNode = (id, nodes) => {
    for (const node of nodes) {
      if (node._id === id) return node;
      if (node.children?.length) {
        const found = findTreeNode(id, node.children);
        if (found) return found;
      }
    }
    return undefined;
  };

  return (
    <div>
      <section className="ws-home-hero relative overflow-hidden text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            {content?.heroBadge ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-sky-100 backdrop-blur-xs">
                <Droplets className="h-3.5 w-3.5 text-sky-300" />
                {content.heroBadge}
              </span>
            ) : null}

            <h1 className="mt-5 text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-5xl">
              {content?.heroTitle ||
                "Intelligent Water Purification, Softening & Alkaline Ionization"}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-sky-100/90 sm:text-lg">
              {content?.heroSubtitle ||
                "Browse our complete range of home water purifiers, automatic whole-house water softeners, and alkaline water ionizers."}
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-sky-900 shadow-lg transition hover:bg-sky-50"
              >
                {content?.heroCtaText || "Explore Products"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-300/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                {content?.heroSecondaryCtaText || "Browse Categories"}
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            {content?.heroImageUrl ? (
              <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-md">
                <img
                  src={content.heroImageUrl}
                  alt={content.companyName}
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <span className="text-sm font-bold text-sky-100">How It Works</span>
                  <QrCode className="h-5 w-5 text-sky-300" />
                </div>
                <ul className="mt-5 space-y-4 text-sm text-sky-50">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                    <span>Explore dynamically organized water-treatment categories &amp; models</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                    <span>Compare verified capacities, filtration stages &amp; specifications</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                    <span>Tap &ldquo;I&apos;m Interested&rdquo; for a direct callback from our water specialist</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="ice-gradient border-b border-slate-100 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {content?.introTitle || "Water Treatment Tailored to Your Source Water"}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {content?.introDescription ||
                "Explore dependable purification, softening, and alkaline ionization systems."}
            </p>
          </div>

          {content?.highlights?.length ? (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {content.highlights.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <DynamicIcon name={item.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section id="categories" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-wider text-sky-700 uppercase">
                Product Categories
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Explore Solutions by Category
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-900"
            >
              View Full Catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : homepageCategories.length === 0 ? (
            <p className="mt-8 text-sm text-slate-500">
              No homepage categories configured yet. Browse all products to explore the catalogue.
            </p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {homepageCategories.map((cat) => {
                const treeMatch = findTreeNode(cat._id, categoryTree);
                const subcats = treeMatch?.children ?? [];
                return (
                  <div
                    key={cat._id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
                  >
                    <Link
                      to={`/category/${cat.slug}`}
                      className="block aspect-[16/10] overflow-hidden bg-sky-50/70"
                    >
                      <img
                        src={cat.imageUrl || "/images/categories/home-water-solutions.svg"}
                        alt={cat.name}
                        className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-105"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                          <DynamicIcon name={cat.icon || "Droplets"} className="h-4 w-4" />
                        </div>
                        <Link to={`/category/${cat.slug}`}>
                          <h3 className="text-xl font-bold text-slate-900 group-hover:text-sky-700">
                            {cat.name}
                          </h3>
                        </Link>
                      </div>

                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                        {cat.description}
                      </p>

                      {subcats.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {subcats.map((sub) => (
                            <Link
                              key={sub._id}
                              to={`/category/${sub.slug}`}
                              className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      ) : null}

                      <Link
                        to={`/category/${cat.slug}`}
                        className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-900"
                      >
                        Explore {cat.name}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="border-y border-slate-100 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-wider text-sky-700 uppercase">
                Customer Favorites
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Featured Water Solutions
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-900"
            >
              See All Models
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8">
            {loading ? (
              <ProductGridSkeleton count={6} />
            ) : featuredProducts.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featuredProducts.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No featured products selected yet. Visit the catalogue to see all active products.
              </p>
            )}
          </div>
        </div>
      </section>

      {content?.whyChooseUs?.length ? (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold tracking-wider text-sky-700 uppercase">
                Trusted Advisory
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {content.whyChooseUsTitle || "Why Homeowners & Facilities Choose Us"}
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {content.whyChooseUs.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-700 text-white">
                    <DynamicIcon name={item.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {content && (content.phone || content.email || content.address) ? (
        <section className="pb-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="water-gradient flex flex-col justify-between gap-8 rounded-3xl p-8 text-white shadow-xl lg:flex-row lg:items-center lg:p-12">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold sm:text-3xl">
                  Need help choosing the right capacity or technology?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-sky-100 sm:text-base">
                  Browse any product and click &ldquo;I&apos;m Interested&rdquo; to request a
                  callback, or reach us directly using the details below.
                </p>
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:min-w-[360px]">
                {content.phone ? (
                  <a
                    href={`tel:${content.phone}`}
                    className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 hover:bg-white/15"
                  >
                    <Phone className="h-5 w-5 text-sky-300" />
                    <div>
                      <span className="block text-xs text-sky-200">Call Us</span>
                      <span className="font-semibold">{content.phone}</span>
                    </div>
                  </a>
                ) : null}
                {content.email ? (
                  <a
                    href={`mailto:${content.email}`}
                    className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 hover:bg-white/15"
                  >
                    <Mail className="h-5 w-5 text-sky-300" />
                    <div className="min-w-0">
                      <span className="block text-xs text-sky-200">Email</span>
                      <span className="block truncate font-semibold">{content.email}</span>
                    </div>
                  </a>
                ) : null}
                {content.address ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 sm:col-span-2">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
                    <div>
                      <span className="block text-xs text-sky-200">Visit / Service Center</span>
                      <span className="font-medium">{content.address}</span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
