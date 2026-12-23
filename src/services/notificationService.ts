import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";

export interface NotificationEmiSummary {
  id: number;
  loan_name: string;
  loan_category: string;
  lender_name: string;
}

export interface NotificationSubscriptionSummary {
  id: number;
  name: string;
  merchant?: string | null;
  merchant_name?: string | null;
  amount: number;
  currency?: string;
  billing_cycle?: string;
  status?: string;
}

export interface NotificationDiscoverySummary {
  id: number;
  suggested_module: string;
  merchant_name?: string | null;
  category_slug?: string | null;
  loan_name?: string | null;
  loan_category?: string | null;
  lender?: string | null;
}

export interface NotificationItem {
  id: number;
  type: "reminder" | "urgent" | "success" | "family" | "system";
  title: string;
  message: string;
  action_url?: string | null;
  action_label?: string | null;
  trigger_key?: string | null;
  is_read: boolean;
  timestamp: string;
  created_at: string;
  emi_id?: number | null;
  emi?: NotificationEmiSummary | null;
  discovery?: NotificationDiscoverySummary | null;
  subscription_id?: number | null;
  subscription?: NotificationSubscriptionSummary | null;
  document_id?: number | null;
  vehicle_id?: number | null;
}

export interface NotificationListResponse {
  unread_count: number;
  notifications: NotificationItem[];
}

export type NotificationFilter =
  | "all"
  | "unread"
  | "garage_dues"
  | "emi_dues"
  | "sub_dues"
  | "doc_dues"
  | "family"
  | "reminders";

export const notificationService = {
  /**
   * Fetch all notifications with optional category filter
   */
  async getNotifications(filter: NotificationFilter = "all"): Promise<NotificationListResponse> {
    const response = await apiClient.get<ApiResponse<NotificationListResponse>>("/notifications", {
      params: { filter },
    });
    return response.data.data;
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(id: number): Promise<void> {
    await apiClient.post(`/notifications/${id}/read`);
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    await apiClient.post("/notifications/mark-all-read");
  },

  /**
   * Delete / dismiss an individual notification
   */
  async deleteNotification(id: number): Promise<void> {
    await apiClient.delete(`/notifications/${id}`);
  },

  /**
   * Clear all read notifications
   */
  async clearRead(): Promise<void> {
    await apiClient.delete("/notifications/clear-read");
  },
};
