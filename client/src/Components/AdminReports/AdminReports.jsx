import { Download, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminLeadsExportUrl,
  AdminNotificationsUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { EmptyState } from "../Common/EmptyState";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import { Pagination } from "../Common/Pagination";
import { formatIstDateTime } from "../Common/helpers";
import "./AdminReports.css";

export function AdminReports() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(AdminNotificationsUrl, {
        params: { status: statusFilter, page, limit: 20 },
      });
      setLogs(res.data.data || []);
      setMeta(
        res.data.meta ?? {
          total: (res.data.data || []).length,
          page: 1,
          limit: 20,
          totalPages: 1,
        }
      );
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to load SMS logs"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [statusFilter, page]);

  const handleRetry = async (id) => {
    setRetryingId(id);
    try {
      const res = await apiClient.post(`${AdminNotificationsUrl}/${id}/retry`);
      showToast(
        res.data.message || "Retry attempted.",
        res.data.data.smsStatus === "sent" ? "success" : "error"
      );
      await loadLogs();
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to retry SMS"), "error");
    } finally {
      setRetryingId(null);
    }
  };

  const handleExportAll = async () => {
    try {
      const res = await apiClient.get(AdminLeadsExportUrl, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `water-solutions-all-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Excel report downloaded.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Export failed"), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Reports &amp; SMS Delivery Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Audit entrepreneur SMS notifications, retry failed deliveries, and export lead reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAll}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          <Download className="h-4 w-4" />
          Export All Leads (.xlsx)
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <span className="text-xs font-bold text-slate-600 uppercase">Delivery Status</span>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="all">All Logs</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
          <option value="skipped">Skipped</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No SMS notification logs yet"
          description="Notification attempts are recorded here whenever a customer submits an enquiry."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="ws-admin-reports-table w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3.5">Customer &amp; Product</th>
                <th className="px-4 py-3.5">Customer Mobile</th>
                <th className="px-4 py-3.5">SMS Status</th>
                <th className="px-4 py-3.5">Attempts</th>
                <th className="px-4 py-3.5">Last Attempt</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900">{log.customerName || "Customer"}</p>
                    <p className="text-xs text-slate-500">{log.productNameSnapshot || "—"}</p>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-slate-700">
                    {log.customerMobile || "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        log.smsStatus === "sent"
                          ? "bg-emerald-100 text-emerald-800"
                          : log.smsStatus === "failed"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {log.smsStatus}
                    </span>
                    {log.smsError ? (
                      <p className="mt-1 max-w-xs text-xs text-rose-600">{log.smsError}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">{log.smsAttempts ?? 0}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-500">
                    {formatIstDateTime(log.lastSmsAt || log.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {log.smsStatus === "failed" ? (
                      <button
                        type="button"
                        disabled={retryingId === log._id}
                        onClick={() => handleRetry(log._id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {retryingId === log._id ? "Retrying..." : "Retry"}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 pb-4">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
