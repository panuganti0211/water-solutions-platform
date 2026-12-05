export function formatInrPrice(amount) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIstDateTime(isoDate) {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatIstDate(isoDate) {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const SOURCE_KEY = "ws_lead_source";
const CAMPAIGN_KEY = "ws_lead_campaign";

export function captureLeadSourceFromUrl() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const source = params.get("source");
  const campaign = params.get("campaign") || params.get("utm_campaign");

  if (source && source.trim()) {
    sessionStorage.setItem(SOURCE_KEY, source.trim().slice(0, 80));
  }
  if (campaign && campaign.trim()) {
    sessionStorage.setItem(CAMPAIGN_KEY, campaign.trim().slice(0, 120));
  }
}

export function getCapturedLeadSource() {
  if (typeof window === "undefined") {
    return { source: "website" };
  }
  const source = sessionStorage.getItem(SOURCE_KEY) || "website";
  const sourceCampaign = sessionStorage.getItem(CAMPAIGN_KEY) || undefined;
  return { source, sourceCampaign };
}
