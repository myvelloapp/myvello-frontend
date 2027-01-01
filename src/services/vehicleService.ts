import apiClient from "@/lib/api";
import { emitQuickSync, setQuickCache } from "@/lib/quickSync";
import {
  compressDocumentFile,
  compressFilesForAiScan,
} from "@/lib/compressDocumentFile";
import type {
  Vehicle,
  VehicleChallanItem,
  VehicleCompliance,
  VehicleDocType,
  VehicleDocumentItem,
  VehicleFastagLogItem,
  VehicleImageAutoResolveResponse,
  VehicleImageCandidatesResponse,
  VehicleIndexResponse,
  VehicleLookupResponse,
} from "@/types/vehicle";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const vehicleService = {
  async getVehicles(familyId?: string | number): Promise<VehicleIndexResponse> {
    const response = await apiClient.get<ApiResponse<VehicleIndexResponse>>("/vehicles", {
      params: familyId && familyId !== "all" ? { family_id: familyId } : undefined,
    });
    return response.data.data;
  },

  async getVehicle(id: number): Promise<Vehicle> {
    const response = await apiClient.get<ApiResponse<Vehicle>>(`/vehicles/${id}`);
    if (response.data.data) {
      setQuickCache(`vehicle_detail:${id}`, response.data.data);
    }
    return response.data.data;
  },

  async checkDuplicate(
    registrationNumber: string,
    excludeId?: number
  ): Promise<{
    duplicate: boolean;
    data: {
      match_reason: string;
      existing_vehicle: {
        id: number;
        registration_number: string;
        formatted_plate: string;
        nickname?: string | null;
        maker?: string | null;
        model?: string | null;
        vehicle_class: string;
        owner_name?: string | null;
        rto_office?: string | null;
        status: string;
      };
    } | null;
  }> {
    const response = await apiClient.post("/vehicles/check-duplicate", {
      registration_number: registrationNumber,
      exclude_id: excludeId,
    });
    return response.data;
  },

  async lookupByRegNumber(registrationNumber: string): Promise<VehicleLookupResponse> {
    const response = await apiClient.post<ApiResponse<VehicleLookupResponse>>("/vehicles/lookup", {
      registration_number: registrationNumber,
    });
    return response.data.data;
  },

  async analyzeVehicleDocuments(files: File[]): Promise<{
    extracted: Record<string, string>;
    rto: VehicleLookupResponse["rto"] | null;
  }> {
    const form = new FormData();
    const optimizedFiles = await compressFilesForAiScan(files);
    optimizedFiles.forEach((f) => form.append("files[]", f));
    const response = await apiClient.post<
      ApiResponse<{ extracted: Record<string, string>; rto: VehicleLookupResponse["rto"] | null }>
    >("/vehicles/analyze", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },

  async parseVehicleText(text: string): Promise<{
    engine: string;
    extracted: Record<string, string>;
    rto: VehicleLookupResponse["rto"] | null;
  }> {
    const response = await apiClient.post<
      ApiResponse<{
        engine: string;
        extracted: Record<string, string>;
        rto: VehicleLookupResponse["rto"] | null;
      }>
    >("/vehicles/parse-text", { text });
    return response.data.data;
  },

  async createVehicle(payload: Record<string, unknown> | FormData): Promise<Vehicle> {
    const isForm = payload instanceof FormData;
    const response = await apiClient.post<ApiResponse<Vehicle>>("/vehicles", payload, {
      headers: isForm ? { "Content-Type": "multipart/form-data" } : undefined,
    });
    emitQuickSync(["vehicles", "quota"], { broadcast: true });
    return response.data.data;
  },

  async updateVehicle(id: number, payload: Record<string, unknown>): Promise<Vehicle> {
    const response = await apiClient.put<ApiResponse<Vehicle>>(`/vehicles/${id}`, payload);
    if (response.data.data) {
      setQuickCache(`vehicle_detail:${id}`, response.data.data);
    }
    emitQuickSync(["vehicles"], { broadcast: true });
    return response.data.data;
  },

  async archiveVehicle(id: number): Promise<void> {
    await apiClient.post(`/vehicles/${id}/archive`);
    emitQuickSync(["vehicles"], { broadcast: true });
  },

  async deleteVehicle(id: number): Promise<void> {
    await apiClient.delete(`/vehicles/${id}`);
    emitQuickSync(["vehicles", "quota"], { broadcast: true });
  },

  async uploadDocument(
    vehicleId: number,
    payload: {
      doc_type: VehicleDocType;
      file: File;
      title?: string;
      reference_number?: string;
      issuer_name?: string;
      issue_date?: string;
      expiry_date?: string;
      notes?: string;
      replace_existing?: boolean;
    }
  ): Promise<VehicleDocumentItem> {
    const optimizedFile = await compressDocumentFile(payload.file);
    const form = new FormData();
    form.append("doc_type", payload.doc_type);
    form.append("file", optimizedFile);
    if (payload.title) form.append("title", payload.title);
    if (payload.reference_number) form.append("reference_number", payload.reference_number);
    if (payload.issuer_name) form.append("issuer_name", payload.issuer_name);
    if (payload.issue_date) form.append("issue_date", payload.issue_date);
    if (payload.expiry_date) form.append("expiry_date", payload.expiry_date);
    if (payload.notes) form.append("notes", payload.notes);
    if (payload.replace_existing) form.append("replace_existing", "1");

    const response = await apiClient.post<ApiResponse<VehicleDocumentItem>>(
      `/vehicles/${vehicleId}/documents`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    emitQuickSync(["vehicles"], { broadcast: true });
    return response.data.data;
  },

  async fetchDocumentBlob(vehicleId: number, docId: number, download = false): Promise<Blob> {
    const response = await apiClient.get(`/vehicles/${vehicleId}/documents/${docId}/content`, {
      params: download ? { download: 1 } : undefined,
      responseType: "blob",
    });
    return response.data;
  },

  async deleteDocument(vehicleId: number, docId: number): Promise<void> {
    await apiClient.delete(`/vehicles/${vehicleId}/documents/${docId}`);
    emitQuickSync(["vehicles"], { broadcast: true });
  },

  async createShareLink(
    vehicleId: number,
    payload: {
      document_ids?: number[];
      expires_in_minutes?: 15 | 60 | 1440 | 10080;
      max_views?: number;
    } = {}
  ): Promise<{ id: number; share_url: string; expires_at: string; document_ids: number[] }> {
    const response = await apiClient.post<
      ApiResponse<{ id: number; share_url: string; expires_at: string; document_ids: number[] }>
    >(`/vehicles/${vehicleId}/share-link`, payload);
    return response.data.data;
  },

  async logClientShare(
    vehicleId: number,
    payload: {
      document_ids: number[];
      share_channel: "native_share" | "download" | "whatsapp" | "gmail";
    }
  ): Promise<void> {
    await apiClient.post(`/vehicles/${vehicleId}/share-log`, payload);
  },

  async revokeShareLink(vehicleId: number, shareId: number): Promise<void> {
    await apiClient.delete(`/vehicles/${vehicleId}/share-links/${shareId}`);
  },

  async dismissMissingDocsNudge(vehicleId: number, restore = false): Promise<VehicleCompliance> {
    const response = await apiClient.post<ApiResponse<VehicleCompliance>>(
      `/vehicles/${vehicleId}/dismiss-missing-docs`,
      { restore }
    );
    return response.data.data;
  },

  async addChallan(
    vehicleId: number,
    payload: {
      challan_number?: string;
      offense_description: string;
      location?: string;
      amount: number;
      issued_date?: string;
      status?: "pending" | "paid" | "disputed";
    }
  ): Promise<VehicleChallanItem> {
    const response = await apiClient.post<ApiResponse<VehicleChallanItem>>(
      `/vehicles/${vehicleId}/challans`,
      payload
    );
    emitQuickSync(["vehicles"], { broadcast: true });
    return response.data.data;
  },

  async updateChallanStatus(
    vehicleId: number,
    challanId: number,
    status: "pending" | "paid" | "disputed"
  ): Promise<VehicleChallanItem> {
    const response = await apiClient.patch<ApiResponse<VehicleChallanItem>>(
      `/vehicles/${vehicleId}/challans/${challanId}`,
      { status }
    );
    emitQuickSync(["vehicles"], { broadcast: true });
    return response.data.data;
  },

  async deleteChallan(vehicleId: number, challanId: number): Promise<void> {
    await apiClient.delete(`/vehicles/${vehicleId}/challans/${challanId}`);
    emitQuickSync(["vehicles"], { broadcast: true });
  },

  async addFastagLog(
    vehicleId: number,
    payload: {
      entry_type: "toll" | "recharge" | "adjustment";
      amount: number;
      balance_after?: number;
      plaza_name?: string;
      transaction_date?: string;
      notes?: string;
    }
  ): Promise<{ log: VehicleFastagLogItem; fastag_balance: number }> {
    const response = await apiClient.post<
      ApiResponse<{ log: VehicleFastagLogItem; fastag_balance: number }>
    >(`/vehicles/${vehicleId}/fastag-logs`, payload);
    return response.data.data;
  },

  async autoResolveImage(params: {
    maker: string;
    model: string;
    variant?: string | null;
    color?: string | null;
    year?: number | string | null;
    vehicle_class?: string;
  }): Promise<VehicleImageAutoResolveResponse> {
    const response = await apiClient.get<ApiResponse<VehicleImageAutoResolveResponse>>(
      "/vehicles/image-catalog/auto-resolve",
      {
        params: {
          maker: params.maker,
          model: params.model,
          variant: params.variant || undefined,
          color: params.color || undefined,
          year: params.year || undefined,
          vehicle_class: params.vehicle_class || undefined,
        },
      }
    );
    return response.data.data;
  },

  async getImageCandidates(
    maker: string,
    model: string,
    year?: number | string | null,
    color?: string | null
  ): Promise<VehicleImageCandidatesResponse> {
    const response = await apiClient.get<ApiResponse<VehicleImageCandidatesResponse>>(
      "/vehicles/image-catalog/candidates",
      {
        params: {
          maker,
          model,
          year: year || undefined,
          color: color?.trim() || undefined,
        },
      }
    );
    return response.data.data;
  },

  async fetchProxyImageBlob(remoteUrl: string, sig?: string): Promise<Blob> {
    const response = await apiClient.get("/vehicles/image-catalog/proxy", {
      params: { url: remoteUrl, sig: sig || undefined },
      responseType: "blob",
    });
    return response.data;
  },

  async saveCatalogImage(payload: {
    maker: string;
    model: string;
    color?: string | null;
    year?: number | string | null;
    image: File;
    source?: "serper" | "google_cse" | "wikimedia" | "gemini";
    source_url?: string;
    vehicle_id?: number;
  }): Promise<{ slug: string; image_url: string | null; dominant_tint?: string | null }> {
    const form = new FormData();
    form.append("maker", payload.maker);
    form.append("model", payload.model);
    if (payload.color) form.append("color", payload.color);
    if (payload.year) {
      const m = String(payload.year).match(/\b(19[5-9]\d|20[0-4]\d)\b/);
      if (m) form.append("year", m[1]);
    }
    form.append("image", payload.image);
    if (payload.source) form.append("source", payload.source);
    if (payload.source_url) form.append("source_url", payload.source_url);
    if (payload.vehicle_id) form.append("vehicle_id", String(payload.vehicle_id));
    const response = await apiClient.post<
      ApiResponse<{ slug: string; image_url: string | null; dominant_tint?: string | null }>
    >("/vehicles/image-catalog/save", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },

  async uploadVehiclePhoto(
    vehicleId: number,
    image: File
  ): Promise<{ image_url: string | null; dominant_tint?: string | null }> {
    const form = new FormData();
    form.append("image", image);
    const response = await apiClient.post<
      ApiResponse<{ image_url: string | null; dominant_tint?: string | null }>
    >(`/vehicles/${vehicleId}/photo`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },
};
