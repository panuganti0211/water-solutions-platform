import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminMainCategoriesUrl,
  AdminMediaUploadMultipleUrl,
  AdminProductsUrl,
  AdminSubCategoriesUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog } from "../Common/ConfirmDialog";
import { EmptyState } from "../Common/EmptyState";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import { Pagination } from "../Common/Pagination";
import { formatInrPrice } from "../Common/helpers";
import "./AdminProducts.css";

export function AdminProducts() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [mainCategories, setMainCategories] = useState([]);
  const [filterSubCategories, setFilterSubCategories] = useState([]);
  const [formSubCategories, setFormSubCategories] = useState([]);
  const [loadingSubCats, setLoadingSubCats] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterMainId, setFilterMainId] = useState("");
  const [filterSubId, setFilterSubId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newFeature, setNewFeature] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    productCode: "",
    mainCategoryId: "",
    subCategoryId: "",
    description: "",
    images: [],
    specifications: [{ key: "", value: "" }],
    features: [],
    price: "",
    showPrice: false,
    isFeatured: false,
    status: "active",
    displayOrder: 0,
  });

  useEffect(() => {
    apiClient
      .get(AdminMainCategoriesUrl)
      .then((res) => setMainCategories(res.data.data || []))
      .catch(() => setMainCategories([]));
  }, []);

  useEffect(() => {
    if (!filterMainId) {
      setFilterSubCategories([]);
      return;
    }
    apiClient
      .get(AdminSubCategoriesUrl, { params: { mainCategoryId: filterMainId } })
      .then((res) => setFilterSubCategories(res.data.data || []))
      .catch(() => setFilterSubCategories([]));
  }, [filterMainId]);

  const loadSubCategoriesForForm = async (selectedMainId) => {
    if (!selectedMainId) {
      setFormSubCategories([]);
      return [];
    }
    setLoadingSubCats(true);
    try {
      const res = await apiClient.get(AdminSubCategoriesUrl, {
        params: { mainCategoryId: selectedMainId },
      });
      const list = res.data.data || [];
      setFormSubCategories(list);
      return list;
    } catch {
      setFormSubCategories([]);
      return [];
    } finally {
      setLoadingSubCats(false);
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(AdminProductsUrl, {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(filterMainId ? { mainCategoryId: filterMainId } : {}),
          ...(filterSubId ? { subCategoryId: filterSubId } : {}),
          status: statusFilter,
          page,
          limit: 15,
        },
      });
      setProducts(res.data.data || []);
      setMeta(
        res.data.meta ?? {
          total: (res.data.data || []).length,
          page: 1,
          limit: 15,
          totalPages: 1,
        }
      );
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load products"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [search, filterMainId, filterSubId, statusFilter, page]);

  const openCreateModal = async () => {
    const initialMainId = mainCategories[0]?._id || "";
    const subs = initialMainId ? await loadSubCategoriesForForm(initialMainId) : [];

    setForm({
      name: "",
      slug: "",
      productCode: "",
      mainCategoryId: initialMainId,
      subCategoryId: subs[0]?._id || "",
      description: "",
      images: [],
      specifications: [{ key: "Capacity", value: "" }],
      features: [],
      price: "",
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 0,
    });
    setNewImageUrl("");
    setNewFeature("");
    setModalOpen(true);
  };

  const openEditModal = async (product) => {
    const mainId =
      typeof product.mainCategoryId === "object" && product.mainCategoryId !== null
        ? product.mainCategoryId._id
        : product.mainCategoryId || "";
    const subId =
      typeof product.subCategoryId === "object" && product.subCategoryId !== null
        ? product.subCategoryId._id
        : product.subCategoryId || "";

    await loadSubCategoriesForForm(mainId);

    setForm({
      id: product._id,
      name: product.name,
      slug: product.slug || "",
      productCode: product.productCode || "",
      mainCategoryId: mainId,
      subCategoryId: subId,
      description: product.description || "",
      images: [...(product.images || [])],
      specifications:
        product.specifications && product.specifications.length > 0
          ? product.specifications.map((s) => ({ key: s.key, value: s.value }))
          : [{ key: "", value: "" }],
      features: [...(product.features || [])],
      price: product.price !== null && product.price !== undefined ? String(product.price) : "",
      showPrice: Boolean(product.showPrice),
      isFeatured: Boolean(product.isFeatured),
      status: product.status || "active",
      displayOrder: product.displayOrder ?? 0,
    });
    setNewImageUrl("");
    setNewFeature("");
    setModalOpen(true);
  };

  const handleMainCategoryChange = async (newMainId) => {
    setForm((prev) => ({
      ...prev,
      mainCategoryId: newMainId,
      subCategoryId: "",
    }));
    await loadSubCategoriesForForm(newMainId);
  };

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImages(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("images", file));
      formData.append("folder", "products");
      const res = await apiClient.post(AdminMediaUploadMultipleUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const uploaded = res.data.data || [];
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded.map((item) => item.url)],
      }));
      showToast(`Uploaded ${uploaded.length} image(s).`);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Image upload failed"), "error");
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
    }));
    setNewImageUrl("");
  };

  const moveImage = (index, delta) => {
    const swap = index + delta;
    if (swap < 0 || swap >= form.images.length) return;
    const next = [...form.images];
    const [item] = next.splice(index, 1);
    next.splice(swap, 0, item);
    setForm((prev) => ({
      ...prev,
      images: next,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.mainCategoryId || !form.subCategoryId) {
      showToast("Product name, Main Category, and Subcategory are required.", "error");
      return;
    }

    const cleanSpecs = form.specifications
      .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
      .filter((s) => s.key && s.value);

    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      productCode: form.productCode.trim(),
      mainCategoryId: form.mainCategoryId,
      subCategoryId: form.subCategoryId,
      description: form.description.trim(),
      images: form.images.map((u) => String(u).trim()).filter(Boolean),
      specifications: cleanSpecs,
      features: form.features.map((f) => f.trim()).filter(Boolean),
      price: String(form.price).trim() ? Number(form.price) : null,
      showPrice: Boolean(form.showPrice),
      isFeatured: Boolean(form.isFeatured),
      status: form.status,
      displayOrder: Number(form.displayOrder) || 0,
    };

    setSaving(true);
    try {
      if (form.id) {
        await apiClient.put(`${AdminProductsUrl}/${form.id}`, payload);
        showToast("Product updated successfully.");
      } else {
        await apiClient.post(AdminProductsUrl, payload);
        showToast("Product created successfully.");
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to save product"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (product) => {
    const nextStatus = product.status === "active" ? "deactive" : "active";
    try {
      await apiClient.patch(`${AdminProductsUrl}/${product._id}/status`, {
        status: nextStatus,
      });
      showToast(`"${product.name}" marked as ${nextStatus}.`);
      await loadProducts();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update product status"), "error");
    }
  };

  const handleToggleFeatured = async (product) => {
    try {
      await apiClient.put(`${AdminProductsUrl}/${product._id}`, {
        isFeatured: !product.isFeatured,
      });
      showToast(`Updated featured flag for "${product.name}".`);
      await loadProducts();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update product"), "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`${AdminProductsUrl}/${deleteTarget._id}`);
      showToast(`"${deleteTarget.name}" permanently deleted.`);
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to delete product"), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Product Catalogue CMS</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage products across Main Categories and Subcategories with dynamic images and
            specifications.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-800"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products or codes..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          value={filterMainId}
          onChange={(e) => {
            setFilterMainId(e.target.value);
            setFilterSubId("");
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Main Categories</option>
          {mainCategories.map((mc) => (
            <option key={mc._id} value={mc._id}>
              {mc.name}
            </option>
          ))}
        </select>

        <select
          value={filterSubId}
          disabled={!filterMainId}
          onChange={(e) => {
            setFilterSubId(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-400"
        >
          <option value="">All Subcategories</option>
          {filterSubCategories.map((sc) => (
            <option key={sc._id} value={sc._id}>
              {sc.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="deactive">Deactive Only</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try adjusting your filters or create a new product."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Create First Product
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="ws-admin-products-table w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Main Category / Subcategory</th>
                <th className="px-4 py-3.5">Specs</th>
                <th className="px-4 py-3.5">Price Visibility</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => {
                const mainName = product.mainCategoryId?.name || "—";
                const subName = product.subCategoryId?.name || "—";
                const thumbUrl = product.images?.[0] || "/images/products/uv-purifier.svg";

                return (
                  <tr key={product._id}>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={thumbUrl}
                          alt={product.name}
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{product.name}</p>
                          <p className="text-xs text-slate-500">
                            {product.productCode || `/${product.slug}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-bold text-slate-900">{mainName}</div>
                      <div className="text-xs text-slate-500">{subName}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {product.specifications?.length ?? 0} specs · {product.features?.length ?? 0}{" "}
                      features
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {product.price !== null && product.price !== undefined ? (
                        <div>
                          <span className="font-bold text-slate-900">
                            {formatInrPrice(product.price)}
                          </span>
                          <span
                            className={`ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              product.showPrice
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {product.showPrice ? "Public" : "Hidden"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Enquiry quote</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(product)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            product.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {product.status === "active" ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {product.status === "active" ? "Active" : "Deactive"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(product)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            product.isFeatured
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          {product.isFeatured ? "Featured" : "Standard"}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                          title="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="px-4 pb-4">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {form.id ? `Edit ${form.name}` : "Create New Product"}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="product-main-category"
                    className="block text-xs font-bold text-slate-700 uppercase"
                  >
                    Main Category *
                  </label>
                  <select
                    id="product-main-category"
                    required
                    value={form.mainCategoryId}
                    onChange={(e) => handleMainCategoryChange(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Main Category</option>
                    {mainCategories.map((mc) => (
                      <option key={mc._id} value={mc._id}>
                        {mc.name} {mc.status === "deactive" ? "(Deactive)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="product-sub-category"
                    className="block text-xs font-bold text-slate-700 uppercase"
                  >
                    Subcategory *
                  </label>
                  <select
                    id="product-sub-category"
                    required
                    disabled={!form.mainCategoryId || loadingSubCats}
                    value={form.subCategoryId}
                    onChange={(e) => setForm((f) => ({ ...f, subCategoryId: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  >
                    <option value="">
                      {loadingSubCats
                        ? "Loading subcategories..."
                        : form.mainCategoryId
                          ? "Select Subcategory"
                          : "Select Main Category first"}
                    </option>
                    {formSubCategories.map((sc) => (
                      <option key={sc._id} value={sc._id}>
                        {sc.name} {sc.status === "deactive" ? "(Deactive)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Product Code
                  </label>
                  <input
                    type="text"
                    value={form.productCode}
                    onChange={(e) => setForm((f) => ({ ...f, productCode: e.target.value }))}
                    placeholder="e.g. WS-AS2"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="auto-generated"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="active">Active (Published)</option>
                    <option value="deactive">Deactive (Hidden from website)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 uppercase">
                    Product Images (Upload or URL)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-800">
                    {uploadingImages ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Images
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Or paste image URL (https://... or /images/...)"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Add URL
                  </button>
                </div>

                {form.images.length > 0 ? (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.images.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="rounded-xl border border-slate-200 bg-white p-2">
                        <img src={url} alt={form.name} className="h-20 w-full rounded-lg object-contain" />
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded border border-slate-200 p-1 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            className="rounded border border-slate-200 p-1 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="rounded border border-rose-200 p-1 text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase">
                    Dynamic Specifications (Arbitrary Key-Value Fields)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        specifications: [...prev.specifications, { key: "", value: "" }],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-bold text-sky-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Spec
                  </button>
                </div>
                <div className="space-y-2">
                  {form.specifications.map((spec, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Field (e.g. Resin Volume)"
                        value={spec.key}
                        onChange={(e) => {
                          const next = [...form.specifications];
                          next[idx] = { ...next[idx], key: e.target.value };
                          setForm((f) => ({ ...f, specifications: next }));
                        }}
                        className="w-2/5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. 25 Litres)"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...form.specifications];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setForm((f) => ({ ...f, specifications: next }));
                        }}
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            specifications: f.specifications.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded-xl border border-rose-200 bg-white px-2.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="block text-xs font-bold text-slate-800 uppercase">
                  Product Features
                </span>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    placeholder="Add feature highlight..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFeature.trim()) return;
                      setForm((f) => ({ ...f, features: [...f.features, newFeature.trim()] }));
                      setNewFeature("");
                    }}
                    className="rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Add
                  </button>
                </div>
                {form.features.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {form.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        <span>{feat}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              features: f.features.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Optional Price (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder="Leave blank if quote only"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.showPrice}
                    onChange={(e) => setForm((f) => ({ ...f, showPrice: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-sky-700"
                  />
                  Show Price Publicly
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-sky-700"
                  />
                  Featured on Homepage
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-sky-700 px-5 py-2 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50"
                >
                  {saving ? "Saving..." : form.id ? "Update Product" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {previewOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
                Public Page Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              {form.images[0] ? (
                <img
                  src={form.images[0]}
                  alt={form.name}
                  className="mx-auto h-56 rounded-2xl bg-slate-50 object-contain p-4"
                />
              ) : null}
              <h3 className="text-2xl font-extrabold text-slate-900">
                {form.name || "Untitled Product"}
              </h3>
              {form.showPrice && form.price ? (
                <p className="text-xl font-extrabold text-sky-800">
                  {formatInrPrice(Number(form.price))}
                </p>
              ) : (
                <p className="text-xs font-medium text-slate-500">
                  Price hidden publicly — customers will request a quote via enquiry.
                </p>
              )}
              <p className="text-sm whitespace-pre-line text-slate-700">{form.description}</p>
              {form.specifications.filter((s) => s.key && s.value).length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <tbody className="divide-y divide-slate-200">
                      {form.specifications
                        .filter((s) => s.key && s.value)
                        .map((s, idx) => (
                          <tr key={idx}>
                            <th className="bg-slate-50 px-3 py-2 font-semibold">{s.key}</th>
                            <td className="px-3 py-2">{s.value}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Permanently delete "${deleteTarget?.name ?? ""}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
