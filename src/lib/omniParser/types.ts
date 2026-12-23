export type CaptureSource =
  | "android_notification"
  | "desktop_clip"
  | "receipt_ocr"
  | "manual_convert";

export type TargetModule =
  | "subscription"
  | "emi"
  | "utility"
  | "insurance"
  | "daily_expense"
  | "other";

export type BillingCycle =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "half_yearly"
  | "yearly"
  | "custom";

export interface OmniParserRule {
  id?: number;
  module: TargetModule;
  rule_key: string;
  display_name: string;
  category_slug?: string | null;
  keywords: string[];
  negative_keywords?: string[] | null;
  merchant_aliases?: string[] | null;
  default_billing_cycle?: BillingCycle | null;
  priority: number;
  is_active: boolean;
}

export interface CollectorInput {
  source: CaptureSource;
  source_app?: string | null;
  title?: string;
  text: string;
  timestamp?: string | Date;
}

export interface ExtractedEventData {
  amount: number;
  currency: string;
  merchant_name: string;
  transaction_date: string;
  transaction_type:
    | "autopay_mandate"
    | "emi_debit"
    | "renewal"
    | "subscription_active"
    | "payment_success"
    | "debit";
  billing_cycle: BillingCycle;
  category_slug?: string | null;
  is_trial_trap?: boolean;
  emi_hint?: {
    tenure_months?: number;
    lender?: string;
    original_loan_amount?: number;
    interest_rate?: number;
    first_emi_date?: string;
    loan_start_date?: string;
    due_day?: number;
    loan_name?: string;
    loan_category?: string;
    loan_reference?: string;
    processing_fee?: number;
    paid_emis_count?: number;
    payment_method?: string;
    debit_bank_name?: string;
    debit_account_number?: string;
  } | null;
}

export interface ParsedFinancialEvent {
  engine?: "gemini_vision" | "local_ocr";
  is_mixed_documents?: boolean;
  conflict_reason?: string;
  accepted: boolean;
  reject_reason?: string;
  source: CaptureSource;
  source_app?: string | null;
  suggested_module: TargetModule;
  confidence_score: number;
  detected_at: string;
  fingerprint: string;
  extracted_data?: ExtractedEventData;
}
