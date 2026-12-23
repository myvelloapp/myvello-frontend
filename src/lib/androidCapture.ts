"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";
import { detectedEventService, type IngestEventPayload } from "@/services/detectedEventService";

export interface AndroidQueuedEvent {
  source: "android_notification";
  source_app: string;
  suggested_module: "subscription" | "emi";
  confidence_score: number;
  detected_at: string;
  extracted_data: {
    amount: number;
    currency: string;
    merchant_name: string;
    transaction_date: string;
    transaction_type: "autopay_mandate" | "emi_debit" | "renewal" | "subscription_active" | "payment_success" | "debit";
    billing_cycle: "daily" | "weekly" | "monthly" | "quarterly" | "half_yearly" | "yearly" | "custom";
    category_slug?: string;
    is_trial_trap?: boolean;
    emi_hint?: { tenure_months?: number; lender?: string } | null;
  };
}

export interface OmniCapturePluginInterface {
  isPermissionGranted(): Promise<{ granted: boolean }>;
  openPermissionSettings(): Promise<{ opened: boolean }>;
  getPendingEvents(): Promise<{ events: AndroidQueuedEvent[] }>;
  clearSyncedEvents(options: { count: number }): Promise<{ cleared: boolean }>;
  addListener(
    eventName: "onFinancialEventDetected",
    listenerFunc: (event: AndroidQueuedEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const OmniCapture = registerPlugin<OmniCapturePluginInterface>("OmniCapture");

export function isAndroidNative(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export async function getAndroidNotificationAccessStatus(): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    const res = await OmniCapture.isPermissionGranted();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function openAndroidNotificationAccessSettings(): Promise<void> {
  if (!isAndroidNative()) return;
  await OmniCapture.openPermissionSettings();
}

/**
 * Flush queued structured events captured by Android's native NotificationListenerService
 * to the MyVello backend (zero raw notification text is ever stored or transmitted).
 */
export async function syncAndroidCapturedEvents(): Promise<number> {
  if (!isAndroidNative()) return 0;

  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("myvello_token") : null;
    if (!token) return 0;

    const { events } = await OmniCapture.getPendingEvents();
    if (!events || events.length === 0) return 0;

    const payload: IngestEventPayload[] = events.map((ev) => ({
      source: "android_notification",
      source_app: ev.source_app,
      suggested_module: ev.suggested_module,
      confidence_score: ev.confidence_score,
      detected_at: ev.detected_at,
      extracted_data: ev.extracted_data,
    }));

    await detectedEventService.ingest(payload);
    await OmniCapture.clearSyncedEvents({ count: events.length });
    return events.length;
  } catch (err) {
    console.warn("Failed to sync Android captured events:", err);
    return 0;
  }
}

export { OmniCapture };
