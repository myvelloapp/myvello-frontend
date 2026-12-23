import apiClient from "@/lib/api";
import type {
  ApiResponse,
  UnifiedPaymentHistoryResponse,
  UnifiedPaymentModule,
} from "@/types";

export interface UnifiedPaymentHistoryQuery {
  page?: number;
  per_page?: number;
  module?: UnifiedPaymentModule;
  family_id?: string | number;
  payment_method?: string;
  search?: string;
  sort?: string;
}

export const paymentHistoryService = {
  /**
   * Fetch unified payment history across all registered modules (EMI, Subscriptions, future modules).
   */
  async getUnifiedHistory(
    params: UnifiedPaymentHistoryQuery = {}
  ): Promise<UnifiedPaymentHistoryResponse> {
    const query: Record<string, unknown> = {
      page: params.page ?? 1,
      per_page: params.per_page ?? 50,
      module: params.module ?? "all",
      sort: params.sort ?? "newest",
    };

    if (params.family_id && params.family_id !== "all") {
      query.family_id = params.family_id;
    }
    if (params.payment_method && params.payment_method !== "All") {
      query.payment_method = params.payment_method;
    }
    if (params.search && params.search.trim()) {
      query.search = params.search.trim();
    }

    const res = await apiClient.get<ApiResponse<UnifiedPaymentHistoryResponse>>(
      "/payment-history",
      { params: query }
    );
    return res.data.data;
  },
};

export default paymentHistoryService;
