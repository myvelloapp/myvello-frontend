import axios from "axios";
import { clearAllQuickCaches } from "@/lib/quickSync";

function normalizeLocalBackendUrl(url: string): string {
  // php artisan serve binds IPv4 127.0.0.1:8000 only; bypass Windows ::1 IPv6 connect refusal delay
  return url.replace(/^http:\/\/localhost:8000(?=\/|$)/i, "http://127.0.0.1:8000");
}

const BACKEND_BASE_URL = normalizeLocalBackendUrl(
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000"
);
const API_BASE_URL = normalizeLocalBackendUrl(
  process.env.NEXT_PUBLIC_API_URL || `${BACKEND_BASE_URL}/api/v1`
);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Accept": "application/json",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
  withCredentials: true,
});

// Automatically attach Bearer token and CSRF token if present
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("myvello_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Global response interceptor to handle unauthenticated sessions (e.g. copied links in new browsers, expired tokens)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      clearAllQuickCaches();
      localStorage.removeItem("myvello_token");
      localStorage.removeItem("myvello_user");
      document.cookie = "myvello_token=; path=/; max-age=0; SameSite=Lax";

      const pathname = window.location.pathname;
      const isPublicPath = [
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
        "/auth",
        "/shared-document",
        "/shared-vehicle",
        "/pricing",
        "/privacy",
        "/terms",
        "/install",
      ].some(
        (p) => pathname === p || pathname.startsWith(`${p}/`)
      );

      if (!isPublicPath && pathname !== "/") {
        const fullTarget = `${pathname}${window.location.search || ""}`;
        window.location.href = `/login?redirect=${encodeURIComponent(fullTarget)}`;
      }
    }

    if (
      error.response?.status === 403 &&
      error.response?.data?.code === "PLAN_LIMIT_REACHED" &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(
        new CustomEvent("myvello:plan_limit_reached", {
          detail: {
            message: error.response.data.message,
            module: error.response.data.module,
            quota_mode: error.response.data.quota_mode,
            used: error.response.data.used,
            limit: error.response.data.limit,
            resets_at: error.response.data.resets_at,
            plan_id: error.response.data.plan_id,
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

/**
 * Initializes CSRF protection cookie via Laravel Sanctum
 */
export async function getCsrfCookie(): Promise<void> {
  await axios.get(`${BACKEND_BASE_URL}/sanctum/csrf-cookie`, {
    withCredentials: true,
  });
}

/**
 * Health check helper for backend API
 */
export interface SystemHealthResponse {
  status: "ok" | "degraded";
  app: string;
  version: string;
  environment: string;
  timestamp: string;
  timezone: string;
  database: {
    status: string;
    connection: string;
    error: string | null;
  };
}

export async function checkBackendHealth(): Promise<SystemHealthResponse> {
  const response = await apiClient.get<SystemHealthResponse>("/health");
  return response.data;
}

export default apiClient;
