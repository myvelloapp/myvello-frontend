import { apiClient } from "@/lib/api";
import { compressFilesForAiScan } from "@/lib/compressDocumentFile";
import { emitQuickSync } from "@/lib/quickSync";
import {
  omniParser,
  type CaptureSource,
  type ExtractedEventData,
  type OmniParserRule,
  type ParsedFinancialEvent,
  type TargetModule,
} from "@/lib/omniParser";

export interface ReconcileMatch {
  entity_type: "subscription" | "emi";
  entity_id: number;
  schedule_id?: number | null;
  title: string;
  subtitle: string;
  expected_amount: number;
  next_due_date?: string | null;
}

export interface DetectedEventRecord {
  id: number;
  user_id: number;
  family_id?: number | null;
  source: CaptureSource;
  source_app?: string | null;
  event_fingerprint: string;
  extracted_data: ExtractedEventData;
  suggested_module: TargetModule;
  confidence_score: number;
  status: "pending_review" | "approved" | "auto_approved" | "ignored" | "duplicate";
  approved_entity_type?: string | null;
  approved_entity_id?: number | null;
  detected_at: string;
  reviewed_at?: string | null;
  reconcile_match?: ReconcileMatch | null;
}

export interface DetectedEventsListResponse {
  events: DetectedEventRecord[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  summary: {
    pending_review: number;
    approved: number;
    ignored: number;
    total: number;
  };
}

export interface SubscriptionTemplateItem {
  id: string;
  module: "subscription";
  name: string;
  merchant: string;
  category_slug: string;
  amount: number;
  currency: string;
  billing_cycle: string;
  logo_color: string;
  short_code: string;
  plans: Array<{ label: string; amount: number; cycle: string }>;
}

export interface EmiTemplateItem {
  id: string;
  module: "emi";
  loan_name: string;
  lender_name: string;
  loan_category: string;
  emi_amount: number;
  loan_tenure_months: number;
  due_day: number;
  logo_color: string;
  short_code: string;
}

export interface PopularTemplatesResponse {
  subscriptions: SubscriptionTemplateItem[];
  emis: EmiTemplateItem[];
}

export interface IngestEventPayload {
  source: CaptureSource;
  source_app?: string | null;
  suggested_module: TargetModule;
  confidence_score: number;
  detected_at?: string;
  auto_approve?: boolean;
  force_create?: boolean;
  extracted_data: ExtractedEventData;
}

/**
 * Temporary fake Smart Discoveries for visual testing.
 * - Always enabled in local dev (`NODE_ENV !== "production"`).
 * - On live production, strictly opt-in per browser via `?demo_discoveries=1`
 *   (stored in localStorage; disable via `?demo_discoveries=0`) so real users never see fake bills.
 */
const ENABLE_DEV_FAKE_DISCOVERIES = true;
const DEMO_DISCOVERIES_STORAGE_KEY = "myvello_demo_discoveries";
const devDismissedDiscoveryIds = new Set<number>();
let devShowingFakeDiscoveries = false;

function buildDevFakeDiscoveries(): DetectedEventRecord[] {
  const now = Date.now();
  return [
    {
      id: -101,
      user_id: 0,
      source: "android_notification",
      source_app: "PhonePe",
      event_fingerprint: "dev-fake-netflix-101",
      suggested_module: "subscription",
      confidence_score: 0.96,
      status: "pending_review",
      detected_at: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      extracted_data: {
        merchant_name: "Netflix Standard",
        amount: 649,
        currency: "INR",
        transaction_date: "2027-01-02",
        transaction_type: "autopay_mandate",
        billing_cycle: "monthly",
        category_slug: "streaming",
      },
    },
    {
      id: -102,
      user_id: 0,
      source: "receipt_ocr",
      source_app: "Gmail",
      event_fingerprint: "dev-fake-hdfc-102",
      suggested_module: "emi",
      confidence_score: 0.94,
      status: "pending_review",
      detected_at: new Date(now - 22 * 60 * 60 * 1000).toISOString(),
      extracted_data: {
        merchant_name: "HDFC Bank",
        amount: 8450,
        currency: "INR",
        transaction_date: "2027-01-01",
        transaction_type: "emi_debit",
        billing_cycle: "monthly",
        emi_hint: {
          loan_name: "HDFC Auto Loan EMI",
          lender: "HDFC Bank",
          loan_category: "Vehicle Loan",
          tenure_months: 48,
        },
      },
    },
    {
      id: -103,
      user_id: 0,
      source: "desktop_clip",
      source_app: "Chrome",
      event_fingerprint: "dev-fake-spotify-103",
      suggested_module: "subscription",
      confidence_score: 0.91,
      status: "pending_review",
      detected_at: new Date(now - 52 * 60 * 60 * 1000).toISOString(),
      extracted_data: {
        merchant_name: "Spotify Family",
        amount: 179,
        currency: "INR",
        transaction_date: "2026-12-30",
        transaction_type: "renewal",
        billing_cycle: "monthly",
        category_slug: "music",
      },
    },
  ];
}

function getActiveDevFakeDiscoveries(suggestedModule?: string): DetectedEventRecord[] {
  return buildDevFakeDiscoveries().filter((ev) => {
    if (devDismissedDiscoveryIds.has(ev.id)) return false;
    if (suggestedModule && suggestedModule !== "all" && ev.suggested_module !== suggestedModule) {
      return false;
    }
    return true;
  });
}

function isDevFakeModeEnabled(): boolean {
  if (!ENABLE_DEV_FAKE_DISCOVERIES) return false;
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryFlag = params.get("demo_discoveries");
      if (queryFlag === "1") {
        window.localStorage.setItem(DEMO_DISCOVERIES_STORAGE_KEY, "1");
        return true;
      }
      if (queryFlag === "0") {
        window.localStorage.removeItem(DEMO_DISCOVERIES_STORAGE_KEY);
        devDismissedDiscoveryIds.clear();
        return false;
      }
      if (window.localStorage.getItem(DEMO_DISCOVERIES_STORAGE_KEY) === "1") {
        return true;
      }
    } catch {
      // ignore storage errors
    }
  }
  return process.env.NODE_ENV !== "production";
}

export const detectedEventService = {
  async getRules(): Promise<OmniParserRule[]> {
    const res = await apiClient.get<{
      success: boolean;
      data: { rules: OmniParserRule[]; version: string };
    }>("/omni-parser/rules");
    return res.data.data.rules;
  },

  async getTemplates(): Promise<PopularTemplatesResponse> {
    const res = await apiClient.get<{
      success: boolean;
      data: PopularTemplatesResponse;
    }>("/omni-parser/templates");
    return res.data.data;
  },

  async getEvents(params?: {
    status?: string;
    suggested_module?: string;
    page?: number;
    per_page?: number;
  }): Promise<DetectedEventsListResponse> {
    const res = await apiClient.get<{
      success: boolean;
      data: DetectedEventsListResponse;
    }>("/detected-events", { params });
    const data = res.data.data;
    if (
      isDevFakeModeEnabled() &&
      (!params?.status || params.status === "pending_review") &&
      (data.events?.length ?? 0) === 0
    ) {
      const fake = getActiveDevFakeDiscoveries(params?.suggested_module);
      devShowingFakeDiscoveries = fake.length > 0;
      return {
        ...data,
        events: fake,
        summary: {
          ...data.summary,
          pending_review: fake.length,
          total: fake.length,
        },
      };
    }
    devShowingFakeDiscoveries = false;
    return data;
  },

  async ingest(eventOrBatch: IngestEventPayload | IngestEventPayload[]): Promise<{
    queued: DetectedEventRecord[];
    auto_approved: DetectedEventRecord[];
    duplicates_collapsed: number;
  }> {
    const body = Array.isArray(eventOrBatch) ? { events: eventOrBatch } : eventOrBatch;
    const res = await apiClient.post<{
      success: boolean;
      message: string;
      data: {
        queued: DetectedEventRecord[];
        auto_approved: DetectedEventRecord[];
        duplicates_collapsed: number;
      };
    }>("/detected-events", body);
    return res.data.data;
  },

  async approve(
    id: number,
    overrides?: Record<string, unknown>
  ): Promise<{ module: string; action: string; event: DetectedEventRecord }> {
    if (isDevFakeModeEnabled() && id < 0) {
      devDismissedDiscoveryIds.add(id);
      const fake = buildDevFakeDiscoveries().find((ev) => ev.id === id) || buildDevFakeDiscoveries()[0];
      emitQuickSync(["discoveries", "notifications"], { broadcast: true });
      return { module: fake.suggested_module, action: "approved", event: fake };
    }
    const res = await apiClient.post<{
      success: boolean;
      data: { module: string; action: string; event: DetectedEventRecord };
    }>(`/detected-events/${id}/approve`, overrides || {});
    const mod = res.data.data?.module;
    emitQuickSync(
      mod === "emi"
        ? ["discoveries", "emis", "calendar", "quota", "notifications"]
        : mod === "subscription"
        ? ["discoveries", "subscriptions", "subscription_calendar", "quota", "notifications"]
        : ["discoveries", "emis", "subscriptions", "quota", "notifications"],
      { broadcast: true }
    );
    return res.data.data;
  },

  async reconcile(
    id: number,
    entityType: "subscription" | "emi",
    entityId: number
  ): Promise<{ module: string; action: string; event: DetectedEventRecord }> {
    if (isDevFakeModeEnabled() && id < 0) {
      devDismissedDiscoveryIds.add(id);
      const fake = buildDevFakeDiscoveries().find((ev) => ev.id === id) || buildDevFakeDiscoveries()[0];
      emitQuickSync(["discoveries", "notifications"], { broadcast: true });
      return { module: entityType, action: "reconciled", event: fake };
    }
    const res = await apiClient.post<{
      success: boolean;
      data: { module: string; action: string; event: DetectedEventRecord };
    }>(`/detected-events/${id}/reconcile`, {
      entity_type: entityType,
      entity_id: entityId,
    });
    emitQuickSync(
      entityType === "emi"
        ? ["discoveries", "emis", "calendar", "payments", "notifications"]
        : ["discoveries", "subscriptions", "subscription_calendar", "payments", "notifications"],
      { broadcast: true }
    );
    return res.data.data;
  },

  async approveAll(params?: {
    event_ids?: number[];
    suggested_module?: "subscription" | "emi" | "all";
    ownership_type?: "personal" | "family_shared";
    family_id?: number;
  }): Promise<{ approved_count: number }> {
    if (isDevFakeModeEnabled() && devShowingFakeDiscoveries) {
      const fake = getActiveDevFakeDiscoveries(params?.suggested_module);
      fake.forEach((ev) => devDismissedDiscoveryIds.add(ev.id));
      devShowingFakeDiscoveries = false;
      emitQuickSync(["discoveries", "notifications"], { broadcast: true });
      return { approved_count: fake.length };
    }
    const res = await apiClient.post<{
      success: boolean;
      data: { approved_count: number };
    }>("/detected-events/approve-all", params || {});
    emitQuickSync(
      ["discoveries", "emis", "subscriptions", "calendar", "subscription_calendar", "quota", "notifications"],
      { broadcast: true }
    );
    return res.data.data;
  },

  async ignore(id: number): Promise<DetectedEventRecord> {
    if (isDevFakeModeEnabled() && id < 0) {
      devDismissedDiscoveryIds.add(id);
      const fake = buildDevFakeDiscoveries().find((ev) => ev.id === id) || buildDevFakeDiscoveries()[0];
      emitQuickSync(["discoveries", "notifications"], { broadcast: true });
      return { ...fake, status: "ignored" };
    }
    const res = await apiClient.post<{ success: boolean; data: DetectedEventRecord }>(
      `/detected-events/${id}/ignore`
    );
    emitQuickSync(["discoveries", "notifications"], { broadcast: true });
    return res.data.data;
  },

  async deleteEvent(id: number): Promise<void> {
    if (isDevFakeModeEnabled() && id < 0) {
      devDismissedDiscoveryIds.add(id);
      emitQuickSync(["discoveries", "notifications"], { broadcast: true });
      return;
    }
    await apiClient.delete(`/detected-events/${id}`);
    emitQuickSync(["discoveries", "notifications"], { broadcast: true });
  },

  async analyzeReceiptWithAi(
    files: File[],
    mode: "auto" | "emi" | "subscription" = "auto"
  ): Promise<{
    available: boolean;
    fallback: boolean;
    data?: ParsedFinancialEvent;
    message?: string;
  }> {
    const form = new FormData();
    const batch = await compressFilesForAiScan(files.slice(0, 4));
    batch.forEach((file, idx) => {
      form.append(`files[${idx}]`, file);
    });
    form.append("mode", mode);
    form.append("filenames", batch.map((f) => f.name).join(" "));

    const res = await apiClient.post<{
      available: boolean;
      fallback: boolean;
      data?: ParsedFinancialEvent;
      message?: string;
    }>("/omni-parser/analyze", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 35000,
    });
    return res.data;
  },
};

/**
 * Shared smart hybrid financial receipt/statement analyzer for EMIs & Subscriptions:
 *  1. Primary: Backend Gemini Vision AI (in-memory only, multilingual, zero-noise JSON)
 *  2. Fallback: On-device Tesseract OCR + omniParser rule engine (offline / no-key safe)
 */
export async function parseFinancialFilesSmart(
  files: File[],
  options: {
    mode: "auto" | "emi" | "subscription";
    sourceApp?: string;
    enhanceDocument?: boolean;
    onProgress?: (status: string) => void;
  }
): Promise<{ parsed: ParsedFinancialEvent; rawText: string }> {
  const defaultSource =
    files.length === 1 && files[0].name.toLowerCase().endsWith(".pdf")
      ? "pdf_dropzone"
      : files.length > 1
      ? "multi_image_ocr"
      : "image_ocr";

  try {
    options.onProgress?.(
      options.mode === "emi"
        ? "Analyzing loan / EMI document with Vision AI..."
        : options.mode === "subscription"
        ? "Analyzing subscription receipt with Vision AI..."
        : "Analyzing receipt with Vision AI..."
    );
    const aiRes = await detectedEventService.analyzeReceiptWithAi(files, options.mode);
    if (aiRes && !aiRes.fallback && aiRes.data) {
      return {
        parsed: {
          ...aiRes.data,
          engine: "gemini_vision",
          source_app: aiRes.data.source_app || options.sourceApp || defaultSource,
        },
        rawText: "",
      };
    }
  } catch {
    // Gracefully fall back to on-device OCR if offline, rate-limited, or unconfigured
  }

  options.onProgress?.("Switching to on-device scan...");
  const { extractTextFromReceiptFiles } = await import("@/lib/omniParser/receiptExtractor");
  const text = await extractTextFromReceiptFiles(files, options.onProgress, {
    enhanceDocument: options.enhanceDocument,
  });

  const parsed = omniParser.parse(
    {
      source: "receipt_ocr",
      source_app: options.sourceApp || defaultSource,
      text,
      timestamp: new Date(),
    },
    true
  );

  return {
    parsed: {
      ...parsed,
      engine: "local_ocr",
    },
    rawText: text,
  };
}
