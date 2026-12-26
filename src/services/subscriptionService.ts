export * from "@/types/subscription";
import { apiClient } from "@/lib/api";
import {
  Subscription,
  SubscriptionCategory,
  SubscriptionPayment,
  SubscriptionPriceHistory,
  SubscriptionDashboardSummary,
  SubscriptionCalendarData,
  SubscriptionAnalyticsData,
  SubscriptionRenewalMode,
} from "@/types/subscription";

export interface SubscriptionListParams {
  status?: string;
  category_id?: string | number;
  billing_cycle?: string;
  workspace_type?: string;
  family_id?: string | number;
  search?: string;
  sort_by?: string;
  sort_direction?: "asc" | "desc";
  page?: number;
  per_page?: number;
}

export interface SubscriptionListResponse {
  stats: {
    active_count: number;
    monthly_recurring_spend: number;
    annual_recurring_spend: number;
    upcoming_7_days_count: number;
  };
  subscriptions: Subscription[];
}

export const subscriptionService = {
  async getCategories(): Promise<SubscriptionCategory[]> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionCategory[] }>(
      "/subscription-categories"
    );
    return res.data.data;
  },

  async createCategory(data: {
    name: string;
    color?: string;
    icon?: string;
  }): Promise<SubscriptionCategory> {
    const res = await apiClient.post<{ success: boolean; data: SubscriptionCategory }>(
      "/subscription-categories",
      data
    );
    return res.data.data;
  },

  async deleteCategory(id: number): Promise<void> {
    await apiClient.delete(`/subscription-categories/${id}`);
  },

  async getSubscriptions(params?: SubscriptionListParams): Promise<SubscriptionListResponse> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionListResponse }>(
      "/subscriptions",
      { params }
    );
    return res.data.data;
  },

  async getSubscription(id: number): Promise<Subscription> {
    const res = await apiClient.get<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}`
    );
    return res.data.data;
  },

  async createSubscription(
    data: Partial<Subscription> & { force_create?: boolean }
  ): Promise<Subscription> {
    const res = await apiClient.post<{ success: boolean; data: Subscription }>(
      "/subscriptions",
      data
    );
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:quota_changed"));
    }
    return res.data.data;
  },

  async updateSubscription(id: number, data: Partial<Subscription>): Promise<Subscription> {
    const res = await apiClient.put<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}`,
      data
    );
    return res.data.data;
  },

  async deleteSubscription(id: number): Promise<void> {
    await apiClient.delete(`/subscriptions/${id}`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:quota_changed"));
    }
  },

  async pauseSubscription(id: number): Promise<Subscription> {
    const res = await apiClient.post<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}/pause`
    );
    return res.data.data;
  },

  async resumeSubscription(
    id: number,
    options?: { next_payment_date?: string }
  ): Promise<Subscription> {
    const res = await apiClient.post<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}/resume`,
      options
    );
    return res.data.data;
  },

  async cancelSubscription(id: number): Promise<Subscription> {
    const res = await apiClient.post<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}/cancel`
    );
    return res.data.data;
  },

  async archiveSubscription(id: number): Promise<Subscription> {
    const res = await apiClient.post<{ success: boolean; data: Subscription }>(
      `/subscriptions/${id}/archive`
    );
    return res.data.data;
  },

  async getPayments(
    subscriptionId: number,
    page = 1
  ): Promise<{
    payments: SubscriptionPayment[];
    summary: { total_paid: number; count: number };
    pagination: unknown;
  }> {
    const res = await apiClient.get<{
      success: boolean;
      data: {
        payments: SubscriptionPayment[];
        summary: { total_paid: number; count: number };
        pagination: unknown;
      };
    }>(`/subscriptions/${subscriptionId}/payments`, { params: { page } });
    return res.data.data;
  },

  async recordPayment(
    subscriptionId: number,
    data: {
      amount: number;
      payment_date: string;
      currency?: string;
      payment_status?: string;
      payment_method?: string;
      reference_number?: string;
      notes?: string;
      advance_due_date?: boolean;
      renewal_mode?: SubscriptionRenewalMode;
    }
  ): Promise<{
    payment: SubscriptionPayment;
    next_payment_date: string;
    status?: Subscription["status"];
  }> {
    const res = await apiClient.post<{
      success: boolean;
      data: {
        payment: SubscriptionPayment;
        next_payment_date: string;
        status?: Subscription["status"];
      };
    }>(`/subscriptions/${subscriptionId}/payments`, data);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_payments"));
      try {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("myvello_notifications");
          channel.postMessage({ type: "PAYMENT_RECORDED", timestamp: Date.now() });
          channel.close();
        }
      } catch {
        // ignore
      }
    }

    return res.data.data;
  },

  async deletePayment(
    subscriptionId: number,
    paymentId: number,
    options?: { revert_due_date?: boolean }
  ): Promise<{ next_payment_date?: string | null; reverted_due_date?: boolean }> {
    const res = await apiClient.delete<{
      success: boolean;
      data?: { next_payment_date?: string | null; reverted_due_date?: boolean };
    }>(`/subscriptions/${subscriptionId}/payments/${paymentId}`, {
      params: options?.revert_due_date ? { revert_due_date: 1 } : undefined,
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_payments"));
      try {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("myvello_notifications");
          channel.postMessage({ type: "PAYMENT_REVERTED", timestamp: Date.now() });
          channel.close();
        }
      } catch {
        // ignore
      }
    }
    return res.data.data || {};
  },

  async getPriceHistory(subscriptionId: number): Promise<SubscriptionPriceHistory[]> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionPriceHistory[] }>(
      `/subscriptions/${subscriptionId}/price-history`
    );
    return res.data.data;
  },

  async getDashboard(params?: {
    family_id?: string | number;
    workspace_type?: string;
  }): Promise<SubscriptionDashboardSummary> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionDashboardSummary }>(
      "/subscriptions/dashboard",
      { params }
    );
    return res.data.data;
  },

  async getCalendar(params?: {
    month?: string;
    family_id?: string | number;
    workspace_type?: string;
  }): Promise<SubscriptionCalendarData> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionCalendarData }>(
      "/subscriptions/calendar",
      { params }
    );
    return res.data.data;
  },

  async getAnalytics(params?: {
    family_id?: string | number;
    workspace_type?: string;
  }): Promise<SubscriptionAnalyticsData> {
    const res = await apiClient.get<{ success: boolean; data: SubscriptionAnalyticsData }>(
      "/subscriptions/analytics",
      { params }
    );
    return res.data.data;
  },
};
