import axios from "axios";

export const Base_url = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, "");

// Public API endpoints
export const PublicCategories = `${Base_url}/categories`;
export const PublicMainCategories = `${Base_url}/main-categories`;
export const PublicSubCategories = `${Base_url}/sub-categories`;
export const PublicProducts = `${Base_url}/products`;
export const PublicLeads = `${Base_url}/leads`;
export const PublicWebsiteContent = `${Base_url}/website-content`;

// Admin API endpoints
export const AdminLoginUrl = `${Base_url}/admin/auth/login`;
export const AdminLogoutUrl = `${Base_url}/admin/auth/logout`;
export const AdminProfileUrl = `${Base_url}/admin/auth/me`;
export const AdminPasswordUrl = `${Base_url}/admin/auth/password`;
export const AdminDashboardUrl = `${Base_url}/admin/reports/dashboard`;
export const AdminMainCategoriesUrl = `${Base_url}/admin/main-categories`;
export const AdminSubCategoriesUrl = `${Base_url}/admin/sub-categories`;
export const AdminProductsUrl = `${Base_url}/admin/products`;
export const AdminProductPreviewUrl = `${Base_url}/admin/products/preview`;
export const AdminLeadsUrl = `${Base_url}/admin/leads`;
export const AdminLeadsExportUrl = `${Base_url}/admin/leads/export`;
export const AdminNotificationsUrl = `${Base_url}/admin/notifications`;
export const AdminMediaStatusUrl = `${Base_url}/admin/media/status`;
export const AdminMediaUploadUrl = `${Base_url}/admin/media/upload`;
export const AdminMediaUploadMultipleUrl = `${Base_url}/admin/media/upload-multiple`;
export const AdminWebsiteContentUrl = `${Base_url}/admin/website-content`;
export const AdminSettingsUrl = `${Base_url}/admin/settings`;
export const AdminQrCodesUrl = `${Base_url}/admin/qr-codes`;
export const AdminQrDownloadUrl = `${Base_url}/admin/qr-codes/download`;

const TOKEN_STORAGE_KEY = "ws_admin_token";

export function getStoredAdminToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export const apiClient = axios.create({
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredAdminToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data?.message) return data.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
