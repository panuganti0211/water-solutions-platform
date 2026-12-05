import {
  CheckCircle2,
  Download,
  Globe,
  KeyRound,
  MessageSquare,
  Plus,
  QrCode,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminMediaUploadUrl,
  AdminPasswordUrl,
  AdminQrCodesUrl,
  AdminQrDownloadUrl,
  AdminSettingsUrl,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { useToast } from "../../context/ToastContext";
import { TableSkeleton } from "../Common/LoadingSkeleton";
import "./AdminSettings.css";

export function AdminSettings() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("content");
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [qrSourceInput, setQrSourceInput] = useState("printed-qr");
  const [newMobile, setNewMobile] = useState("");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([apiClient.get(AdminSettingsUrl), apiClient.get(AdminQrCodesUrl)])
      .then(([sysRes, qrRes]) => {
        if (!active) return;
        const loaded = sysRes.data.data;
        setSettings(loaded);
        setQrSourceInput(loaded.qrSource || "printed-qr");
        setQrPreview(qrRes.data.data);
      })
      .catch((err) => {
        if (active) showToast(extractApiErrorMessage(err, "Failed to load settings"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const payload = {
        companyName: settings.companyName,
        tagline: settings.tagline,
        logoUrl: settings.logoUrl || "",
        heroBadge: settings.heroBadge,
        heroTitle: settings.heroTitle,
        heroSubtitle: settings.heroSubtitle,
        heroCtaText: settings.heroCtaText,
        heroSecondaryCtaText: settings.heroSecondaryCtaText,
        heroImageUrl: settings.heroImageUrl || "",
        introTitle: settings.introTitle,
        introDescription: settings.introDescription,
        whyChooseUsTitle: settings.whyChooseUsTitle,
        phone: settings.phone,
        email: settings.email,
        address: settings.address,
        businessHours: settings.businessHours,
        footerText: settings.footerText,
        notificationMobiles: settings.notificationMobiles || [],
        smsEnabled: Boolean(settings.smsEnabled),
        publicSiteUrl: settings.publicSiteUrl,
        qrSource: qrSourceInput.trim() || "printed-qr",
      };
      const res = await apiClient.put(AdminSettingsUrl, payload);
      const updated = res.data.data;
      setSettings(updated);
      const qrRes = await apiClient.get(AdminQrCodesUrl, {
        params: { source: updated.qrSource },
      });
      setQrPreview(qrRes.data.data);
      showToast("Settings saved successfully.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to save settings"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImageField = async (fieldName, e) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", "branding");
      const res = await apiClient.post(AdminMediaUploadUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSettings({
        ...settings,
        [fieldName]: res.data.data.url,
      });
      showToast("Image uploaded. Click Save Settings to publish.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Image upload failed"), "error");
    }
  };

  const handleRefreshQrPreview = async () => {
    try {
      const res = await apiClient.get(AdminQrCodesUrl, {
        params: qrSourceInput !== undefined ? { source: qrSourceInput } : undefined,
      });
      setQrPreview(res.data.data);
      showToast("QR code preview updated.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to generate QR code"), "error");
    }
  };

  const handleDownloadQr = async (format) => {
    try {
      const res = await apiClient.get(AdminQrDownloadUrl, {
        params: {
          format,
          ...(qrSourceInput !== undefined ? { source: qrSourceInput } : {}),
        },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `water-solutions-catalogue-qr.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded QR code (${format.toUpperCase()}).`);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "QR download failed"), "error");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.patch(AdminPasswordUrl, { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password updated successfully.");
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Failed to update password"), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return <TableSkeleton rows={7} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Website CMS, SMS &amp; QR Code Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage homepage content, configure entrepreneur SMS notifications, and download your
          general QR code.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "content", label: "Homepage & Content", icon: Globe },
          { key: "sms", label: "SMS & Notification Numbers", icon: MessageSquare },
          { key: "qr", label: "General QR Code", icon: QrCode },
          { key: "security", label: "Admin Security", icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                active
                  ? "bg-sky-700 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "content" ? (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Company Name
              </label>
              <input
                type="text"
                value={settings.companyName || ""}
                onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">Tagline</label>
              <input
                type="text"
                value={settings.tagline || ""}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">Logo URL</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={settings.logoUrl || ""}
                  onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold">
                  <Upload className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImageField("logoUrl", e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Hero Image URL (optional)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={settings.heroImageUrl || ""}
                  onChange={(e) => setSettings({ ...settings, heroImageUrl: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold">
                  <Upload className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImageField("heroImageUrl", e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Hero Badge
              </label>
              <input
                type="text"
                value={settings.heroBadge || ""}
                onChange={(e) => setSettings({ ...settings, heroBadge: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Hero Primary CTA Text
              </label>
              <input
                type="text"
                value={settings.heroCtaText || ""}
                onChange={(e) => setSettings({ ...settings, heroCtaText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">Hero Title</label>
            <input
              type="text"
              value={settings.heroTitle || ""}
              onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={settings.heroSubtitle || ""}
              onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Intro Title
              </label>
              <input
                type="text"
                value={settings.introTitle || ""}
                onChange={(e) => setSettings({ ...settings, introTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Why Choose Us Title
              </label>
              <input
                type="text"
                value={settings.whyChooseUsTitle || ""}
                onChange={(e) => setSettings({ ...settings, whyChooseUsTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Intro Description
            </label>
            <textarea
              rows={2}
              value={settings.introDescription || ""}
              onChange={(e) => setSettings({ ...settings, introDescription: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Contact Phone
              </label>
              <input
                type="text"
                value={settings.phone || ""}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Contact Email
              </label>
              <input
                type="email"
                value={settings.email || ""}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Business Hours
              </label>
              <input
                type="text"
                value={settings.businessHours || ""}
                onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">Address</label>
              <input
                type="text"
                value={settings.address || ""}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">Footer Text</label>
            <textarea
              rows={2}
              value={settings.footerText || ""}
              onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Website Content"}
            </button>
          </div>
        </form>
      ) : null}

      {activeTab === "sms" ? (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sm">
            <div>
              <p className="font-bold text-sky-950">
                MSG91 Gateway Status (Provider: {settings.smsProvider || "msg91"})
              </p>
              <p className="text-xs text-slate-600">
                MSG91 API credentials, sender ID, and DLT template remain configured in server
                environment variables.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                settings.msg91AuthKeyConfigured
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {settings.msg91AuthKeyConfigured
                ? "MSG91_AUTH_KEY Configured"
                : "MSG91_AUTH_KEY Not Set Yet"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Entrepreneur Notification Mobile Numbers (India)
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="tel"
                value={newMobile}
                onChange={(e) => setNewMobile(e.target.value)}
                placeholder="10-digit mobile e.g. 9876543210"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newMobile.trim();
                  if (!trimmed) return;
                  setSettings({
                    ...settings,
                    notificationMobiles: [...(settings.notificationMobiles || []), trimmed],
                  });
                  setNewMobile("");
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Add Number
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(settings.notificationMobiles || []).map((num, idx) => (
                <span
                  key={`${num}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-800"
                >
                  {num}
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        notificationMobiles: (settings.notificationMobiles || []).filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(settings.smsEnabled)}
              onChange={(e) => setSettings({ ...settings, smsEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-sky-700"
            />
            Enable Instant SMS Notification on New Customer Enquiry
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save SMS Settings"}
            </button>
          </div>
        </form>
      ) : null}

      {activeTab === "qr" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <h2 className="text-base font-extrabold text-slate-900">
              Permanent General Catalogue QR
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              One stable QR code points directly to your public homepage so printed brochures and
              storefront standees never break when you update categories or products.
            </p>
            <div className="ws-qr-preview-box mt-5 flex justify-center rounded-2xl border border-slate-200 p-6">
              {qrPreview?.dataUrl ? (
                <img
                  src={qrPreview.dataUrl}
                  alt="General Catalogue QR Code"
                  className="h-64 w-64 rounded-xl bg-white p-2 shadow-sm"
                />
              ) : null}
            </div>
            <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-center font-mono text-xs break-all text-slate-700">
              {qrPreview?.destinationUrl}
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => handleDownloadQr("png")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-800"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => handleDownloadQr("svg")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Download SVG
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
            <h3 className="text-base font-extrabold text-slate-900">
              QR Destination &amp; Source Tracking
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Public Site Base URL
              </label>
              <input
                type="url"
                value={settings.publicSiteUrl || ""}
                onChange={(e) => setSettings({ ...settings, publicSiteUrl: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Source Query Parameter (?source=...)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={qrSourceInput}
                  onChange={(e) => {
                    setQrSourceInput(e.target.value);
                    setSettings({ ...settings, qrSource: e.target.value });
                  }}
                  placeholder="printed-qr"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleRefreshQrPreview}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Update Preview
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                When customers scan this QR code, the platform automatically records{" "}
                <code>source={qrSourceInput || "printed-qr"}</code> on their enquiry.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-800"
            >
              <Save className="h-4 w-4" />
              Save QR Destination Settings
            </button>
          </div>
        </div>
      ) : null}

      {activeTab === "security" ? (
        <form
          onSubmit={handleChangePassword}
          className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-base font-extrabold text-slate-900">Change Admin Password</h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase">
              New Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
