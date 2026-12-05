import { Eye, EyeOff, Home, Loader2, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminMainCategoriesUrl,
  AdminMediaUploadUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog } from "../Common/ConfirmDialog";
import { EmptyState } from "../Common/EmptyState";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import "./AdminMainCategories.css";

const EMPTY_FORM = {
  id: "",
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  displayOrder: 0,
  status: "active",
  showOnHomepage: false,
};

export function AdminMainCategories() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMainCategories = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(AdminMainCategoriesUrl);
      setItems(res.data.data || []);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load main categories"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMainCategories();
  }, []);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      displayOrder: items.length + 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setForm({
      id: cat._id,
      name: cat.name,
      slug: cat.slug || "",
      description: cat.description || "",
      imageUrl: cat.imageUrl || "",
      displayOrder: cat.displayOrder ?? 0,
      status: cat.status || "active",
      showOnHomepage: Boolean(cat.showOnHomepage),
    });
    setModalOpen(true);
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", "main-categories");
      const res = await apiClient.post(AdminMediaUploadUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({
        ...prev,
        imageUrl: res.data.data.url,
      }));
      showToast("Main category image uploaded.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Image upload failed"), "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast("Main category name is required.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      displayOrder: Number(form.displayOrder) || 0,
      status: form.status,
      showOnHomepage: Boolean(form.showOnHomepage),
    };

    try {
      if (form.id) {
        await apiClient.put(`${AdminMainCategoriesUrl}/${form.id}`, payload);
        showToast("Main category updated successfully.");
      } else {
        await apiClient.post(AdminMainCategoriesUrl, payload);
        showToast("Main category created successfully.");
      }
      setModalOpen(false);
      await loadMainCategories();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Could not save main category"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    const nextStatus = cat.status === "active" ? "deactive" : "active";
    try {
      await apiClient.patch(`${AdminMainCategoriesUrl}/${cat._id}/status`, {
        status: nextStatus,
      });
      showToast(`"${cat.name}" marked as ${nextStatus}.`);
      await loadMainCategories();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update status"), "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`${AdminMainCategoriesUrl}/${deleteTarget._id}`);
      showToast(`"${deleteTarget.name}" permanently deleted.`);
      setDeleteTarget(null);
      await loadMainCategories();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Could not delete main category"), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Main Categories</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create and manage top-level water solution categories displayed on the homepage and catalogue.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
        >
          <Plus className="h-4 w-4" />
          Add Main Category
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No main categories yet"
          description="Create your first main category (such as Home Water Solutions or Water Softeners)."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Add Main Category
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Main Category</th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Subcategories</th>
                  <th className="px-4 py-3.5">Products</th>
                  <th className="px-4 py-3.5">Homepage</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((cat) => (
                  <tr key={cat._id} className="ws-admin-maincat-row">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {cat.imageUrl ? (
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-400">
                            N/A
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{cat.name}</div>
                          <div className="text-xs text-slate-500">/{cat.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{cat.displayOrder ?? 0}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      {cat.subCategoryCount ?? 0}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      {cat.productCount ?? 0}
                    </td>
                    <td className="px-4 py-3.5">
                      {cat.showOnHomepage ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                          <Home className="h-3 w-3" />
                          Featured
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          cat.status === "active"
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {cat.status === "active" ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Active
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Deactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          title="Edit main category"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                          title="Delete main category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {form.id ? "Edit Main Category" : "New Main Category"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Commercial Solutions"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="auto-generated"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Image URL</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="/images/categories/example.svg or https://..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageFile}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
                  >
                    <option value="active">Active</option>
                    <option value="deactive">Deactive</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.showOnHomepage}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, showOnHomepage: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-sky-600"
                    />
                    Show on Homepage
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {form.id ? "Save Changes" : "Create Main Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Main Category"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? This is blocked if any subcategories or products still reference it.`
            : ""
        }
        confirmLabel="Delete Permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
