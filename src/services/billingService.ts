import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";
import { emitQuickSync } from "@/lib/quickSync";
import { PlanEntitlements, PlanLimits, PricingPlanItem } from "@/services/siteConfigService";

export interface BillingTransaction {
  id: number;
  plan_id: string;
  billing_cycle: "monthly" | "yearly";
  amount: number;
  currency: string;
  status: string;
  gateway_payment_id: string | null;
  created_at: string | null;
}

export interface BillingStatusData {
  current_plan: {
    id: string;
    name: string;
    billing_cycle?: "monthly" | "yearly" | null;
    quota_mode?: "total" | "monthly_add";
    cycle_starts_at?: string | null;
    cycle_resets_at?: string | null;
    monthly_quotas?: Partial<Record<"emis" | "vehicles" | "subscriptions" | "documents", number>>;
    expires_at: string | null;
    in_grace_period?: boolean;
    grace_days_left?: number;
    is_expired?: boolean;
    limits: Partial<PlanLimits>;
    entitlements: Partial<PlanEntitlements>;
  };
  usage: {
    emis: number;
    vehicles: number;
    subscriptions: number;
    documents: number;
    family_members: number;
    storage_mb: number;
  };
  monthly_usage?: Partial<Record<"emis" | "vehicles" | "subscriptions" | "documents", number>> | null;
  currency: "INR" | "USD";
  plans: PricingPlanItem[];
  razorpay: {
    configured: boolean;
    key_id: string;
    test_mode: boolean;
  };
  transactions: BillingTransaction[];
}

export interface CreateOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  plan_name: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
}

export const billingService = {
  async getStatus(): Promise<BillingStatusData> {
    const res = await apiClient.get<ApiResponse<BillingStatusData>>("/billing/status");
    return res.data.data;
  },

  async createOrder(
    plan_id: string,
    billing_cycle: "monthly" | "yearly"
  ): Promise<CreateOrderResponse> {
    const res = await apiClient.post<ApiResponse<CreateOrderResponse>>("/billing/create-order", {
      plan_id,
      billing_cycle,
    });
    return res.data.data;
  },

  async verifyPayment(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<{ current_plan_id: string; plan_expires_at: string }> {
    const res = await apiClient.post<
      ApiResponse<{ current_plan_id: string; plan_expires_at: string }>
    >("/billing/verify", payload);
    emitQuickSync(["quota", "profile"], { broadcast: true, force: true });
    return res.data.data;
  },
};
