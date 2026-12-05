import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminMainCategoriesUrl,
  AdminMediaUploadUrl,
  AdminSubCategoriesUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog } from "../Common/ConfirmDialog";
import { EmptyState } from "../Common/EmptyState";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import "./AdminSubCategories.css";

const EMPTY_FORM = {
  id: "",
  name: "",
  slug: "",
  description: "",
  mainCategoryId: "",
  imageUrl: "",
  displayOrder: 0,
  status: "active",
};

export function AdminSubCategories() {
  const { showToast } = useToast();
  const [mainCategories, setMainCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [filterMainId, setFilterMainId] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (selectedMainId = filterMainId) => {
    setLoading(true);
    try {
      const [mainRes, subRes] = await Promise.all([
        apiClient.get(AdminMainCategoriesUrl),
        apiClient.get(AdminSubCategoriesUrl, {
          params: selectedMainId ? { mainCategoryId: selectedMainId } : undefined,
        }),
      ]);
      setMainCategories(mainRes.data.data || []);
      setSubCategories(subRes.data.data || []);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load subcategories"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filterMainId);
  }, [filterMainId]);

  const openCreateModal = () => {
    const defaultMainId = filterMainId || mainCategories[0]?._id || "";
    setForm({
      ...EMPTY_FORM,
      mainCategoryId: defaultMainId,
      displayOrder:
        subCategories.filter(
          (s) => (s.mainCategoryId?._id || s.mainCategoryId) === defaultMainId
        ).length + 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (sub) => {
    setForm({
      id: sub._id,
      name: sub.name,
      slug: sub.slug || "",
      description: sub.description || "",
      mainCategoryId: sub.mainCategoryId?._id || sub.mainCategoryId || "",
      imageUrl: sub.imageUrl || "",
      displayOrder: sub.displayOrder ?? 0,
      status: sub.status || "active",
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
      formData.append("folder", "sub-categories");
      const res = await apiClient.post(AdminMediaUploadUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({
        ...prev,
        imageUrl: res.data.data.url,
      }));
      showToast("Subcategory image uploaded.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Image upload failed"), "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast("Subcategory name is required.", "error");
      return;
    }
    if (!form.mainCategoryId) {
      showToast("Please select a Main Category.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      description: form.description.trim(),
      mainCategoryId: form.mainCategoryId,
      imageUrl: form.imageUrl.trim(),
      displayOrder: Number(form.displayOrder) || 0,
      status: form.status,
    };

    try {
      if (form.id) {
        await apiClient.put(`${AdminSubCategoriesUrl}/${form.id}`, payload);
        showToast("Subcategory updated successfully.");
      } else {
        await apiClient.post(AdminSubCategoriesUrl, payload);
        showToast("Subcategory created successfully.");
      }
      setModalOpen(false);
      await loadData(filterMainId);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Could not save subcategory"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (sub) => {
    const nextStatus = sub.status === "active" ? "deactive" : "active";
    try {
      await apiClient.patch(`${AdminSubCategoriesUrl}/${sub._id}/status`, {
        status: nextStatus,
      });
      showToast(`"${sub.name}" marked as ${nextStatus}.`);
      await loadData(filterMainId);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update status"), "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`${AdminSubCategoriesUrl}/${deleteTarget._id}`);
      showToast(`"${deleteTarget.name}" permanently deleted.`);
      setDeleteTarget(null);
      await loadData(filterMainId);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Could not delete subcategory"), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Subcategories</h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize subcategories under each Main Category for clearer product discovery.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={mainCategories.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Subcategory
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="filter-main-cat" className="text-sm font-semibold text-slate-700">
          Filter by Main Category:
        </label>
        <select
          id="filter-main-cat"
          value={filterMainId}
          onChange={(e) => setFilterMainId(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-600"
        >
          <option value="">All Main Categories</option>
          {mainCategories.map((mc) => (
            <option key={mc._id} value={mc._id}>
              {mc.name} {mc.status === "deactive" ? "(Deactive)" : ""}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : subCategories.length === 0 ? (
        <EmptyState
          title="No subcategories found"
          description={
            mainCategories.length === 0
              ? "Please create a Main Category before adding subcategories."
              : "Add a subcategory and assign it to a Main Category."
          }
          action={
            mainCategories.length > 0 ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Add Subcategory
              </button>
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Subcategory</th>
                  <th className="px-4 py-3.5">Main Category</th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Products</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subCategories.map((sub) => (
                  <tr key={sub._id} className="ws-admin-subcat-row">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {sub.imageUrl ? (
                          <img
                            src={sub.imageUrl}
                            alt={sub.name}
                            className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-400">
                            N/A
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{sub.name}</div>
                          <div className="text-xs text-slate-500">/{sub.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                        {sub.mainCategoryId?.name || "Unlinked"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{sub.displayOrder ?? 0}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      {sub.productCount ?? 0}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(sub)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          sub.status === "active"
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {sub.status === "active" ? (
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
                          onClick={() => openEditModal(sub)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          title="Edit subcategory"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sub)}
                          className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                          title="Delete subcategory"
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
                {form.id ? "Edit Subcategory" : "New Subcategory"}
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
                <label className="block text-sm font-semibold text-slate-700">
                  Main Category *
                </label>
                <select
                  required
                  value={form.mainCategoryId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mainCategoryId: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-sky-600"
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
                <label className="block text-sm font-semibold text-slate-700">
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Industrial RO Plants"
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
                  {form.id ? "Save Changes" : "Create Subcategory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Subcategory"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? This is blocked if any products still belong to it.`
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
