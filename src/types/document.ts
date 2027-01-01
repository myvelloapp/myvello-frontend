export type DocumentPresetType =
  | "aadhaar"
  | "pan"
  | "driving_licence"
  | "passport"
  | "voter_id"
  | "gst_certificate"
  | "marriage_certificate"
  | "birth_certificate"
  | "ration_card"
  | "education_certificate"
  | "insurance_policy"
  | "property_legal"
  | "custom";

export type DocumentCategory =
  | "identity"
  | "certificates"
  | "education"
  | "health_insurance"
  | "legal_property"
  | "other";

export type DocumentValidityMode = "expirable" | "periodic_update" | "lifetime";

export type DocumentUrgencyStatus =
  | "expired"
  | "expiring_soon"
  | "update_due"
  | "valid"
  | "lifetime"
  | "archived";

export interface DocumentCustomDate {
  id: string;
  label: string;
  date: string;
  reminder_enabled?: boolean;
}

export interface DocumentMetadataField {
  key: string;
  label: string;
  value: string;
}

export interface DocumentFileMeta {
  id: number;
  file_role: "primary" | "front" | "back" | "supporting" | "archived_version";
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  has_thumbnail: boolean;
  original_filename: string;
  version_number?: number;
  is_current?: boolean;
  created_at?: string;
}

export interface DocumentShareLog {
  id: number;
  document_file_id?: number | null;
  shared_file_ids?: number[];
  share_channel: "native_share" | "whatsapp" | "gmail" | "email_dispatch" | "secure_link" | "download";
  recipient_email?: string | null;
  expires_at?: string | null;
  max_views?: number | null;
  view_count: number;
  revoked_at?: string | null;
  created_at: string;
}

export interface DocumentLifecycleState {
  target_date: string | null;
  target_date_label: string;
  days_until_due: number | null;
  urgency_status: DocumentUrgencyStatus;
  passport_travel_warning: boolean;
}

export interface VaultDocument {
  id: number;
  user_id: number;
  family_id?: number | null;
  ownership_type: "personal" | "family_shared";
  holder_name?: string | null;
  preset_type: DocumentPresetType;
  category: DocumentCategory;
  title: string;
  issuing_authority?: string | null;
  document_number_masked?: string | null;
  document_number?: string | null;
  has_document_number: boolean;
  has_physical_location: boolean;
  physical_location?: string | null;
  notes?: string | null;
  metadata?: DocumentMetadataField[];
  source_url?: string | null;
  validity_mode: DocumentValidityMode;
  issue_date?: string | null;
  expiry_date?: string | null;
  next_renewal_date?: string | null;
  renewal_window_days?: number | null;
  custom_dates: DocumentCustomDate[];
  reminder_enabled: boolean;
  reminder_days_before: number[];
  reminder_time?: string | null;
  ocr_detected_preset?: string | null;
  ocr_confidence?: number | null;
  status: "active" | "archived";
  is_pinned: boolean;
  can_edit: boolean;
  family?: { id: number; name: string } | null;
  owner?: { id: number; name: string; email?: string } | null;
  primary_file?: DocumentFileMeta | null;
  files_count: number;
  files: DocumentFileMeta[];
  all_files?: DocumentFileMeta[];
  share_logs?: DocumentShareLog[];
  lifecycle: DocumentLifecycleState;
  created_at?: string;
  updated_at?: string;
}

export interface DocumentVaultStats {
  total_count: number;
  expiring_soon_count: number;
  expired_count: number;
  update_due_count: number;
  attention_count: number;
  lifetime_count: number;
  family_shared_count: number;
}

export interface DocumentIndexResponse {
  documents: VaultDocument[];
  stats: DocumentVaultStats;
}
