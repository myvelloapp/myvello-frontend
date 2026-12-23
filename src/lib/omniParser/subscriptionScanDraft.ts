import type { ExtractedEventData } from "./types";

export interface ScannedSubscriptionDraft {
  discoveryId?: number;
  source?: string;
  merchant?: string;
  name?: string;
  categorySlug?: string;
  amount?: number;
  currency?: string;
  billingCycle?: string;
  startDate?: string;
  notes?: string;
}

const SUB_DRAFT_STORAGE_KEY = "myvello_scanned_subscription_draft";

export function buildSubscriptionDraftFromEvent(
  data: ExtractedEventData,
  meta?: { discoveryId?: number; source?: string }
): ScannedSubscriptionDraft {
  return {
    discoveryId: meta?.discoveryId,
    source: meta?.source,
    merchant: data.merchant_name,
    name: data.merchant_name,
    categorySlug: data.category_slug || undefined,
    amount: data.amount,
    currency: data.currency || "INR",
    billingCycle: data.billing_cycle || "monthly",
    startDate: data.transaction_date || new Date().toISOString().split("T")[0],
    notes: meta?.source
      ? `Pre-filled via ${meta.source.replace(/_/g, " ")}`
      : "Pre-filled via On-Device Scanner",
  };
}

export function saveScannedSubscriptionDraft(
  draft: ScannedSubscriptionDraft
): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SUB_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota issues
  }
}

export function readScannedSubscriptionDraft(): ScannedSubscriptionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SUB_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScannedSubscriptionDraft;
  } catch {
    return null;
  }
}

export function clearScannedSubscriptionDraft(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SUB_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
