"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore, Suspense } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  X,
  Sparkles,
  Upload,
  Check,
  Edit2,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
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
  module: "subscription" | "emi" | "all";
  theme?: "violet" | "emerald" | "obsidian";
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
    mutedText: "text-[#64597E]",
    divider: "border-violet-100",
    badge: "bg-violet-100 text-[#5B21B6] border-violet-200/80",
    closeBtn:
      "text-[#1E1042] hover:text-violet-700 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.16)]",
    scanBtn: "text-[#1E1042] hover:bg-violet-50 border-violet-200/80",
    scanIcon: "text-[#6D28D9]",
    primaryBtn: "btn-gradient-violet",
    primaryShadow: "shadow-violet-500/25",
    cardBorder:
      "border-violet-200/70 shadow-[0_4px_18px_-6px_rgba(46,16,101,0.08)]",
    emptyWrap:
      "border-violet-100/90 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.06)]",
    emptyIcon: "bg-violet-50 border-violet-100 text-[#6D28D9]",
    reconcileBox: "bg-violet-50/80 border-violet-200/80 text-[#1E1042]",
    reconcileLabel: "text-[#5B21B6]",
    editBtn:
      "border-violet-200/80 hover:border-violet-300 text-[#1E1042] hover:bg-violet-50 hover:text-[#5B21B6]",
    ignoreBtn: "text-[#64597E] hover:text-rose-600 hover:bg-rose-50",
    backdrop: "bg-[#1E1042]/45",
  },
  emerald: {
    surface: "bg-[#EDF8F2]",
    shellBorder: "border-emerald-200/80",
    handle: "bg-emerald-950/15",
    headerBorder: "border-emerald-200/60",
    titleText: "text-[#02361B]",
    mutedText: "text-[#4D7260]",
    divider: "border-emerald-100",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200/80",
    closeBtn:
      "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.16)]",
    scanBtn: "text-[#02361B] hover:bg-emerald-50 border-emerald-200/80",
    scanIcon: "text-emerald-700",
    primaryBtn: "btn-gradient-glow",
    primaryShadow: "shadow-emerald-600/25",
    cardBorder:
      "border-emerald-200/75 shadow-[0_4px_18px_-6px_rgba(2,54,27,0.08)]",
    emptyWrap:
      "border-emerald-100/90 shadow-[0_4px_20px_-4px_rgba(2,54,27,0.06)]",
    emptyIcon: "bg-emerald-50 border-emerald-100 text-emerald-700",
    reconcileBox: "bg-emerald-50/80 border-emerald-200/80 text-[#02361B]",
    reconcileLabel: "text-emerald-800",
    editBtn:
      "border-emerald-200/85 hover:border-emerald-300 text-[#02361B] hover:bg-emerald-50 hover:text-emerald-800",
    ignoreBtn: "text-[#4D7260] hover:text-rose-600 hover:bg-rose-50",
    backdrop: "bg-[#02361B]/45",
  },
  obsidian: {
    surface: "bg-[#FDFBF7]",
    shellBorder: "border-[#ECE2CB]",
    handle: "bg-stone-900/15",
    headerBorder: "border-[#ECE2CB]/85",
    titleText: "text-[#141210]",
    mutedText: "text-[#786852]",
    divider: "border-[#EFE4CF]",
    badge: "bg-[#FEF6E4] text-[#92400E] border-[#F3D9A4]",
    closeBtn:
      "text-[#141210] hover:text-[#B45309] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.16)]",
    scanBtn: "text-[#141210] hover:bg-[#FAF5E9] border-[#ECE2CB]",
    scanIcon: "text-[#B45309]",
    primaryBtn: "btn-gradient-obsidian",
    primaryShadow: "shadow-[#B45309]/25",
    cardBorder:
      "border-[#ECE2CB] shadow-[0_4px_18px_-6px_rgba(120,53,15,0.08)]",
    emptyWrap:
      "border-[#ECE2CB] shadow-[0_4px_20px_-4px_rgba(120,53,15,0.05)]",
    emptyIcon: "bg-[#FEF6E4] border-[#F3D9A4] text-[#B45309]",
    reconcileBox: "bg-[#FEF6E4] border-[#F3D9A4] text-[#451A03]",
    reconcileLabel: "text-[#B45309]",
    editBtn:
      "border-[#E5DAC2] hover:border-[#D6C6A5] text-[#141210] hover:bg-[#FAF5E9] hover:text-[#92400E]",
    ignoreBtn: "text-[#786852] hover:text-[#BE123C] hover:bg-[#FDF0F1]",
    backdrop: "bg-[#141210]/45",
  },
} as const;

function formatEventTypeLabel(
  txType: string | undefined,
  itemModule: "emi" | "subscription"
): string {
  if (itemModule === "emi") return "EMI Debit";
  switch (txType) {
    case "autopay_mandate":
      return "AutoPay";
    case "renewal":
      return "Renewed";
    case "subscription_active":
      return "Activated";
    case "payment_success":
      return "Paid";
    default:
      return "Detected";
  }
}

function formatCompactLoan(amount: number, currency: string): string {
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    const sym = currency.toUpperCase() === "INR" ? "₹" : `${currency.toUpperCase()} `;
    return `${sym}${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)}L`;
  }
  return formatCurrency(amount, currency);
}

const MODULE_COPY = {
  subscription: {
    emptySubtitle: "New recurring subscriptions will show up here for review.",
    matchHeading: "Matches existing:",
    editLabel: "Edit",
  },
  emi: {
    emptySubtitle: "New loan EMIs & NACH debits will show up here for review.",
    matchHeading: "Matches existing:",
    editLabel: "Edit",
  },
  all: {
    emptySubtitle: "New subscriptions & EMIs will show up here for review.",
    matchHeading: "Matches existing:",
    editLabel: "Edit",
  },
} as const;

/**
 * Shared themed Smart Discoveries drawer (mobile bottom sheet / desktop modal)
 * for reviewing On-Device Omni-Parser captures across Subscriptions and EMIs.
 */
export function SmartDiscoveriesSheet({
  isOpen,
  onClose,
  module,
  theme = module === "emi" ? "emerald" : module === "all" ? "obsidian" : "violet",
  events,
  onRefresh,
  onOpenScanModal,
  onEditDiscovery,
  onApprovalSuccess,
}: SmartDiscoveriesSheetProps) {
  const { activeWorkspace } = useWorkspace();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [approvingAll, setApprovingAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const styles = THEME_STYLES[theme];
  const copy = MODULE_COPY[module];
  const filteredEvents =
    module === "all"
      ? events
      : events.filter((ev) => ev.suggested_module === module);
  const showActionBar = Boolean(onOpenScanModal);

  const countLabel =
    filteredEvents.length === 0
      ? ""
      : `${filteredEvents.length} ${
          module === "emi"
            ? filteredEvents.length === 1
              ? "detected EMI"
              : "detected EMIs"
            : module === "subscription"
            ? filteredEvents.length === 1
              ? "detected subscription"
              : "detected subscriptions"
            : filteredEvents.length === 1
            ? "detected bill"
            : "detected bills"
        }`;

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => setActionError(null));
    return () => window.cancelAnimationFrame(raf);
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
          target_module: event.suggested_module === "emi" ? "emi" : module === "all" ? "subscription" : module,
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

  const handleApproveAll = async () => {
    if (filteredEvents.length === 0) {
      onClose();
      return;
    }
    if (filteredEvents.length === 1) {
      await handleApproveOne(filteredEvents[0]);
      return;
    }
    setApprovingAll(true);
    setActionError(null);
    try {
      await detectedEventService.approveAll({
        event_ids: filteredEvents.map((ev) => ev.id),
        suggested_module: module,
        ...workspaceOverrides,
      });
      onApprovalSuccess();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to add discoveries.";
      setActionError(msg);
    } finally {
      setApprovingAll(false);
    }
  };

  const singleItem = filteredEvents.length === 1 ? filteredEvents[0] : null;
  const singleTitle = singleItem
    ? singleItem.suggested_module === "emi"
      ? singleItem.extracted_data.emi_hint?.loan_name ||
        singleItem.extracted_data.merchant_name
      : singleItem.extracted_data.merchant_name
    : "";

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-discoveries-title"
      className={cn(
        "fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-popup-backdrop select-none",
        styles.backdrop
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-[500px] rounded-t-[28px] sm:rounded-[28px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[88dvh] sm:max-h-[84vh] animate-sheet-up sm:animate-popup-enter",
          styles.surface,
          styles.shellBorder
        )}
      >
        {/* Seamless Header (Matches Mark EMI as Paid Standard) */}
        <div className={cn("px-5 sm:px-6 pt-2.5 sm:pt-5 pb-2.5 shrink-0", styles.surface)}>
          <div className={cn("w-10 h-1 rounded-full mx-auto mb-3.5 sm:hidden", styles.handle)} />

          <div className="flex items-center justify-between gap-3">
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
              <p className={cn("text-[12.5px] font-medium mt-0.5 truncate", styles.mutedText)}>
                {filteredEvents.length === 0 ? (
                  "All caught up — no pending items"
                ) : (
                  <>
                    Review{" "}
                    <span className={cn("font-bold", styles.titleText)}>
                      {countLabel}
                    </span>
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white hover:bg-white/95 border border-white flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                styles.closeBtn
              )}
              aria-label="Close Smart Discoveries"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>

          {showActionBar && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenScanModal?.();
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full text-[11.5px] font-bold bg-white shadow-[0_3px_12px_-4px_rgba(20,18,16,0.10)] border transition-all cursor-pointer active:scale-95",
                  styles.scanBtn
                )}
              >
                <Upload className={cn("w-3.5 h-3.5", styles.scanIcon)} />
                <span>Scan Receipt / SMS</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 pt-2 pb-5 space-y-3">
          {actionError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {filteredEvents.length === 0 ? (
            <div className="bg-white rounded-[22px] shadow-[0_6px_22px_-10px_rgba(20,18,16,0.08)] p-8 text-center">
              <div
                className={cn(
                  "w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto mb-3",
                  styles.emptyIcon
                )}
              >
                <Sparkles className="w-5.5 h-5.5" />
              </div>
              <h4 className={cn("text-[15px] font-black", styles.titleText)}>
                All caught up
              </h4>
              <p className={cn("text-xs max-w-xs mx-auto mt-1 leading-relaxed", styles.mutedText)}>
                {copy.emptySubtitle}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className={cn("text-[12.5px] font-extrabold tracking-tight px-0.5", styles.titleText)}>
                Pending Review
              </p>

              {/* Unified Soft White Grouped Container (Explicit per-row soft border-t — zero dark divide-y leak) */}
              <div className="bg-white rounded-[22px] shadow-[0_6px_24px_-10px_rgba(20,18,16,0.10)] overflow-hidden">
                {filteredEvents.map((event, idx) => {
                  const data = event.extracted_data;
                  const cycle = data.billing_cycle || "monthly";
                  const isBusy = busyId === event.id || approvingAll;
                  const itemModule = event.suggested_module === "emi" ? "emi" : "subscription";
                  const eventDate = data.transaction_date || event.detected_at;
                  const txLabel = formatEventTypeLabel(data.transaction_type, itemModule);
                  const sourceApp = event.source_app?.trim() || "";
                  const displayTitle =
                    itemModule === "emi"
                      ? data.emi_hint?.loan_name || data.merchant_name
                      : data.merchant_name;
                  const lenderName = data.emi_hint?.lender || data.merchant_name;
                  const emiVisualTheme =
                    itemModule === "emi"
                      ? getCategoryVisualTheme(
                          data.emi_hint?.loan_category || "",
                          displayTitle
                        )
                      : null;
                  const emiCategoryLabel =
                    data.emi_hint?.loan_category ||
                    emiVisualTheme?.shortLabel ||
                    "Loan";
                  const maskedAcct = data.emi_hint?.debit_account_number?.trim();
                  const emiMetaExtra = [
                    data.emi_hint?.tenure_months ? `${data.emi_hint.tenure_months} mos` : null,
                    data.emi_hint?.interest_rate ? `${data.emi_hint.interest_rate}% p.a.` : null,
                    data.emi_hint?.original_loan_amount
                      ? `${formatCompactLoan(data.emi_hint.original_loan_amount, data.currency || "INR")} loan`
                      : null,
                    data.emi_hint?.due_day ? `Due ${data.emi_hint.due_day}th` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ");
                  const amountSuffix =
                    itemModule === "emi"
                      ? "/ month"
                      : getBillingCycleLabel(cycle, true);

                  return (
                    <div
                      key={event.id}
                      className={cn(
                        "px-4 py-3.5 space-y-2.5",
                        idx > 0 && cn("border-t", styles.divider)
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {itemModule === "emi" && emiVisualTheme ? (
                            <div
                              style={{ background: emiVisualTheme.heroGradient }}
                              className="w-[46px] h-[46px] rounded-[13px] p-1 shrink-0 flex items-center justify-center overflow-hidden select-none"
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
                            <div className="w-[46px] h-[46px] shrink-0 flex items-center justify-center">
                              <SubscriptionLogo
                                name={data.merchant_name}
                                merchant={data.merchant_name}
                                categoryName={data.category_slug}
                                size="md"
                              />
                            </div>
                          )}

                          <div className="min-w-0">
                            <h4
                              className={cn(
                                "text-[13.5px] sm:text-[14px] font-extrabold truncate leading-snug",
                                styles.titleText
                              )}
                            >
                              {displayTitle}
                            </h4>

                            {itemModule === "emi" ? (
                              <>
                                <div
                                  className={cn(
                                    "text-[11px] font-medium flex items-center gap-1.5 truncate mt-0.5",
                                    styles.mutedText
                                  )}
                                >
                                  <BankLogo bankName={lenderName} size="xs" />
                                  <span className="truncate">{lenderName}</span>
                                  <span className="opacity-45">&bull;</span>
                                  <span className="truncate">
                                    {maskedAcct ? `A/c ${maskedAcct}` : emiCategoryLabel}
                                  </span>
                                  <span className="opacity-45">&bull;</span>
                                  <span className="shrink-0">{formatSubscriptionDate(eventDate)}</span>
                                </div>
                                {emiMetaExtra && (
                                  <p className={cn("text-[10.5px] font-medium truncate mt-0.5 opacity-80", styles.mutedText)}>
                                    {emiMetaExtra}
                                    {module === "all" && " • EMI"}
                                  </p>
                                )}
                                {!emiMetaExtra && module === "all" && (
                                  <p className={cn("text-[10.5px] font-semibold truncate mt-0.5 opacity-80", styles.mutedText)}>
                                    EMI{sourceApp ? ` • via ${sourceApp}` : ""}
                                  </p>
                                )}
                              </>
                            ) : (
                              <>
                                <p className={cn("text-[11px] font-medium truncate mt-0.5", styles.mutedText)}>
                                  {txLabel}
                                  <span className="mx-1.5 opacity-45">&bull;</span>
                                  {formatSubscriptionDate(eventDate)}
                                </p>
                                {(sourceApp || module === "all") && (
                                  <p className={cn("text-[10.5px] font-medium truncate mt-0.5 opacity-80", styles.mutedText)}>
                                    {sourceApp ? `via ${sourceApp}` : ""}
                                    {sourceApp && module === "all" && " • "}
                                    {module === "all" && "Subscription"}
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            suppressHydrationWarning
                            className={cn(
                              "text-[15px] font-black block leading-tight tracking-tight tabular-nums",
                              styles.titleText
                            )}
                          >
                            {formatCurrency(data.amount, data.currency || "INR")}
                          </span>
                          <span className={cn("text-[10px] font-semibold block mt-0.5", styles.mutedText)}>
                            {amountSuffix}
                          </span>
                        </div>
                      </div>

                      {data.is_trial_trap && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>
                            <span className="font-bold">Trial charge:</span> Review before full auto-debit begins.
                          </span>
                        </div>
                      )}

                      {event.reconcile_match && (
                        <div
                          className={cn(
                            "px-2.5 py-1.5 rounded-xl border text-[11px] truncate",
                            styles.reconcileBox
                          )}
                        >
                          <span className={cn("font-bold", styles.reconcileLabel)}>
                            {copy.matchHeading}
                          </span>{" "}
                          <span className="font-semibold">{event.reconcile_match.title}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleIgnore(event.id)}
                          className={cn(
                            "inline-flex items-center h-7 px-2 rounded-full text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 touch-manipulation",
                            styles.ignoreBtn
                          )}
                        >
                          Ignore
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
                                "inline-flex items-center gap-1 h-7.5 px-3 rounded-full text-[11px] font-bold border bg-white transition-all cursor-pointer active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0 touch-manipulation",
                                styles.editBtn
                              )}
                            >
                              <Edit2 className="w-2.5 h-2.5 shrink-0" />
                              <span>{copy.editLabel}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleApproveOne(event)}
                            className={cn(
                              "inline-flex items-center gap-1 h-7.5 px-3 rounded-full text-[11px] font-extrabold border transition-all active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation",
                              styles.badge
                            )}
                          >
                            <Check className="w-3 h-3 stroke-[2.5] shrink-0" />
                            <span>
                              {busyId === event.id
                                ? "Adding..."
                                : event.reconcile_match
                                ? "Mark Paid"
                                : "Add"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pure White Docked Footer Bar (Exact Signature of Mark EMI as Paid) */}
        <div
          className={cn(
            "shrink-0 bg-white border-t px-5 sm:px-6 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))]",
            styles.divider
          )}
        >
          <button
            type="button"
            disabled={approvingAll || busyId !== null}
            onClick={handleApproveAll}
            className={cn(
              "w-full h-[46px] rounded-[16px] text-[14px] font-extrabold text-white flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-[0.985] disabled:opacity-60 touch-manipulation",
              styles.primaryBtn,
              styles.primaryShadow
            )}
          >
            {filteredEvents.length === 0 ? (
              <span>Done</span>
            ) : approvingAll ? (
              <span>Adding all...</span>
            ) : singleItem ? (
              <>
                <span className="truncate max-w-[260px]">
                  {singleItem.reconcile_match
                    ? `Mark ${singleTitle} Paid`
                    : `Add ${singleTitle}`}
                </span>
                <Check className="w-4 h-4 stroke-[2.6] shrink-0" />
              </>
            ) : (
              <>
                <span>Confirm &amp; Add All ({filteredEvents.length})</span>
                <Check className="w-4 h-4 stroke-[2.6] shrink-0" />
              </>
            )}
          </button>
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
