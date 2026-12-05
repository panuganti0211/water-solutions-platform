import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderTree,
  Package,
  PhoneCall,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminDashboardUrl, apiClient, extractApiErrorMessage } from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import { formatIstDateTime } from "../Common/helpers";
import "./AdminDashboard.css";

export function AdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .get(AdminDashboardUrl, { params: { days } })
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) showToast(extractApiErrorMessage(err, "Failed to load dashboard"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, showToast]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
        <TableSkeleton rows={5} />
      </div>
    );
  }

  const summary = data?.summary;
  const maxDailyCount = Math.max(1, ...(data?.enquiriesOverTime.map((d) => d.count) ?? [1]));

  const statCards = [
    {
      label: "Total Products",
      value: summary?.totalProducts ?? 0,
      sub: `${summary?.activeProducts ?? 0} active publicly`,
      icon: Package,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Categories & Subcats",
      value: `${summary?.totalMainCategories ?? 0} / ${summary?.totalSubCategories ?? 0}`,
      sub: `${summary?.activeMainCategories ?? 0} main · ${summary?.activeSubCategories ?? 0} sub active`,
      icon: FolderTree,
      color: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Total Customer Leads",
      value: summary?.totalLeads ?? 0,
      sub: `${summary?.newLeads ?? 0} new awaiting call`,
      icon: Users,
      color: "bg-cyan-50 text-cyan-700",
    },
    {
      label: "Converted Leads",
      value: summary?.convertedLeads ?? 0,
      sub: `${summary?.contactedLeads ?? 0} contacted · ${summary?.lostLeads ?? 0} lost`,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live catalogue and customer lead statistics aggregated from MongoDB.
          </p>
        </div>

        <select
          aria-label="Analytics timeframe"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700"
        >
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  {card.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          { label: "New", value: summary?.newLeads ?? 0, cls: "border-sky-200 bg-sky-50 text-sky-900", icon: UserPlus },
          { label: "Contacted", value: summary?.contactedLeads ?? 0, cls: "border-indigo-200 bg-indigo-50 text-indigo-900", icon: PhoneCall },
          { label: "Follow-up", value: summary?.followUpLeads ?? 0, cls: "border-amber-200 bg-amber-50 text-amber-900", icon: TrendingUp },
          { label: "Converted", value: summary?.convertedLeads ?? 0, cls: "border-emerald-200 bg-emerald-50 text-emerald-900", icon: CheckCircle2 },
          { label: "Lost", value: summary?.lostLeads ?? 0, cls: "border-slate-200 bg-slate-100 text-slate-800", icon: AlertTriangle },
        ].map((item) => (
          <div key={item.label} className={`rounded-2xl border p-4 ${item.cls}`}>
            <span className="text-xs font-bold uppercase">{item.label}</span>
            <p className="mt-1 text-2xl font-extrabold">{item.value}</p>
          </div>
        ))}
      </div>

      {summary && summary.failedSmsCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-950">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <span>
              <strong>{summary.failedSmsCount}</strong> SMS notification attempt(s) failed delivery.
              You can inspect and retry them in Reports &amp; SMS.
            </span>
          </div>
          <Link
            to="/admin/reports"
            className="rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
          >
            View &amp; Retry SMS
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-base font-extrabold text-slate-900">
            Enquiries Over Time (Last {days} Days)
          </h2>
          {data?.enquiriesOverTime.length ? (
            <div className="mt-6 flex h-48 items-end gap-2 overflow-x-auto pb-2">
              {data.enquiriesOverTime.map((point) => {
                const heightPct = Math.max(10, Math.round((point.count / maxDailyCount) * 100));
                return (
                  <div
                    key={point.date}
                    className="flex min-w-[36px] flex-1 flex-col items-center gap-1.5"
                    title={`${point.date}: ${point.count} enquiries`}
                  >
                    <span className="text-xs font-bold text-sky-800">{point.count}</span>
                    <div className="flex h-32 w-full items-end justify-center">
                      <div
                        className="ws-dashboard-bar w-full max-w-[28px] rounded-t-lg bg-sky-600"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">
                      {point.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-8 text-sm text-slate-500">
              No enquiries recorded in this timeframe yet.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-extrabold text-slate-900">Most Interested Products</h2>
          {data?.mostInterestedProducts.length ? (
            <div className="mt-4 space-y-3">
              {data.mostInterestedProducts.map((item, idx) => (
                <div
                  key={`${item._id}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{item.productName}</p>
                    <p className="truncate text-xs text-slate-500">{item.categoryName}</p>
                  </div>
                  <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-sky-800">
                    {item.count} lead{item.count === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-sm text-slate-500">No product interest data yet.</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">Recent Enquiries</h2>
          <Link
            to="/admin/leads"
            className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:text-sky-900"
          >
            Open Lead CRM
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data?.recentEnquiries.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Mobile</th>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentEnquiries.map((lead) => {
                  const name = lead.customerName || lead.customerId?.name || "Unknown";
                  const mobile = lead.customerMobile || lead.customerId?.mobile || "—";
                  return (
                    <tr key={lead._id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900">{name}</td>
                      <td className="py-3 pr-4 text-slate-600">{mobile}</td>
                      <td className="py-3 pr-4 text-slate-800">{lead.productNameSnapshot}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                          {lead.status}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-500">
                        {formatIstDateTime(lead.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No enquiries submitted yet.</p>
        )}
      </div>
    </div>
  );
}
