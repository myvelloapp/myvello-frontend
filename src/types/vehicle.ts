export type VehicleClass =
  | "private_car"
  | "two_wheeler"
  | "commercial_taxi"
  | "commercial_goods";

export type VehicleDocType =
  | "rc"
  | "insurance"
  | "puc"
  | "fitness"
  | "permit"
  | "tax"
  | "service_bill"
  | "other";

export type VehicleUrgencyStatus =
  | "expired"
  | "expiring_soon"
  | "valid"
  | "incomplete"
  | "archived";

export interface VehicleDocumentItem {
  id: number;
  vehicle_id: number;
  doc_type: VehicleDocType;
  title: string;
  reference_number?: string | null;
  issuer_name?: string | null;
  issue_date?: string | null;
  expiry_date?: string | null;
  notes?: string | null;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  has_thumbnail: boolean;
  version_number: number;
  is_current: boolean;
  created_at?: string;
}

export interface VehicleChallanItem {
  id: number;
  vehicle_id: number;
  challan_number?: string | null;
  offense_description: string;
  location?: string | null;
  amount: number | string;
  issued_date?: string | null;
  status: "pending" | "paid" | "disputed";
  paid_date?: string | null;
  source: "manual" | "sms" | "api" | "scan";
  notes?: string | null;
  created_at?: string;
}

export interface VehicleFastagLogItem {
  id: number;
  vehicle_id: number;
  entry_type: "toll" | "recharge" | "adjustment";
  amount: number | string;
  balance_after?: number | string | null;
  plaza_name?: string | null;
  transaction_date?: string | null;
  source: "manual" | "sms" | "api";
  notes?: string | null;
  created_at?: string;
}

export interface VehicleLifecycle {
  target_key: string | null;
  target_date: string | null;
  target_date_label: string;
  days_until_due: number | null;
  urgency_status: VehicleUrgencyStatus;
}

export interface VehicleCompliance {
  mandatory_types: VehicleDocType[];
  uploaded_types: VehicleDocType[];
  missing_types: VehicleDocType[];
  uploaded_count: number;
  total_required: number;
  is_complete: boolean;
  nudges_dismissed: boolean;
  nudges_sent: number;
  last_nudged_at: string | null;
}

export interface VehicleShareLogItem {
  id: number;
  share_channel: "secure_link" | "native_share" | "download" | "whatsapp" | "gmail";
  document_ids: number[];
  expires_at?: string | null;
  max_views?: number | null;
  view_count: number;
  revoked_at?: string | null;
  created_at: string;
}

export interface Vehicle {
  id: number;
  user_id: number;
  family_id?: number | null;
  family?: { id: number; name: string } | null;
  ownership_type: "personal" | "family_shared";
  registration_number: string;
  formatted_plate: string;
  rto_code?: string | null;
  rto_office?: string | null;
  state_name?: string | null;
  vehicle_class: VehicleClass;
  is_commercial: boolean;
  nickname?: string | null;
  maker?: string | null;
  model?: string | null;
  catalog_image_slug?: string | null;
  image_url?: string | null;
  dominant_tint?: string | null;
  variant?: string | null;
  fuel_type?: string | null;
  color?: string | null;
  manufacture_year?: number | null;
  owner_name?: string | null;
  financier_name?: string | null;
  chassis_masked?: string | null;
  engine_masked?: string | null;
  chassis_number?: string | null;
  engine_number?: string | null;
  registration_date?: string | null;
  rc_valid_upto?: string | null;
  fitness_valid_upto?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  insurance_valid_upto?: string | null;
  puc_valid_upto?: string | null;
  permit_type?: string | null;
  permit_valid_upto?: string | null;
  tax_valid_upto?: string | null;
  fastag_bank?: string | null;
  fastag_balance?: number | null;
  fastag_status?: string | null;
  odometer_km?: number | null;
  reminder_enabled: boolean;
  reminder_days_before: number[];
  reminder_time?: string | null;
  api_provider?: string | null;
  api_cached_at?: string | null;
  notes?: string | null;
  extra_fields?: Array<{ label: string; value: string }>;
  milestone_dates?: Array<{ label: string; date: string }>;
  status: "active" | "sold" | "archived";
  documents_count: number;
  pending_challans_count: number;
  pending_challans_amount: number;
  lifecycle: VehicleLifecycle;
  compliance?: VehicleCompliance;
  documents?: VehicleDocumentItem[];
  challans?: VehicleChallanItem[];
  fastag_logs?: VehicleFastagLogItem[];
  share_logs?: VehicleShareLogItem[];
  created_at?: string;
  updated_at?: string;
}

export interface VehicleStats {
  total_count: number;
  attention_count: number;
  pending_challans_count: number;
  pending_challans_amount: number;
  total_fastag_balance: number;
  commercial_count: number;
}

export interface VehicleIndexResponse {
  vehicles: Vehicle[];
  stats: VehicleStats;
  lookup_provider_configured: boolean;
  lookup_provider: string;
}

export interface RtoDecodeResult {
  registration_number: string;
  formatted_plate: string;
  state_code: string | null;
  state_name: string | null;
  rto_code: string | null;
  rto_office: string | null;
  is_bh_series: boolean;
}

export interface VehicleLookupResponse {
  provider_configured: boolean;
  provider: string;
  rto: RtoDecodeResult;
  vehicle: Partial<Vehicle> | null;
  message?: string;
}

export interface VehicleImageCandidate {
  title: string;
  thumb_url: string;
  image_url: string;
  source_url: string;
  width: number;
  height: number;
  mime?: string;
  proxy_url?: string;
  proxy_sig?: string;
}

export interface VehicleImageAutoResolveResponse {
  status: "cached" | "candidate" | "none";
  provider: "serper" | "google_cse" | "wikimedia" | "user_upload" | "gemini" | "none";
  match_level?: string;
  matched_query?: string;
  slug: string | null;
  image_url: string | null;
  dominant_tint?: string | null;
  candidate: VehicleImageCandidate | null;
  candidates?: VehicleImageCandidate[];
}

export interface VehicleImageCandidatesResponse {
  slug: string | null;
  cached_url: string | null;
  cached_source?: string | null;
  candidates: VehicleImageCandidate[];
}
