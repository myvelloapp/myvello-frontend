"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Smartphone,
  Upload,
  Sparkles,
  Check,
  CheckCheck,
  Edit2,
  EyeOff,
  AlertTriangle,
  ArrowRightLeft,
  Monitor,
  FileText,
  Zap,
  RefreshCw,
} from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
import { buildDraftFromExtractedEvent, saveScannedEmiDraft } from "@/lib/omniParser";
import {
  getAndroidNotificationAccessStatus,
  isAndroidNative,
  openAndroidNotificationAccessSettings,
  syncAndroidCapturedEvents,
} from "@/lib/androidCapture";

interface SmartDiscoveriesPanelProps {
  events: DetectedEventRecord[];
  moduleFilter?: "all" | "subscription" | "emi";
  onRefresh: () => void;
  onOpenDropzone: () => void;
  onOpenTemplates: () => void;
  onEditSubscriptionEvent?: (event: DetectedEventRecord) => void;
  onEditEmiEvent?: (event: DetectedEventRecord) => void;
}

export function SmartDiscoveriesPanel({
  events,
  moduleFilter = "all",
  onRefresh,
  onOpenDropzone,
  onOpenTemplates,
  onEditSubscriptionEvent,
  onEditEmiEvent,
}: SmartDiscoveriesPanelProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [approvingAll, setApprovingAll] = useState(false);
  const [androidNative, setAndroidNative] = useState(false);
  const [androidGranted, setAndroidGranted] = useState(false);
  const [syncingAndroid, setSyncingAndroid] = useState(false);
  const [filterTab, setFilterTab] = useState<"all" | "subscription" | "emi">(moduleFilter);

  useEffect(() => {
    setFilterTab(moduleFilter);
  }, [moduleFilter]);

  useEffect(() => {
    const isNative = isAndroidNative();
    setAndroidNative(isNative);
    if (isNative) {
      getAndroidNotificationAccessStatus().then(setAndroidGranted).catch(() => {});
    }
  }, []);

  const visibleEvents = events.filter((ev) =>
    filterTab === "all" ? true : ev.suggested_module === filterTab
  );

  const handleSyncAndroid = async () => {
    setSyncingAndroid(true);
    try {
      await syncAndroidCapturedEvents();
      onRefresh();
    } finally {
      setSyncingAndroid(false);
    }
  };

  const handleOneTapApprove = async (event: DetectedEventRecord) => {
    setBusyId(event.id);
    try {
      if (event.reconcile_match) {
        await detectedEventService.reconcile(
          event.id,
          event.reconcile_match.entity_type,
          event.reconcile_match.entity_id
        );
      } else {
        await detectedEventService.approve(event.id, {
          target_module:
            event.suggested_module === "emi" ? "emi" : "subscription",
        });
      }
      onRefresh();
    } catch (e: any) {
      alert(e?.response?.data?.message || "Failed to approve Smart Discovery.");
    } finally {
      setBusyId(null);
    }
  };

  const handleIgnore = async (id: number) => {
    setBusyId(id);
    try {
      await detectedEventService.ignore(id);
      onRefresh();
    } catch (e: any) {
      alert(e?.response?.data?.message || "Failed to ignore event.");
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveAll = async () => {
    if (visibleEvents.length === 0) return;
    setApprovingAll(true);
    try {
      await detectedEventService.approveAll({
        event_ids: visibleEvents.map((e) => e.id),
      });
      onRefresh();
    } catch (e: any) {
      alert(e?.response?.data?.message || "Failed to approve all events.");
    } finally {
      setApprovingAll(false);
    }
  };

  const sourceMeta = (source: string) => {
    switch (source) {
      case "android_notification":
        return {
          label: "Android On-Device",
          icon: <Smartphone className="w-3 h-3 text-emerald-600" />,
        };
      case "desktop_clip":
        return {
          label: "Desktop Capture",
          icon: <Monitor className="w-3 h-3 text-blue-600" />,
        };
      case "receipt_ocr":
        return {
          label: "Receipt Dropzone",
          icon: <FileText className="w-3 h-3 text-purple-600" />,
        };
      default:
        return {
          label: "Wallet Quick Convert",
          icon: <ArrowRightLeft className="w-3 h-3 text-amber-600" />,
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Privacy-First On-Device Capture Control Card */}
      <div className="bg-white rounded-2xl border border-emerald-100/90 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-[#02361B]">
                Omni-Parser Smart Discoveries
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Zero-OTP • On-Device Only
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Detects recurring subscriptions &amp; EMIs locally from whitelisted UPI/bank notifications (GPay, PhonePe, Paytm, CRED, Banks), Desktop payment confirmations, and Receipt PDFs/screenshots. Raw personal messages never leave your device.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {androidNative && !androidGranted && (
            <button
              type="button"
              onClick={() => openAndroidNotificationAccessSettings()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-2xs transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Enable Android Auto-Detect
            </button>
          )}

          {androidNative && androidGranted && (
            <button
              type="button"
              onClick={handleSyncAndroid}
              disabled={syncingAndroid}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAndroid ? "animate-spin" : ""}`} />
              {syncingAndroid ? "Syncing Phone..." : "Android Active"}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Popular Templates
          </button>

          <button
            type="button"
            onClick={onOpenDropzone}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Scan Receipt / SMS
          </button>
        </div>
      </div>

      {/* Pending Discoveries Header & Bulk Approve */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200/80 w-fit">
          {(
            [
              { id: "all", label: `All (${events.length})` },
              {
                id: "subscription",
                label: `Subscriptions (${events.filter((e) => e.suggested_module === "subscription").length})`,
              },
              {
                id: "emi",
                label: `EMIs (${events.filter((e) => e.suggested_module === "emi").length})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filterTab === t.id
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {visibleEvents.length > 0 && (
          <button
            type="button"
            onClick={handleApproveAll}
            disabled={approvingAll}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#02361B] hover:bg-emerald-900 text-white shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-emerald-300" />
            {approvingAll
              ? "Approving All..."
              : `Approve All (${visibleEvents.length})`}
          </button>
        )}
      </div>

      {/* Discovery Cards Grid */}
      {visibleEvents.length === 0 ? (
        <div className="bg-white rounded-3xl border border-emerald-100 p-10 text-center max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-base font-black text-[#02361B]">No Pending Smart Discoveries</h4>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            New AutoPay subscriptions and EMI debits detected on your Android phone, Desktop browser, or Receipt Dropzone appear here privately for One-Tap approval.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Browse Templates
            </button>
            <button
              type="button"
              onClick={onOpenDropzone}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Drop Receipt / Screenshot
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleEvents.map((event) => {
            const data = event.extracted_data;
            const src = sourceMeta(event.source);
            const confidencePct = Math.round((event.confidence_score || 0) * 100);
            const currencySymbol =
              data.currency === "INR"
                ? "₹"
                : data.currency === "USD"
                ? "$"
                : `${data.currency || "₹"} `;
            const isEmi = event.suggested_module === "emi";

            return (
              <div
                key={event.id}
                className="bg-white rounded-2xl border border-emerald-100/80 p-5 shadow-2xs flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isEmi
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {isEmi ? "EMI / Loan" : "Subscription"}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {src.icon}
                          {src.label}
                        </span>

                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                          {confidencePct}% match
                        </span>
                      </div>

                      <h4 className="text-base font-black text-[#02361B]">
                        {data.merchant_name}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Detected {new Date(event.detected_at).toLocaleDateString()} &bull;{" "}
                        <span className="capitalize">
                          {(data.transaction_type || "debit").replace(/_/g, " ")}
                        </span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xl font-black text-[#02361B]">
                        {currencySymbol}
                        {Number(data.amount).toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <p className="text-[11px] text-slate-400 capitalize">
                        {isEmi
                          ? `${data.emi_hint?.tenure_months || 12} mo tenure`
                          : data.billing_cycle || "monthly"}
                      </p>
                    </div>
                  </div>

                  {/* Trial Trap Warning */}
                  {data.is_trial_trap && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Trial Mandate Guard:</span> Small verification charge detected. Review before full auto-debit begins.
                      </div>
                    </div>
                  )}

                  {/* Smart Auto-Reconciliation Banner */}
                  {event.reconcile_match && (
                    <div className="mt-3 p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">Matches Existing {event.reconcile_match.entity_type === "emi" ? "EMI" : "Subscription"}:</span>{" "}
                        {event.reconcile_match.title} ({event.reconcile_match.subtitle})
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleIgnore(event.id)}
                    disabled={busyId === event.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    Ignore
                  </button>

                  {(onEditSubscriptionEvent || onEditEmiEvent || (isEmi && !event.reconcile_match)) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isEmi) {
                          if (onEditEmiEvent) {
                            onEditEmiEvent(event);
                          } else {
                            saveScannedEmiDraft(
                              buildDraftFromExtractedEvent(event.extracted_data, {
                                discoveryId: event.id,
                                source: event.source,
                              })
                            );
                            router.push("/emis/new?from_scan=1");
                          }
                        } else {
                          onEditSubscriptionEvent?.(event);
                        }
                      }}
                      disabled={busyId === event.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {isEmi && !onEditEmiEvent ? "Setup in Wizard" : "Edit & Confirm"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOneTapApprove(event)}
                    disabled={busyId === event.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {busyId === event.id
                      ? "Processing..."
                      : event.reconcile_match
                      ? "Mark Paid"
                      : `One-Tap Add ${isEmi ? "EMI" : "Sub"}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
