import { Download, Eye, MessageSquarePlus, Phone, RefreshCw, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminLeadsExportUrl,
  AdminLeadsUrl,
  AdminMainCategoriesUrl,
  AdminNotificationsUrl,
  AdminProductsUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { EmptyState } from "../Common/EmptyState";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import { Pagination } from "../Common/Pagination";
import { formatIstDateTime } from "../Common/helpers";
import "./AdminLeads.css";

const LEAD_STATUS_OPTIONS = ["New", "Contacted", "Follow-up", "Converted", "Lost"];

const STATUS_BADGE_CLASS = {
  New: "bg-sky-100 text-sky-800",
  Contacted: "bg-indigo-100 text-indigo-800",
  "Follow-up": "bg-amber-100 text-amber-800",
  Converted: "bg-emerald-100 text-emerald-800",
  Lost: "bg-slate-200 text-slate-700",
};

export function AdminLeads() {
  const { showToast } = useToast();
  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [mainCategories, setMainCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedLead, setSelectedLead] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notesInput, setNotesInput] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const currentFilters = {
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(productId ? { productId } : {}),
    ...(categoryId ? { mainCategoryId: categoryId } : {}),
    status,
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    sort,
    page,
    limit: 20,
  };

  const loadLeads = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(AdminLeadsUrl, { params: currentFilters });
      setLeads(res.data.data || []);
      setMeta(
        res.data.meta ?? {
          total: (res.data.data || []).length,
          page: 1,
          limit: 20,
          totalPages: 1,
        }
      );
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load leads"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      apiClient.get(AdminMainCategoriesUrl),
      apiClient.get(AdminProductsUrl, { params: { limit: 100 } }),
    ])
      .then(([catRes, prodRes]) => {
        setMainCategories(catRes.data.data || []);
        setProducts(prodRes.data.data || []);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadLeads();
  }, [search, productId, categoryId, status, from, to, sort, page]);

  const openLeadDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`${AdminLeadsUrl}/${id}`);
      const lead = res.data.data;
      setSelectedLead(lead);
      setNotesInput(lead.notes || "");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load lead details"), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (leadId, nextStatus) => {
    try {
      const res = await apiClient.patch(`${AdminLeadsUrl}/${leadId}/status`, {
        status: nextStatus,
      });
      const updated = res.data.data;
      showToast(`Lead marked as ${nextStatus}.`);
      setLeads((prev) =>
        prev.map((item) => (item._id === leadId ? { ...item, status: updated.status } : item))
      );
      if (selectedLead?._id === leadId) {
        setSelectedLead((prev) => (prev ? { ...prev, status: updated.status } : prev));
      }
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update status"), "error");
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!selectedLead) return;
    setSavingNotes(true);
    try {
      const res = await apiClient.patch(`${AdminLeadsUrl}/${selectedLead._id}/notes`, {
        notes: notesInput.trim(),
      });
      const updated = res.data.data;
      setSelectedLead((prev) => (prev ? { ...prev, notes: updated.notes } : prev));
      setLeads((prev) =>
        prev.map((item) =>
          item._id === selectedLead._id ? { ...item, notes: updated.notes } : item
        )
      );
      showToast("Notes updated.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update notes"), "error");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRetrySms = async (leadId) => {
    try {
      const res = await apiClient.post(`${AdminNotificationsUrl}/${leadId}/retry`);
      showToast(
        res.data.message || "Retry processed.",
        res.data.data.smsStatus === "sent" ? "success" : "error"
      );
      if (selectedLead?._id === leadId) {
        await openLeadDetail(leadId);
      }
      await loadLeads();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Retry failed"), "error");
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await apiClient.get(AdminLeadsExportUrl, {
        params: currentFilters,
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `water-solutions-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Excel export downloaded.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Excel export failed"), "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Customer Lead Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, follow up on customer enquiries, and export filtered records to Excel.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? "Exporting..." : "Export Filtered to Excel"}
        </button>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, mobile, or product..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by product"
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by main category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Main Categories</option>
          {mainCategories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by lead status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="all">All Statuses</option>
          {LEAD_STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort leads"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>

        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
          <span className="text-xs font-bold text-slate-500 uppercase">From</span>
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <span className="text-xs font-bold text-slate-500 uppercase">To</span>
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-center justify-end lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setProductId("");
              setCategoryId("");
              setStatus("all");
              setFrom("");
              setTo("");
              setSort("newest");
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={7} />
      ) : leads.length === 0 ? (
        <EmptyState
          title="No leads match your filters"
          description="Customer enquiries submitted via the public website or QR code will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="ws-admin-leads-table w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3.5">Customer Name</th>
                <th className="px-4 py-3.5">Mobile Number</th>
                <th className="px-4 py-3.5">Interested Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Source</th>
                <th className="px-4 py-3.5">Enquiry Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => {
                const name = lead.customerName || "Unknown";
                const mobile = lead.customerMobile || "—";
                return (
                  <tr key={lead._id}>
                    <td className="px-4 py-3.5 font-bold text-slate-900">{name}</td>
                    <td className="px-4 py-3.5">
                      <a
                        href={`tel:+91${mobile}`}
                        className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {mobile}
                      </a>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {lead.productNameSnapshot}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{lead.categoryNameSnapshot}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                        {lead.source || "website"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatIstDateTime(lead.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status for ${name}`}
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_BADGE_CLASS[lead.status]}`}
                      >
                        {LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-white text-slate-900">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openLeadDetail(lead._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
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

      {selectedLead || detailLoading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">Lead Details &amp; Follow-up</h2>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading || !selectedLead ? (
              <TableSkeleton rows={4} />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase">Customer</span>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {selectedLead.customerName}
                    </p>
                    <p className="text-sm font-semibold text-sky-700">
                      +91 {selectedLead.customerMobile}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase">
                      Product Interest
                    </span>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {selectedLead.productNameSnapshot}
                    </p>
                    <p className="text-xs text-slate-600">{selectedLead.categoryNameSnapshot}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase">Lead Source &amp; Consent</span>
                    <p className="mt-0.5 text-sm text-slate-800">{selectedLead.source}</p>
                    <p className="mt-1 text-xs text-emerald-700">
                      {selectedLead.consent?.accepted
                        ? `Consent accepted (${formatIstDateTime(selectedLead.consent.acceptedAt)})`
                        : "Consent recorded"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase">Status</span>
                    <select
                      value={selectedLead.status}
                      onChange={(e) => handleStatusChange(selectedLead._id, e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold"
                    >
                      {LEAD_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">Internal Notes</h3>
                  <form onSubmit={handleSaveNotes} className="mt-2 space-y-2">
                    <textarea
                      rows={3}
                      value={notesInput}
                      onChange={(e) => setNotesInput(e.target.value)}
                      placeholder="Log call outcome, site TDS reading, or follow-up reminder..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingNotes}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        <MessageSquarePlus className="h-4 w-4" />
                        {savingNotes ? "Saving..." : "Save Notes"}
                      </button>
                    </div>
                  </form>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">SMS Notification Status</h3>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                          selectedLead.smsStatus === "sent"
                            ? "bg-emerald-100 text-emerald-800"
                            : selectedLead.smsStatus === "failed"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {selectedLead.smsStatus}
                      </span>
                      <span className="ml-2 text-slate-600">
                        Attempts: {selectedLead.smsAttempts || 0}
                      </span>
                      {selectedLead.lastSmsAt ? (
                        <span className="ml-2 text-slate-400">
                          Last: {formatIstDateTime(selectedLead.lastSmsAt)}
                        </span>
                      ) : null}
                      {selectedLead.smsError ? (
                        <p className="mt-1 text-rose-700">{selectedLead.smsError}</p>
                      ) : null}
                    </div>
                    {selectedLead.smsStatus === "failed" ? (
                      <button
                        type="button"
                        onClick={() => handleRetrySms(selectedLead._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry SMS
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
