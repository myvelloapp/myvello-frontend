import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";

export interface AdminOverviewData {
  users: {
    total: number;
    today: number;
    last_7_days: number;
    last_30_days: number;
    suspended: number;
  };
  revenue?: {
    mrr: number;
    total_revenue: number;
    paid_users: number;
    free_users: number;
    pro_users: number;
    ultra_users: number;
  };
  auth_breakdown: {
    whatsapp_only: number;
    google_linked: number;
    email_only: number;
    both_linked: number;
  };
  modules: {
    emis: number;
    subscriptions: number;
    documents: number;
    vehicles: number;
    families: number;
  };
  signup_trend: Array<{ date: string; count: number }>;
  recent_users?: Array<{
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    profile_photo?: string | null;
    current_plan_id?: string;
    is_google_linked?: boolean;
    created_at: string | null;
  }>;
  system_snapshot?: {
    maintenance_mode: boolean;
    flags_enabled: number;
    flags_total: number;
    failed_jobs: number;
    ga4_enabled: boolean;
    gsc_connected: boolean;
    admin_team_count: number;
    plans_count: number;
  };
}

export interface AdminUserItem {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  profile_photo?: string | null;
  status: string;
  current_plan_id?: string;
  plan_expires_at?: string | null;
  is_super_admin: boolean;
  is_google_linked: boolean;
  has_password: boolean;
  has_completed_onboarding?: boolean;
  email_verified_at?: string | null;
  phone_verified_at?: string | null;
  last_active_at?: string | null;
  storage_bytes?: number;
  preferred_currency: string;
  timezone: string;
  created_at: string;
  counts: {
    emis: number;
    subscriptions: number;
    documents: number;
    vehicles: number;
    families?: number;
  };
}

export interface AdminHealthData {
  whatsapp: {
    configured: boolean;
    today_pending: number;
    today_verified: number;
    today_consumed: number;
    today_mismatch: number;
    today_expired: number;
    last_verified_at: string | null;
  };
  integrations: {
    google_oauth_configured: boolean;
    gemini_configured: boolean;
    gemini_model?: string;
    gemini_calls_today?: number;
    gemini_calls_month?: number;
    gemini_tokens_today?: number;
    gemini_tokens_month?: number;
    gemini_input_tokens_month?: number;
    gemini_output_tokens_month?: number;
    gemini_errors_today?: number;
    gemini_est_cost_usd?: number;
    gemini_est_cost_inr?: number;
    gemini_last_call_at?: string | null;
    gemini_last_error?: string | null;
    gemini_usage_url?: string;
    gemini_billing_url?: string;
    mail_configured: boolean;
    mail_driver?: string;
    push_relay_configured?: boolean;
    fx_api_provider?: string;
    vehicle_lookup_provider?: string;
    vehicle_lookup_configured?: boolean;
    serper_configured?: boolean;
    serper_used_today?: number;
    serper_used_total?: number;
    serper_balance?: number | null;
    serper_rate_limit?: number | null;
    serper_dashboard_url?: string;
    serper_low_credit_threshold?: number;
    wikimedia_fallback_enabled?: boolean;
  };
  storage: {
    avatar_files: number;
    avatar_bytes: number;
    vault_docs_files?: number;
    vault_docs_bytes?: number;
    vehicle_docs_files?: number;
    vehicle_docs_bytes?: number;
    vehicle_photos_files?: number;
    vehicle_photos_bytes?: number;
    logs_files?: number;
    logs_bytes?: number;
    documents_count: number;
    vehicle_docs_count?: number;
    vehicle_catalog_count?: number;
    app_total_files?: number;
    app_total_bytes?: number;
    disk_total_bytes?: number | null;
    disk_used_bytes?: number | null;
    disk_free_bytes?: number | null;
  };
  queue: {
    failed_jobs_count: number;
    recent_failed: Array<{
      id: number;
      queue: string;
      failed_at: string;
      summary: string;
    }>;
  };
  server_time: string;
  php_version: string;
  laravel_version: string;
}

export interface FeatureFlagItem {
  id: number;
  key: string;
  label: string;
  description: string | null;
  enabled: boolean;
  updated_at: string;
}

export interface AdminPermissionDef {
  key: string;
  label: string;
  description: string;
}

export interface AdminTeamCandidate {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  profile_photo?: string | null;
  is_google_linked: boolean;
  already_admin: boolean;
}

export interface AdminTeamMember {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  profile_photo?: string | null;
  status: string;
  current_plan_id?: string;
  plan_expires_at?: string | null;
  is_super_admin: boolean;
  permissions: string[];
  created_at: string;
}

export interface VehicleCatalogItem {
  id: number;
  slug: string;
  maker: string;
  model: string;
  model_year: number | null;
  linked_years: number[];
  source: string;
  source_url: string | null;
  image_path: string;
  image_url: string | null;
  file_exists: boolean;
  file_size: number;
  extension: string | null;
  width: number | null;
  height: number | null;
  vehicles_count: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface VehicleCatalogSummary {
  total: number;
  missing_files: number;
  total_bytes: number;
  total_vehicles_linked: number;
  unspecified_year_count?: number;
  available_years?: number[];
  sources: Record<string, number>;
}

export interface VehicleCatalogResponse {
  summary: VehicleCatalogSummary;
  items: VehicleCatalogItem[];
}

export interface UserVehicleUploadItem {
  id: number;
  maker: string | null;
  model: string | null;
  year: number | null;
  color: string | null;
  vehicle_class: string | null;
  image_url: string | null;
  file_exists: boolean;
  file_size: number;
  extension: string | null;
  width: number | null;
  height: number | null;
  user: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface UserVehicleUploadsResponse {
  summary: {
    total: number;
    missing_files: number;
    total_bytes: number;
  };
  items: UserVehicleUploadItem[];
}

export const adminService = {
  async getOverview(): Promise<AdminOverviewData> {
    const res = await apiClient.get<ApiResponse<AdminOverviewData>>("/admin/overview");
    return res.data.data;
  },

  async getUsers(params: {
    search?: string;
    auth?: string;
    status?: string;
    plan?: string;
    sort?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
  }): Promise<{
    items: AdminUserItem[];
    pagination: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
    };
  }> {
    const res = await apiClient.get<
      ApiResponse<{
        items: AdminUserItem[];
        pagination: {
          current_page: number;
          last_page: number;
          per_page: number;
          total: number;
        };
      }>
    >("/admin/users", { params });
    return res.data.data;
  },

  async updateUserStatus(id: number, status: "active" | "suspended"): Promise<{ id: number; status: string }> {
    const res = await apiClient.patch<ApiResponse<{ id: number; status: string }>>(
      `/admin/users/${id}/status`,
      { status }
    );
    return res.data.data;
  },

  async updateUserPlan(
    id: number,
    plan_id: string,
    duration: "1m" | "1y" | "lifetime" = "1m"
  ): Promise<{ id: number; current_plan_id: string; plan_expires_at: string | null }> {
    const res = await apiClient.patch<
      ApiResponse<{ id: number; current_plan_id: string; plan_expires_at: string | null }>
    >(`/admin/users/${id}/plan`, { plan_id, duration });
    return res.data.data;
  },

  async getSubscriptions(status?: string): Promise<{
    kpis: {
      mrr: number;
      total_revenue: number;
      paid_users: number;
      free_users: number;
      pro_users: number;
      ultra_users: number;
    };
    transactions: Array<{
      id: number;
      user: { id: number; name: string; email: string | null; phone: string | null } | null;
      plan_id: string;
      billing_cycle: string;
      amount: number;
      currency: string;
      status: string;
      gateway: string;
      gateway_payment_id: string | null;
      gateway_order_id: string | null;
      created_at: string | null;
    }>;
  }> {
    const res = await apiClient.get("/admin/subscriptions", {
      params: status && status !== "all" ? { status } : undefined,
    });
    return res.data.data;
  },

  async getHealth(): Promise<AdminHealthData> {
    const res = await apiClient.get<ApiResponse<AdminHealthData>>("/admin/health");
    return res.data.data;
  },

  async getFeatureFlags(): Promise<FeatureFlagItem[]> {
    const res = await apiClient.get<ApiResponse<{ flags: FeatureFlagItem[] }>>("/admin/feature-flags");
    return res.data.data.flags;
  },

  async updateFeatureFlag(key: string, enabled: boolean): Promise<FeatureFlagItem> {
    const res = await apiClient.patch<ApiResponse<{ flag: FeatureFlagItem }>>(
      `/admin/feature-flags/${key}`,
      { enabled }
    );
    return res.data.data.flag;
  },

  async getTeam(): Promise<{
    available_permissions: AdminPermissionDef[];
    members: AdminTeamMember[];
  }> {
    const res = await apiClient.get<
      ApiResponse<{
        available_permissions: AdminPermissionDef[];
        members: AdminTeamMember[];
      }>
    >("/admin/team");
    return res.data.data;
  },

  async searchTeamCandidates(q: string): Promise<AdminTeamCandidate[]> {
    const res = await apiClient.get<ApiResponse<{ items: AdminTeamCandidate[] }>>(
      "/admin/team/search",
      { params: { q } }
    );
    return res.data.data.items;
  },

  async grantTeamMember(payload: { user_id?: number; email?: string; permissions: string[] }): Promise<void> {
    await apiClient.post("/admin/team", payload);
  },

  async updateTeamMember(id: number, permissions: string[]): Promise<void> {
    await apiClient.patch(`/admin/team/${id}`, { permissions });
  },

  async revokeTeamMember(id: number): Promise<void> {
    await apiClient.delete(`/admin/team/${id}`);
  },

  async getVehicleCatalog(params?: {
    q?: string;
    source?: string;
    year?: string;
    missing?: boolean;
  }): Promise<VehicleCatalogResponse> {
    const res = await apiClient.get<ApiResponse<VehicleCatalogResponse>>(
      "/admin/vehicle-catalog",
      {
        params: {
          ...(params?.q ? { q: params.q } : {}),
          ...(params?.source && params?.source !== "all" ? { source: params.source } : {}),
          ...(params?.year && params?.year !== "all" ? { year: params.year } : {}),
          ...(params?.missing ? { missing: 1 } : {}),
        },
      }
    );
    return res.data.data;
  },

  async getUserVehicleUploads(q?: string): Promise<UserVehicleUploadsResponse> {
    const res = await apiClient.get<ApiResponse<UserVehicleUploadsResponse>>(
      "/admin/vehicle-catalog/user-uploads",
      { params: q ? { q } : undefined }
    );
    return res.data.data;
  },

  async updateVehicleCatalogYear(
    id: number,
    modelYear: number | null
  ): Promise<VehicleCatalogItem> {
    const res = await apiClient.patch<ApiResponse<{ item: VehicleCatalogItem }>>(
      `/admin/vehicle-catalog/${id}`,
      { model_year: modelYear }
    );
    return res.data.data.item;
  },

  async downloadVehicleCatalogImage(id: number, fallbackFilename: string): Promise<void> {
    const res = await apiClient.get(`/admin/vehicle-catalog/${id}/download`, {
      responseType: "blob",
    });
    const blob = new Blob([res.data], {
      type: (res.headers?.["content-type"] as string) || "application/octet-stream",
    });
    const disposition = (res.headers?.["content-disposition"] as string) || "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match?.[1] || fallbackFilename;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async replaceVehicleCatalogImage(
    id: number,
    file: File,
    optimize = true,
    modelYear?: number | null
  ): Promise<VehicleCatalogItem> {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("optimize", optimize ? "1" : "0");
    if (modelYear !== undefined) {
      formData.append("model_year", modelYear === null ? "" : String(modelYear));
    }
    const res = await apiClient.post<ApiResponse<{ item: VehicleCatalogItem }>>(
      `/admin/vehicle-catalog/${id}/replace`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.data.item;
  },
};
