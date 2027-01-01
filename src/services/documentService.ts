import { apiClient } from "@/lib/api";
import { emitQuickSync } from "@/lib/quickSync";
import {
  compressDocumentFiles,
  compressFilesForAiScan,
} from "@/lib/compressDocumentFile";
import type {
  DocumentIndexResponse,
  DocumentMetadataField,
  DocumentShareLog,
  VaultDocument,
} from "@/types/document";

export interface DocumentListParams {
  status?: "active" | "archived" | "all";
  category?: string;
  preset_type?: string;
  urgency?: string;
  workspace_type?: string;
  family_id?: string | number;
  search?: string;
}

export interface CreateDocumentPayload {
  ownership_type: "personal" | "family_shared";
  family_id?: number | null;
  holder_name?: string;
  preset_type: string;
  category: string;
  title: string;
  issuing_authority?: string;
  document_number?: string;
  physical_location?: string;
  notes?: string;
  metadata?: DocumentMetadataField[];
  source_url?: string | null;
  validity_mode: "expirable" | "periodic_update" | "lifetime";
  issue_date?: string;
  expiry_date?: string;
  next_renewal_date?: string;
  renewal_window_days?: number | null;
  custom_dates?: { id?: string; label: string; date: string; reminder_enabled?: boolean }[];
  reminder_enabled: boolean;
  reminder_days_before: number[];
  reminder_time?: string | null;
  ocr_detected_preset?: string | null;
  ocr_confidence?: number | null;
  is_pinned?: boolean;
  force_create?: boolean;
  files: File[];
  thumbnails?: (File | null)[];
  file_roles?: string[];
}

export const documentService = {
  async getDocuments(params?: DocumentListParams): Promise<DocumentIndexResponse> {
    const res = await apiClient.get<{ success: boolean; data: DocumentIndexResponse }>(
      "/documents",
      { params }
    );
    return res.data.data;
  },

  async getDocument(id: number): Promise<VaultDocument> {
    const res = await apiClient.get<{ success: boolean; data: VaultDocument }>(
      `/documents/${id}`
    );
    return res.data.data;
  },

  async createDocument(payload: CreateDocumentPayload): Promise<VaultDocument> {
    const form = new FormData();
    form.append("ownership_type", payload.ownership_type);
    if (payload.family_id) form.append("family_id", String(payload.family_id));
    if (payload.holder_name) form.append("holder_name", payload.holder_name);
    form.append("preset_type", payload.preset_type);
    form.append("category", payload.category);
    form.append("title", payload.title);
    if (payload.issuing_authority) form.append("issuing_authority", payload.issuing_authority);
    if (payload.document_number) form.append("document_number", payload.document_number);
    if (payload.physical_location) form.append("physical_location", payload.physical_location);
    if (payload.notes) form.append("notes", payload.notes);
    if (payload.metadata && payload.metadata.length > 0) {
      form.append("metadata", JSON.stringify(payload.metadata));
    }
    if (payload.source_url) form.append("source_url", payload.source_url);

    form.append("validity_mode", payload.validity_mode);
    if (payload.issue_date) form.append("issue_date", payload.issue_date);
    if (payload.expiry_date) form.append("expiry_date", payload.expiry_date);
    if (payload.next_renewal_date) form.append("next_renewal_date", payload.next_renewal_date);
    if (payload.renewal_window_days != null) {
      form.append("renewal_window_days", String(payload.renewal_window_days));
    }
    if (payload.custom_dates && payload.custom_dates.length > 0) {
      form.append("custom_dates", JSON.stringify(payload.custom_dates));
    }

    form.append("reminder_enabled", payload.reminder_enabled ? "1" : "0");
    form.append("reminder_days_before", JSON.stringify(payload.reminder_days_before));
    if (payload.reminder_time) form.append("reminder_time", payload.reminder_time);
    if (payload.ocr_detected_preset) form.append("ocr_detected_preset", payload.ocr_detected_preset);
    if (payload.ocr_confidence != null) form.append("ocr_confidence", String(payload.ocr_confidence));
    if (payload.is_pinned != null) form.append("is_pinned", payload.is_pinned ? "1" : "0");
    if (payload.force_create) form.append("force_create", "1");

    const compressedFiles = await compressDocumentFiles(payload.files);
    compressedFiles.forEach((file, idx) => {
      form.append(`files[${idx}]`, file);
      const thumb = payload.thumbnails?.[idx];
      if (thumb) {
        form.append(`thumbnails[${idx}]`, thumb);
      }
      const role = payload.file_roles?.[idx];
      if (role) {
        form.append(`file_roles[${idx}]`, role);
      }
    });

    const res = await apiClient.post<{ success: boolean; data: VaultDocument }>(
      "/documents",
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    emitQuickSync(["documents", "quota"], { broadcast: true });
    return res.data.data;
  },

  async updateDocument(id: number, data: Partial<VaultDocument>): Promise<VaultDocument> {
    const res = await apiClient.put<{ success: boolean; data: VaultDocument }>(
      `/documents/${id}`,
      data
    );
    emitQuickSync(["documents"], { broadcast: true });
    return res.data.data;
  },

  async importFromLink(url: string): Promise<
    | {
        kind: "file";
        source_url: string;
        resolved_url: string;
        filename: string;
        mime_type: string;
        size_bytes: number;
        base64: string;
      }
    | {
        kind: "webpage";
        source_url: string;
        resolved_url: string;
        title: string;
        description: string;
        text_excerpt: string;
      }
  > {
    const res = await apiClient.post("/documents/import-link", { url });
    return res.data.data;
  },

  async uploadAdditionalFiles(
    id: number,
    options: {
      files: File[];
      thumbnails?: (File | null)[];
      file_roles?: string[];
      is_renewal?: boolean;
      issue_date?: string;
      expiry_date?: string;
      next_renewal_date?: string;
    }
  ): Promise<VaultDocument> {
    const form = new FormData();
    if (options.is_renewal) form.append("is_renewal", "1");
    if (options.issue_date) form.append("issue_date", options.issue_date);
    if (options.expiry_date) form.append("expiry_date", options.expiry_date);
    if (options.next_renewal_date) form.append("next_renewal_date", options.next_renewal_date);

    const compressedFiles = await compressDocumentFiles(options.files);
    compressedFiles.forEach((file, idx) => {
      form.append(`files[${idx}]`, file);
      const thumb = options.thumbnails?.[idx];
      if (thumb) form.append(`thumbnails[${idx}]`, thumb);
      const role = options.file_roles?.[idx];
      if (role) form.append(`file_roles[${idx}]`, role);
    });

    const res = await apiClient.post<{ success: boolean; data: VaultDocument }>(
      `/documents/${id}/files`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    emitQuickSync(["documents"], { broadcast: true });
    return res.data.data;
  },

  async deleteFile(docId: number, fileId: number): Promise<void> {
    await apiClient.delete(`/documents/${docId}/files/${fileId}`);
    emitQuickSync(["documents"], { broadcast: true });
  },

  async updateFileRole(
    docId: number,
    fileId: number,
    fileRole: "primary" | "front" | "back" | "supporting"
  ): Promise<void> {
    await apiClient.patch(`/documents/${docId}/files/${fileId}`, {
      file_role: fileRole,
    });
    emitQuickSync(["documents"], { broadcast: true });
  },

  async updateFileThumbnail(
    docId: number,
    fileId: number,
    thumbnailFile: File
  ): Promise<void> {
    const form = new FormData();
    form.append("thumbnail", thumbnailFile);
    await apiClient.post(`/documents/${docId}/files/${fileId}/thumbnail`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    emitQuickSync(["documents"], { broadcast: true });
  },

  async fetchThumbnailBlob(docId: number, fileId: number): Promise<Blob> {
    const res = await apiClient.get(`/documents/${docId}/files/${fileId}/thumbnail`, {
      responseType: "blob",
    });
    return res.data;
  },

  async fetchFileBlob(docId: number, fileId: number, download = false): Promise<Blob> {
    const res = await apiClient.get(`/documents/${docId}/files/${fileId}/content`, {
      params: download ? { download: 1 } : undefined,
      responseType: "blob",
    });
    return res.data;
  },

  async archiveDocument(id: number): Promise<void> {
    await apiClient.post(`/documents/${id}/archive`);
    emitQuickSync(["documents", "notifications"], { broadcast: true });
  },

  async checkDuplicate(payload: {
    preset_type: string;
    document_number?: string;
    holder_name?: string;
    title?: string;
  }): Promise<{
    duplicate: boolean;
    data: {
      match_reason: string;
      existing_document: {
        id: number;
        title: string;
        holder_name?: string | null;
        preset_type: string;
        document_number_masked?: string | null;
        expiry_date?: string | null;
      };
    } | null;
  }> {
    const res = await apiClient.post("/documents/check-duplicate", payload);
    return res.data;
  },

  async analyzeDocumentsWithAi<T = unknown>(
    files: File[]
  ): Promise<{ available: boolean; fallback: boolean; data?: T; message?: string }> {
    const form = new FormData();
    const batch = await compressFilesForAiScan(files.slice(0, 4));
    batch.forEach((file, idx) => {
      form.append(`files[${idx}]`, file);
    });
    form.append("filenames", batch.map((f) => f.name).join(" "));

    const res = await apiClient.post<{
      available: boolean;
      fallback: boolean;
      data?: T;
      message?: string;
    }>("/documents/analyze", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 35000,
    });
    return res.data;
  },

  async restoreDocument(id: number): Promise<void> {
    await apiClient.post(`/documents/${id}/restore`);
    emitQuickSync(["documents", "quota"], { broadcast: true });
  },

  async deleteDocument(id: number): Promise<void> {
    await apiClient.delete(`/documents/${id}`);
    emitQuickSync(["documents", "quota", "notifications"], { broadcast: true });
  },

  async createShareLink(
    id: number,
    options: {
      file_id?: number;
      file_ids?: number[];
      expires_in_minutes?: 15 | 60 | 1440 | 10080;
      max_views?: number | null;
      share_channel?: "secure_link" | "whatsapp" | "gmail";
    }
  ): Promise<{ id: number; share_url: string; expires_at: string; max_views: number | null }> {
    const res = await apiClient.post(`/documents/${id}/share-link`, options);
    return res.data.data;
  },

  async sendViaEmail(
    id: number,
    payload: { recipient_email: string; file_id?: number; note?: string }
  ): Promise<string> {
    const res = await apiClient.post(`/documents/${id}/share-email`, payload);
    return res.data.message;
  },

  async logClientShare(
    id: number,
    payload: {
      file_id?: number;
      file_ids?: number[];
      share_channel: "native_share" | "whatsapp" | "gmail" | "download";
    }
  ): Promise<void> {
    await apiClient.post(`/documents/${id}/share-log`, payload);
  },

  async revokeShareLink(docId: number, shareId: number): Promise<void> {
    await apiClient.delete(`/documents/${docId}/share-links/${shareId}`);
  },

  async resolveSharedToken(token: string): Promise<{
    title: string;
    holder_name?: string | null;
    preset_type: string;
    shared_by?: string | null;
    mime_type: string;
    file_size_bytes: number;
    original_filename: string;
    expires_at?: string | null;
    remaining_views?: number | null;
  }> {
    const res = await apiClient.get("/shared-documents/resolve", { params: { token } });
    return res.data.data;
  },

  getSharedStreamUrl(token: string, download = false): string {
    const base = apiClient.defaults.baseURL || "";
    return `${base}/shared-documents/stream?token=${encodeURIComponent(token)}${
      download ? "&download=1" : ""
    }`;
  },
};

export type { DocumentShareLog };
