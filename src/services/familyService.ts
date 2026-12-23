import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";
import type { GroupFeatureType } from "@/lib/groupFeatures";

export interface FamilyMemberPreview {
  id: number;
  name: string;
  profile_photo?: string | null;
}

export interface FamilySummary {
  id: number;
  name: string;
  invite_code?: string;
  features?: GroupFeatureType[];
  owner_id: number;
  owner?: { id: number; name: string; email: string; profile_photo?: string | null };
  is_owner: boolean;
  my_role: "owner" | "admin" | "member";
  members_count: number;
  members_preview?: FamilyMemberPreview[];
  emi_count?: number;
  total_shared_debt?: number;
  subscription_count?: number;
  total_monthly_cost?: number;
  document_count?: number;
  vehicle_count?: number;
  attention_vehicles_count?: number;
  currency?: string;
  created_at: string;
}

export interface FamilyMemberItem {
  id: number;
  user_id: number;
  name: string;
  email: string;
  profile_photo?: string | null;
  role: "owner" | "admin" | "member";
  joined_at: string;
}

export interface PendingInvitationItem {
  id: number;
  email: string;
  role: "admin" | "member";
  invited_by: string;
  expires_at: string;
  created_at: string;
}

export interface IncomingInvitationItem {
  id: number;
  family_id: number;
  family_name: string;
  features?: GroupFeatureType[];
  role: "admin" | "member";
  invited_by_name: string;
  invited_by_photo?: string | null;
  expires_at: string;
  created_at: string;
}

export interface SharedEmiItem {
  id: number;
  loan_name: string;
  loan_category: string;
  lender_name: string;
  emi_amount: number;
  outstanding_principal: number;
  currency?: string;
  status: string;
  created_by: string;
}

export interface SharedSubscriptionItem {
  id: number;
  name: string;
  merchant: string;
  amount: number;
  monthly_equivalent: number;
  currency: string;
  billing_cycle: string;
  status: string;
  next_payment_date?: string | null;
  category_name?: string | null;
  created_by: string;
}

export interface SharedVehicleItem {
  id: number;
  registration_number: string;
  formatted_plate: string;
  maker?: string | null;
  model?: string | null;
  variant?: string | null;
  nickname?: string | null;
  vehicle_class: string;
  is_commercial: boolean;
  status: string;
  uploaded_docs_count: number;
  total_required_docs: number;
  is_compliance_complete: boolean;
  created_by: string;
}

export interface FamilyDetail {
  id: number;
  name: string;
  invite_code?: string;
  features?: GroupFeatureType[];
  owner_id: number;
  my_role: "owner" | "admin" | "member";
  is_owner: boolean;
  is_admin: boolean;
  members: FamilyMemberItem[];
  pending_invitations: PendingInvitationItem[];
  shared_emis?: SharedEmiItem[];
  shared_subscriptions?: SharedSubscriptionItem[];
  shared_vehicles?: SharedVehicleItem[];
  created_at: string;
}

export const familyService = {
  /**
   * List user's families (optionally filtered by feature scope)
   */
  async getFamilies(featureType?: GroupFeatureType): Promise<FamilySummary[]> {
    const response = await apiClient.get<ApiResponse<FamilySummary[]>>("/families", {
      params: featureType ? { feature_type: featureType } : undefined,
    });
    return response.data.data;
  },

  /**
   * Create a new feature-scoped group
   */
  async createFamily(name: string, features?: GroupFeatureType[]): Promise<FamilySummary> {
    const response = await apiClient.post<ApiResponse<FamilySummary>>("/families", {
      name,
      ...(features && features.length > 0 ? { features } : {}),
    });
    return response.data.data;
  },

  /**
   * Get family workspace details with members
   */
  async getFamily(id: number): Promise<FamilyDetail> {
    const response = await apiClient.get<ApiResponse<FamilyDetail>>(`/families/${id}`);
    return response.data.data;
  },

  /**
   * Invite a new member via email
   */
  async inviteMember(familyId: number, email: string, role: "admin" | "member"): Promise<{ id: number; email: string; role: string; invitation_token: string }> {
    const response = await apiClient.post<ApiResponse<{ id: number; email: string; role: string; invitation_token: string }>>(`/families/${familyId}/invite`, {
      email,
      role,
    });
    return response.data.data;
  },

  /**
   * Accept an invitation using the plain token
   */
  async acceptInvitation(token: string): Promise<{
    family_id: number;
    family_name: string;
    features?: GroupFeatureType[];
    role: string;
  }> {
    const response = await apiClient.post<
      ApiResponse<{
        family_id: number;
        family_name: string;
        features?: GroupFeatureType[];
        role: string;
      }>
    >("/families/accept-invite", {
      token,
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      try {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("myvello_notifications");
          channel.postMessage({ type: "INVITATION_ACCEPTED", timestamp: Date.now() });
          channel.close();
        }
      } catch {
        // ignore
      }
    }
    return response.data.data;
  },

  /**
   * List all pending invitations sent to the current user
   */
  async getMyInvitations(): Promise<IncomingInvitationItem[]> {
    const response = await apiClient.get<ApiResponse<IncomingInvitationItem[]>>("/families/my-invitations");
    return response.data.data;
  },

  /**
   * 1-Click Accept an invitation by ID
   */
  async acceptInvitationById(invitationId: number): Promise<{
    family_id: number;
    family_name: string;
    features?: GroupFeatureType[];
    role: string;
  }> {
    const response = await apiClient.post<
      ApiResponse<{
        family_id: number;
        family_name: string;
        features?: GroupFeatureType[];
        role: string;
      }>
    >(`/families/invitations/${invitationId}/accept`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      try {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("myvello_notifications");
          channel.postMessage({ type: "INVITATION_ACCEPTED", timestamp: Date.now() });
          channel.close();
        }
      } catch {
        // ignore
      }
    }
    return response.data.data;
  },

  /**
   * 1-Click Decline an invitation by ID
   */
  async declineInvitationById(invitationId: number): Promise<void> {
    await apiClient.post(`/families/invitations/${invitationId}/decline`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      try {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("myvello_notifications");
          channel.postMessage({ type: "INVITATION_DECLINED", timestamp: Date.now() });
          channel.close();
        }
      } catch {
        // ignore
      }
    }
  },

  /**
   * Remove a member from the family workspace
   */
  async removeMember(familyId: number, memberId: number): Promise<void> {
    await apiClient.delete(`/families/${familyId}/members/${memberId}`);
  },

  /**
   * Update a member's role
   */
  async updateMemberRole(familyId: number, memberId: number, role: "admin" | "member"): Promise<{ id: number; role: string }> {
    const response = await apiClient.patch<ApiResponse<{ id: number; role: string }>>(`/families/${familyId}/members/${memberId}/role`, {
      role,
    });
    return response.data.data;
  },

  /**
   * Update group name and/or enabled features (owner only)
   */
  async updateFamily(
    familyId: number,
    payload: string | { name?: string; features?: GroupFeatureType[] }
  ): Promise<{ id: number; name: string; features?: GroupFeatureType[] }> {
    const body = typeof payload === "string" ? { name: payload } : payload;
    const response = await apiClient.put<
      ApiResponse<{ id: number; name: string; features?: GroupFeatureType[] }>
    >(`/families/${familyId}`, body);
    return response.data.data;
  },

  /**
   * Cancel / revoke a pending invitation
   */
  async cancelInvitation(familyId: number, invitationId: number): Promise<void> {
    await apiClient.delete(`/families/${familyId}/invitations/${invitationId}`);
  },

  /**
   * Leave family workspace (non-owners)
   */
  async leaveFamily(familyId: number): Promise<void> {
    await apiClient.post(`/families/${familyId}/leave`);
  },

  /**
   * Delete a family workspace (owner only)
   */
  async deleteFamily(familyId: number): Promise<void> {
    try {
      await apiClient.delete(`/families/${familyId}`);
    } catch (err: unknown) {
      const errorObj = err as { response?: { status?: number } };
      if (errorObj?.response?.status === 405) {
        await apiClient.post(`/families/${familyId}/delete`);
        return;
      }
      throw err;
    }
  },
};

export default familyService;
