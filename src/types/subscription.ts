export type SubscriptionStatus = "active" | "paused" | "cancelled" | "archived";
export type OwnershipType = "personal" | "family_shared";
export type SubscriptionRenewalMode = "auto" | "from_payment" | "preserve_anchor";
export type BillingCycle =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "half_yearly"
  | "yearly"
  | "custom";

export interface SubscriptionCategory {
  id: number;
  user_id?: number | null;
  name: string;
  slug: string;
  icon?: string | null;
  color?: string | null;
  is_active?: boolean;
}

export interface Subscription {
  id: number;
  user_id: number;
  family_id?: number | null;
  category_id?: number | null;
  ownership_type: OwnershipType;
  name: string;
  merchant: string;
  description?: string | null;
  logo_url?: string | null;
  website_url?: string | null;
  amount: number;
  currency: string;
  billing_cycle: BillingCycle;
  billing_interval: number;
  start_date: string;
  next_payment_date: string;
  expiry_date?: string | null;
  payment_method?: string | null;
  debit_bank_name?: string | null;
  debit_account_number?: string | null;
  auto_renewal: boolean;
  status: SubscriptionStatus;
  source:
    | "manual"
    | "android_notification"
    | "desktop_clip"
    | "receipt_ocr"
    | "manual_convert"
    | "template"
    | "myvello_billing";
  reminder_enabled: boolean;
  reminder_days_before?: number[] | null;
  reminder_time?: string | null;
  effective_reminder_time?: string;
  is_custom_reminder_time?: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;

  monthly_equivalent?: number;
  annual_equivalent?: number;
  converted_currency?: string;
  converted_amount?: number;
  converted_monthly_equivalent?: number;
  converted_annual_equivalent?: number;
  fx_rate?: number;
  days_until_due?: number;
  category?: SubscriptionCategory | null;
  family?: {
    id: number;
    name: string;
    members?: Array<{
      id: number;
      user_id: number;
      role?: string;
      user?: { id: number; name: string; email?: string; profile_photo?: string | null };
    }>;
  } | null;
  user?: { id: number; name: string; email: string; profile_photo?: string | null } | null;
  payments?: SubscriptionPayment[];
  price_histories?: SubscriptionPriceHistory[];
  payment_summary?: {
    total_paid: number;
    total_payments_count: number;
    paid_count: number;
    failed_count: number;
    refunded_count: number;
    last_payment_date?: string | null;
    last_payment_amount?: number | null;
    next_expected_payment_date?: string | null;
    next_expected_amount?: number | null;
  };
}

export interface SubscriptionPayment {
  id: number;
  subscription_id: number;
  amount: number;
  currency: string;
  payment_date: string;
  payment_status: "paid" | "pending" | "failed" | "refunded";
  payment_method?: string | null;
  reference_number?: string | null;
  source: string;
  notes?: string | null;
  created_at: string;
  subscription?: {
    id: number;
    name: string;
    merchant: string;
  };
}

export interface SubscriptionPriceHistory {
  id: number;
  subscription_id: number;
  old_amount: number;
  new_amount: number;
  currency: string;
  effective_date: string;
  change_reason?: string | null;
  created_at: string;
}

export interface SubscriptionDashboardSummary {
  active_count: number;
  paused_count: number;
  cancelled_count: number;
  total_count: number;
  monthly_spend: number;
  annual_spend: number;
  has_multi_currency?: boolean;
  currency?: string;
  fx_source?: string;
  fx_updated_at?: string | null;
  pending_discoveries_count: number;
  next_payment_hero: {
    id: number;
    name: string;
    merchant: string;
    amount: number;
    currency: string;
    converted_amount?: number;
    converted_currency?: string;
    due_date: string;
    days_remaining: number;
    status: "today" | "urgent" | "soon" | "upcoming";
    category: SubscriptionCategory | null;
  } | null;
  upcoming_payments_7_days?: Subscription[];
  upcoming_30_days_count: number;
  metrics?: {
    active_count: number;
    paused_count: number;
    monthly_recurring_spend: number;
    annual_recurring_spend: number;
    upcoming_7_days_count: number;
    upcoming_30_days_count: number;
    pending_discoveries_count: number;
    has_multi_currency?: boolean;
    currency: string;
  };
}

export interface SubscriptionCalendarData {
  month: string;
  month_label: string;
  currency?: string;
  total_due: number;
  due_count: number;
  days: Record<
    string,
    Array<{
      id: number;
      name: string;
      merchant: string;
      amount: number;
      currency: string;
      converted_amount?: number;
      converted_currency?: string;
      status: string;
      billing_cycle: string;
      category: SubscriptionCategory | null;
      logo_url?: string | null;
      website_url?: string | null;
    }>
  >;
}

export interface SubscriptionWasteAlert {
  type: "duplicate" | "price_increase" | "high_expense" | "price_hike" | "high_cost";
  title: string;
  message: string;
  severity: "high" | "medium" | "low" | "warning" | "info";
  subscription_id?: number | null;
  subscriptions?: Array<{ id: number; name: string; amount: number }>;
}

export interface SubscriptionAnalyticsData {
  total_monthly_spend: number;
  total_annual_spend: number;
  categories: Array<{
    category_id: number;
    name: string;
    category?: string;
    color: string;
    icon?: string;
    count: number;
    monthly_spend: number;
    percentage: number;
  }>;
  top_merchants: Array<{
    merchant: string;
    count: number;
    monthly_spend: number;
    percentage: number;
  }>;
  billing_cycles: Array<{
    cycle: string;
    count: number;
    monthly_spend: number;
  }>;
  monthly_projection: Array<{
    month: string;
    label: string;
    projected_spend: number;
  }>;
  waste_detector: SubscriptionWasteAlert[];
  member_breakdown?: Array<{
    user_id: number;
    name: string;
    email?: string | null;
    count: number;
    monthly_spend: number;
    percentage: number;
  }>;
}
