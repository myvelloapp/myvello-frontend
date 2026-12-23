"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore, Suspense } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  X,
  Sparkles,
  Smartphone,
  Upload,
  CheckCircle2,
  Edit2,
  EyeOff,
  AlertTriangle,
  Monitor,
  FileText,
  ArrowRightLeft,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
import {
  getAndroidNotificationAccessStatus,
  isAndroidNative,
  openAndroidNotificationAccessSettings,
  syncAndroidCapturedEvents,
} from "@/lib/androidCapture";
import { useWorkspace } from "@/context/WorkspaceContext";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { BankLogo } from "@/components/ui/BankLogo";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { formatCurrency } from "@/lib/formatters";
import {
  formatSubscriptionDate,
  getBillingCycleLabel,
} from "@/lib/subscriptionBrands";
import { cn } from "@/lib/utils";

export interface SmartDiscoveriesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  module: "subscription" | "emi";
  theme?: "violet" | "emerald";
  events: DetectedEventRecord[];
  onRefresh: () => void;
  onOpenScanModal?: () => void;
  onEditDiscovery: (event: DetectedEventRecord) => void;
  onApprovalSuccess: () => void;
}

const emptySubscribe = () => () => {};

const THEME_STYLES = {
  violet: {
    surface: "bg-[#F3EFFC]",
    shellBorder: "border-violet-200/80",
    handle: "bg-violet-950/15",
    headerBorder: "border-violet-200/60",
    titleText: "text-[#1E1042]",
    badge: "bg-violet-100 text-[#5B21B6] border-violet-200/80",
    closeBtn:
      "text-[#1E1042] hover:text-violet-700 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.16)]",
    syncBtn: "text-[#5B21B6] border-violet-200 hover:bg-violet-50",
    scanBtn: "text-[#1E1042] hover:bg-violet-50 border-violet-200/80",
    scanIcon: "text-[#6D28D9]",
    primaryBtn: "btn-gradient-violet",
    primaryShadow: "shadow-violet-500/25",
    cardBorder:
      "border-violet-100/90 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.07)]",
    emptyWrap:
      "border-violet-100/90 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.06)]",
    emptyIcon: "bg-violet-50 border-violet-100 text-[#6D28D9]",
    sourceIcon: "text-violet-600",
    matchPill: "bg-violet-50 text-[#5B21B6] border-violet-100",
    reconcileBox: "bg-violet-50/80 border-violet-200/80 text-[#1E1042]",
    reconcileLabel: "text-[#5B21B6]",
    editHover: "hover:bg-violet-50 hover:text-[#5B21B6]",
  },
  emerald: {
    surface: "bg-[#EDF8F2]",
    shellBorder: "border-emerald-200/80",
    handle: "bg-emerald-950/15",
    headerBorder: "border-emerald-200/60",
    titleText: "text-[#02361B]",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200/80",
    closeBtn:
      "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.16)]",
    syncBtn: "text-emerald-800 border-emerald-200 hover:bg-emerald-50",
    scanBtn: "text-[#02361B] hover:bg-emerald-50 border-emerald-200/80",
    scanIcon: "text-emerald-700",
    primaryBtn: "btn-gradient-glow",
    primaryShadow: "shadow-emerald-600/25",
    cardBorder:
      "border-emerald-100/90 shadow-[0_4px_18px_-4px_rgba(2,54,27,0.07)]",
    emptyWrap:
      "border-emerald-100/90 shadow-[0_4px_20px_-4px_rgba(2,54,27,0.06)]",
    emptyIcon: "bg-emerald-50 border-emerald-100 text-emerald-700",
    sourceIcon: "text-emerald-700",
    matchPill: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    reconcileBox: "bg-emerald-50/80 border-emerald-200/80 text-[#02361B]",
    reconcileLabel: "text-emerald-800",
    editHover: "hover:bg-emerald-50 hover:text-emerald-800",
  },
} as const;

const MODULE_COPY = {
  subscription: {
    subtitle:
      "Auto-detected recurring plans from phone alerts, desktop clips & scanned receipts.",
    emptySubtitle:
      "New AutoPay subscriptions detected locally from payment notifications or scanned PDFs/screenshots appear here for individual review.",
    matchHeading: "Matches Existing Subscription:",
    editLabel: "Edit",
  },
  emi: {
    subtitle:
      "Auto-detected loan EMIs & NACH debits from phone & bank alerts.",
    emptySubtitle:
      "New EMI debits or NACH mandates detected locally from bank & SMS notifications appear here for individual review. Use Add New EMI to upload loan PDFs.",
    matchHeading: "Matches Existing Loan:",
    editLabel: "Wizard",
  },
} as const;

function getSourceMeta(source: string, iconClass: string) {
  switch (source) {
    case "android_notification":
      return {
        label: "Android",
        icon: <Smartphone className={cn("w-3 h-3", iconClass)} />,
      };
    case "desktop_clip":
      return {
        label: "Desktop",
        icon: <Monitor className="w-3 h-3 text-indigo-600" />,
      };
    case "receipt_ocr":
      return {
        label: "Receipt OCR",
        icon: <FileText className="w-3 h-3 text-purple-600" />,
      };
    default:
      return {
        label: "Quick Convert",
        icon: <ArrowRightLeft className="w-3 h-3 text-amber-600" />,
      };
  }
}

/**
 * Shared themed Smart Discoveries drawer (mobile bottom sheet / desktop modal)
 * for reviewing On-Device Omni-Parser captures across Subscriptions and EMIs.
 */
export function SmartDiscoveriesSheet({
  isOpen,
  onClose,
  module,
  theme = module === "emi" ? "emerald" : "violet",
  events,
  onRefresh,
  onOpenScanModal,
  onEditDiscovery,
  onApprovalSuccess,
}: SmartDiscoveriesSheetProps) {
  const { activeWorkspace } = useWorkspace();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [syncingAndroid, setSyncingAndroid] = useState(false);
  const [androidNative, setAndroidNative] = useState(false);
  const [androidGranted, setAndroidGranted] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const styles = THEME_STYLES[theme];
  const copy = MODULE_COPY[module];
  const filteredEvents = events.filter((ev) => ev.suggested_module === module);
  const showActionBar = androidNative || Boolean(onOpenScanModal);

  // Sync Android captured notifications whenever the sheet opens
  useEffect(() => {
    if (!isOpen) return;
    setActionError(null);
    const native = isAndroidNative();
    setAndroidNative(native);

    if (native) {
      getAndroidNotificationAccessStatus()
        .then(setAndroidGranted)
        .catch(() => {});
      syncAndroidCapturedEvents()
        .then((count) => {
          if (count > 0) onRefreshRef.current();
        })
        .catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const workspaceOverrides =
    activeWorkspace.type === "family" && Number(activeWorkspace.id) > 0
      ? {
          ownership_type: "family_shared" as const,
          family_id: Number(activeWorkspace.id),
        }
      : {
          ownership_type: "personal" as const,
        };

  const handleSyncAndroid = async () => {
    setSyncingAndroid(true);
    setActionError(null);
    try {
      await syncAndroidCapturedEvents();
      onRefresh();
    } finally {
      setSyncingAndroid(false);
    }
  };

  const handleApproveOne = async (event: DetectedEventRecord) => {
    setBusyId(event.id);
    setActionError(null);
    try {
      if (event.reconcile_match) {
        await detectedEventService.reconcile(
          event.id,
          event.reconcile_match.entity_type,
          event.reconcile_match.entity_id
        );
      } else {
        await detectedEventService.approve(event.id, {
          target_module: module,
          ...workspaceOverrides,
        });
      }
      onApprovalSuccess();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to approve Smart Discovery.";
      setActionError(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleIgnore = async (id: number) => {
    setBusyId(id);
    setActionError(null);
    try {
      await detectedEventService.ignore(id);
      onRefresh();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to dismiss discovery.";
      setActionError(msg);
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-discoveries-title"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-2xl rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[86vh] animate-sheet-up sm:animate-popup-enter",
          styles.surface,
          styles.shellBorder
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0 border-b",
            styles.surface,
            styles.headerBorder
          )}
        >
          <div className={cn("w-10 h-1 rounded-full mx-auto mb-3 sm:hidden", styles.handle)} />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="smart-discoveries-title"
                className={cn(
                  "text-[20px] sm:text-[22px] font-black tracking-tight leading-tight",
                  styles.titleText
                )}
              >
                Smart Discoveries
              </h3>
              <span
                className={cn(
                  "mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                  styles.badge
                )}
              >
                Zero-OTP &bull; On-Device
              </span>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {copy.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                styles.closeBtn
              )}
              aria-label="Close Smart Discoveries"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>

          {/* Action Bar: Android Auto-Detect + Optional Scan Receipt/SMS */}
          {showActionBar && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {androidNative && !androidGranted && (
                  <button
                    type="button"
                    onClick={() => openAndroidNotificationAccessSettings()}
                    className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[11.5px] font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-2xs transition-colors cursor-pointer active:scale-95"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Enable Auto-Detect</span>
                  </button>
                )}

                {androidNative && androidGranted && (
                  <button
                    type="button"
                    onClick={handleSyncAndroid}
                    disabled={syncingAndroid}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[11.5px] font-bold bg-white border shadow-2xs transition-colors cursor-pointer disabled:opacity-60",
                      styles.syncBtn
                    )}
                  >
                    <RefreshCw className={cn("w-3.5 h-3.5", syncingAndroid && "animate-spin")} />
                    <span>{syncingAndroid ? "Syncing..." : "Sync Phone"}</span>
                  </button>
                )}

                {onOpenScanModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenScanModal();
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full text-[11.5px] font-bold bg-white border shadow-2xs transition-all cursor-pointer active:scale-95",
                      styles.scanBtn
                    )}
                  >
                    <Upload className={cn("w-3.5 h-3.5", styles.scanIcon)} />
                    <span>Scan Receipt / SMS</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-3">
          {actionError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {filteredEvents.length === 0 ? (
            <div className={cn("bg-white rounded-[22px] border p-7 sm:p-9 text-center", styles.emptyWrap)}>
              <div
                className={cn(
                  "w-13 h-13 rounded-2xl border flex items-center justify-center mx-auto mb-3 shadow-2xs",
                  styles.emptyIcon
                )}
              >
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className={cn("text-base font-black", styles.titleText)}>
                No Pending Discoveries
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1.5 leading-relaxed">
                {copy.emptySubtitle}
              </p>
              {onOpenScanModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenScanModal();
                  }}
                  className={cn(
                    "mt-5 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-white shadow-md cursor-pointer active:scale-95 transition-all",
                    styles.primaryBtn,
                    styles.primaryShadow
                  )}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Scan Receipt / Paste SMS</span>
                </button>
              )}
            </div>
          ) : (
            filteredEvents.map((event) => {
              const data = event.extracted_data;
              const src = getSourceMeta(event.source, styles.sourceIcon);
              const confidencePct = Math.round((event.confidence_score || 0) * 100);
              const cycle = data.billing_cycle || "monthly";
              const isBusy = busyId === event.id;
              const displayTitle =
                module === "emi"
                  ? data.emi_hint?.loan_name || data.merchant_name
                  : data.merchant_name;
              const lenderName = data.emi_hint?.lender || data.merchant_name;
              const emiVisualTheme =
                module === "emi"
                  ? getCategoryVisualTheme(
                      data.emi_hint?.loan_category || "",
                      displayTitle
                    )
                  : null;
              const emiCategoryLabel =
                data.emi_hint?.loan_category ||
                emiVisualTheme?.shortLabel ||
                "EMI Loan";
              const amountSuffix =
                module === "emi"
                  ? "per month"
                  : getBillingCycleLabel(cycle, true);

              return (
                <div
                  key={event.id}
                  className={cn(
                    "bg-white rounded-[18px] border p-3.5 sm:p-4 space-y-2.5",
                    styles.cardBorder
                  )}
                >
                  {/* Top Row: Existing Category/Brand Thumbnail + Title/Meta + Amount */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {module === "emi" && emiVisualTheme ? (
                        <div
                          style={{ background: emiVisualTheme.heroGradient }}
                          className="w-[74px] h-[54px] sm:w-[84px] sm:h-[60px] rounded-[12px] p-1 shrink-0 flex items-center justify-center overflow-hidden select-none"
                        >
                          <img
                            src={emiVisualTheme.imageUrl}
                            alt={emiCategoryLabel}
                            className={cn(
                              "max-h-full max-w-full object-contain pointer-events-none select-none",
                              emiVisualTheme.isPhoto && "mix-blend-multiply scale-105"
                            )}
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <SubscriptionLogo
                          name={data.merchant_name}
                          merchant={data.merchant_name}
                          categoryName={data.category_slug}
                          size="md"
                        />
                      )}

                      <div className="min-w-0">
                        <h4
                          className={cn(
                            "text-[13.5px] sm:text-sm font-bold truncate leading-snug",
                            module === "emi" ? "text-slate-900" : styles.titleText
                          )}
                        >
                          {displayTitle}
                        </h4>

                        {module === "emi" ? (
                          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                            <BankLogo bankName={lenderName} size="xs" />
                            <span className="font-semibold text-slate-600 truncate max-w-[115px] sm:max-w-[160px]">
                              {lenderName}
                            </span>
                            <span>&bull;</span>
                            <span className="truncate">{emiCategoryLabel}</span>
                          </div>
                        ) : (
                          <p className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
                            {getBillingCycleLabel(cycle)} &bull;{" "}
                            {formatSubscriptionDate(event.detected_at)}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {src.icon}
                            <span>{src.label}</span>
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                              styles.matchPill
                            )}
                          >
                            {confidencePct}% match
                          </span>
                          {module === "emi" && (
                            <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                              {data.emi_hint?.tenure_months
                                ? `${data.emi_hint.tenure_months}m`
                                : "Monthly"}{" "}
                              &bull; {formatSubscriptionDate(event.detected_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        suppressHydrationWarning
                        className={cn(
                          "text-[15px] sm:text-base font-black block leading-tight tracking-tight",
                          styles.titleText
                        )}
                      >
                        {formatCurrency(data.amount, data.currency || "INR")}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                        {amountSuffix}
                      </span>
                    </div>
                  </div>

                  {/* Trial Mandate Guard Warning */}
                  {data.is_trial_trap && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Trial Mandate Guard:</span> Small verification charge detected. Review before full auto-debit begins.
                      </div>
                    </div>
                  )}

                  {/* Auto-Reconciliation Banner */}
                  {event.reconcile_match && (
                    <div
                      className={cn(
                        "p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2",
                        styles.reconcileBox
                      )}
                    >
                      <div className="min-w-0">
                        <span className={cn("font-bold", styles.reconcileLabel)}>
                          {copy.matchHeading}
                        </span>{" "}
                        <span className="font-semibold">{event.reconcile_match.title}</span>{" "}
                        <span className="text-slate-500">
                          ({event.reconcile_match.subtitle})
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Footer Actions: Strictly Single Line matching Loan / Subscription Card Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 flex-nowrap">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleIgnore(event.id)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 touch-manipulation"
                    >
                      <EyeOff className="w-3.5 h-3.5 shrink-0" />
                      <span>Ignore</span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!event.reconcile_match && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            onClose();
                            onEditDiscovery(event);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 h-8 px-3 rounded-full text-[11px] font-bold border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-all cursor-pointer active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0 touch-manipulation",
                            styles.editHover
                          )}
                        >
                          <Edit2 className="w-3 h-3 shrink-0" />
                          <span>{copy.editLabel}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproveOne(event)}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-full text-[11px] font-extrabold text-white shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation",
                          styles.primaryBtn
                        )}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.3] shrink-0" />
                        <span>
                          {busyId === event.id
                            ? "Adding..."
                            : event.reconcile_match
                            ? "Mark Paid"
                            : "One-Tap Add"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function DiscoveriesQueryWatcher({ onOpen }: { onOpen: () => void }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  const discoveriesFlag = searchParams.get("discoveries");

  useEffect(() => {
    if (discoveriesFlag === "1") {
      onOpenRef.current();
      router.replace(pathname, { scroll: false });
    }
  }, [discoveriesFlag, pathname, router]);

  useEffect(() => {
    const handleOpenEvent = () => onOpenRef.current();
    window.addEventListener("myvello:open_smart_discoveries", handleOpenEvent);
    return () =>
      window.removeEventListener("myvello:open_smart_discoveries", handleOpenEvent);
  }, []);

  return null;
}

/**
 * Listens for ?discoveries=1 deep-links and in-page open events safely inside Suspense.
 */
export function SmartDiscoveriesQueryTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <Suspense fallback={null}>
      <DiscoveriesQueryWatcher onOpen={onOpen} />
    </Suspense>
  );
}
