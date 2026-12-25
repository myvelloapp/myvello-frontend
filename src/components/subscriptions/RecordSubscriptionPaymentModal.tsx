"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X, CheckCircle2, Hash, Check, AlertCircle, ChevronDown } from "@/components/icons/SolarIcons";
import { subscriptionService } from "@/services/subscriptionService";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/categoryConfig";
import { formatCurrency, getCurrencySymbol } from "@/lib/formatters";
import {
  formatCycleDurationPhrase,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
  resolveRenewalSchedulePreview,
} from "@/lib/subscriptionBrands";
import { cn } from "@/lib/utils";
import type { Subscription, SubscriptionRenewalMode } from "@/types/subscription";

interface RecordSubscriptionPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subscription: Subscription | null;
}

function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

const emptySubscribe = () => () => {};

function resolveDefaultPaymentMethod(raw?: string | null): string {
  if (!raw) return "Auto Debit";
  const exact = PAYMENT_METHOD_OPTIONS.find((opt) => opt.value === raw);
  if (exact) return exact.value;

  const lower = raw.toLowerCase();
  if (lower.includes("auto") || lower.includes("nach") || lower.includes("mandate")) {
    return "Auto Debit";
  }
  if (lower.includes("upi") || lower.includes("gpay") || lower.includes("phonepe") || lower.includes("paytm")) {
    return "UPI";
  }
  if (lower.includes("net") || lower.includes("bank") || lower.includes("neft") || lower.includes("imps")) {
    return "NetBanking";
  }
  if (lower.includes("card")) {
    return "Credit Card";
  }
  if (lower.includes("cash") || lower.includes("cheque")) {
    return "Cash / Cheque";
  }
  return "Auto Debit";
}

function MarkSubscriptionPaidSheetBody({
  subscription,
  onClose,
  onSuccess,
}: {
  subscription: Subscription;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const currency = subscription.currency || "INR";
  const currencySymbol = getCurrencySymbol(currency);
  const brandTheme = getSubscriptionVisualTheme({
    name: subscription.name,
    merchant: subscription.merchant,
    websiteUrl: subscription.website_url,
    categoryName: subscription.category?.name,
  });

  const [paymentDate, setPaymentDate] = useState(getLocalTodayIso);
  const [amount, setAmount] = useState<string>(() =>
    String(subscription.amount || 0)
  );
  const [paymentMethod, setPaymentMethod] = useState(() =>
    resolveDefaultPaymentMethod(subscription.payment_method)
  );
  const [isPaymentMenuOpen, setIsPaymentMenuOpen] = useState(false);
  const paymentMenuRef = useRef<HTMLDivElement>(null);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [renewalMode, setRenewalMode] = useState<"from_payment" | "preserve_anchor">(
    "from_payment"
  );
  const [resolvedNextDue, setResolvedNextDue] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const schedulePreview = resolveRenewalSchedulePreview({
    paymentDate: paymentDate || getLocalTodayIso(),
    currentNextDate: subscription.next_payment_date,
    billingCycle: subscription.billing_cycle,
    billingInterval: subscription.billing_interval,
  });
  const isReactivating =
    subscription.status === "paused" || subscription.status === "cancelled";
  const cycleDurationLabel = formatCycleDurationPhrase(
    subscription.billing_cycle,
    subscription.billing_interval
  );
  const hasDistinctOptions =
    schedulePreview.fromPaymentIso !== schedulePreview.preserveAnchorIso;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isPaymentMenuOpen) {
        setIsPaymentMenuOpen(false);
        return;
      }
      if (!isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPaymentMenuOpen, isSubmitting, onClose]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        paymentMenuRef.current &&
        !paymentMenuRef.current.contains(e.target as Node)
      ) {
        setIsPaymentMenuOpen(false);
      }
    };
    if (isPaymentMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }
  }, [isPaymentMenuOpen]);

  const currentPaymentOption = PAYMENT_METHOD_OPTIONS.find(
    (opt) => opt.value === paymentMethod
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg("Please enter a valid payment amount.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const modeToSend: SubscriptionRenewalMode = schedulePreview.isOverduePayment
        ? renewalMode
        : isReactivating
        ? "from_payment"
        : "auto";

      const result = await subscriptionService.recordPayment(subscription.id, {
        amount: numericAmount,
        payment_date: paymentDate || getLocalTodayIso(),
        currency,
        payment_status: "paid",
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim() || undefined,
        renewal_mode: modeToSend,
      });

      setResolvedNextDue(
        result.next_payment_date ||
          (modeToSend === "preserve_anchor"
            ? schedulePreview.preserveAnchorIso
            : schedulePreview.fromPaymentIso)
      );

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }

      setIsDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 900);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to record payment. Please try again.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-sub-paid-title"
    >
      <div className="relative w-full max-w-lg bg-[#F3EFFC] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-violet-100/90 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up">
        {/* Header Matching Mark EMI as Paid */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
          <div className="w-10 h-1 bg-violet-950/15 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="mark-sub-paid-title"
                className="text-[22px] sm:text-[24px] font-black tracking-tight text-[#1E1042] leading-tight"
              >
                {isReactivating ? "Renew & Resume" : "Mark as Paid"}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                {isReactivating ? (
                  <>
                    Reactivate{" "}
                    <span className="font-bold text-[#6D28D9]">{subscription.name}</span>{" "}
                    from this payment
                  </>
                ) : (
                  <>
                    Record renewal payment for{" "}
                    <span className="font-bold text-[#6D28D9]">{subscription.name}</span>
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#1E1042] hover:text-[#6D28D9] border border-white/80 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50"
              aria-label="Close modal"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {isDone ? (
          <div className="px-4 sm:px-6 pb-8 pt-2">
            <div className="bg-white rounded-[22px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] p-8 text-center space-y-3.5">
              <div className="w-14 h-14 bg-[#EFEAFE] border border-[#DDD6FE] text-[#6D28D9] rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
                <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
              </div>
              <h4 className="text-lg font-black text-[#1E1042] tracking-tight">
                {isReactivating ? "Subscription Reactivated!" : "Payment Recorded!"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                Next renewal is set to{" "}
                <span className="font-bold text-[#6D28D9]">
                  {formatSubscriptionDate(resolvedNextDue || schedulePreview.fromPaymentIso)}
                </span>
                .
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
              {/* Brand Summary Card */}
              <div className="bg-white rounded-[20px] border border-violet-100/80 p-3.5 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={{ background: brandTheme.heroGradient }}
                    className="w-11 h-11 rounded-[12px] p-1 flex items-center justify-center shrink-0 overflow-hidden"
                  >
                    <SubscriptionLogo
                      name={subscription.name}
                      merchant={subscription.merchant}
                      logoUrl={subscription.logo_url}
                      websiteUrl={subscription.website_url}
                      categoryName={subscription.category?.name}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-[#1E1042] text-xs sm:text-[13.5px] truncate">
                      {subscription.name}
                    </div>
                    <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                      {subscription.merchant ? `${subscription.merchant} • ` : ""}
                      Due {formatSubscriptionDate(subscription.next_payment_date)}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    suppressHydrationWarning
                    className="text-sm sm:text-base font-black text-[#1E1042] tracking-tight tabular-nums block"
                  >
                    {formatCurrency(subscription.amount, currency)}
                  </span>
                  <span className="text-[10px] font-bold text-[#6D28D9] block">
                    {getBillingCycleLabel(subscription.billing_cycle)}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Group 1: Payment Details */}
              <div className="space-y-2">
                <h4 className="text-[14px] font-black text-[#1E1042] px-0.5">
                  Payment Details
                </h4>

                <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-slate-100">
                  <div>
                    <CustomDatePicker
                      variant="grouped"
                      theme="violet"
                      label="Payment Date"
                      required
                      value={paymentDate}
                      onChange={setPaymentDate}
                      placeholder="Select payment date"
                    />
                  </div>

                  <label
                    htmlFor="mark-sub-paid-amount"
                    className="min-h-[52px] px-4 flex items-center justify-between gap-3 cursor-text hover:bg-slate-50/40 transition-colors rounded-b-[20px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-violet-50 border border-violet-200/70 flex items-center justify-center text-[#6D28D9] font-black text-xs shrink-0">
                        {currencySymbol}
                      </div>
                      <span className="text-[13px] sm:text-sm font-medium text-slate-500 whitespace-nowrap">
                        Amount Paid
                        <span className="text-rose-500 font-bold ml-1">*</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-0.5 flex-1 min-w-0">
                      {amount && (
                        <span className="text-sm font-black text-[#6D28D9] select-none">
                          {currencySymbol}
                        </span>
                      )}
                      <input
                        id="mark-sub-paid-amount"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0.01"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-28 sm:w-32 h-10 bg-transparent border-0 text-right text-[15px] sm:text-sm font-black text-[#1E1042] tabular-nums focus:outline-none touch-manipulation"
                      />
                    </div>
                  </label>
                </div>
              </div>

              {/* Conditional Renewal Cycle Anchor Picker (Shown for overdue or paused renewals) */}
              {(schedulePreview.isOverduePayment || isReactivating) && (
                <div className="space-y-2 animate-emi-stat-in">
                  <div className="flex items-center justify-between px-0.5 gap-2">
                    <h4 className="text-[14px] font-black text-[#1E1042]">
                      Next Renewal Cycle
                    </h4>
                    {schedulePreview.isOverduePayment ? (
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                        {schedulePreview.overdueDays}d past due
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-[#5B21B6] border border-violet-200/80">
                        Reactivating
                      </span>
                    )}
                  </div>

                  {schedulePreview.isOverduePayment && hasDistinctOptions ? (
                    <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-slate-100 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setRenewalMode("from_payment")}
                        className={cn(
                          "w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer touch-manipulation",
                          renewalMode === "from_payment"
                            ? "bg-violet-50/75"
                            : "hover:bg-slate-50/50"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#1E1042]">
                            Restart from Payment Date
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Next due{" "}
                            <span className="font-bold text-[#6D28D9]">
                              {formatSubscriptionDate(schedulePreview.fromPaymentIso)}
                            </span>{" "}
                            ({cycleDurationLabel} from paid date)
                          </div>
                        </div>
                        <div
                          className={cn(
                            "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                            renewalMode === "from_payment"
                              ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {renewalMode === "from_payment" && (
                            <Check className="w-3 h-3 stroke-[3]" />
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRenewalMode("preserve_anchor")}
                        className={cn(
                          "w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer touch-manipulation",
                          renewalMode === "preserve_anchor"
                            ? "bg-violet-50/75"
                            : "hover:bg-slate-50/50"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#1E1042]">
                            Keep Original ({schedulePreview.anchorDescriptor})
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Next due{" "}
                            <span className="font-bold text-[#6D28D9]">
                              {formatSubscriptionDate(schedulePreview.preserveAnchorIso)}
                            </span>{" "}
                            (stays on {schedulePreview.anchorDescriptor} cycle)
                          </div>
                        </div>
                        <div
                          className={cn(
                            "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                            renewalMode === "preserve_anchor"
                              ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {renewalMode === "preserve_anchor" && (
                            <Check className="w-3 h-3 stroke-[3]" />
                          )}
                        </div>
                      </button>
                    </div>
                  ) : (
                    <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] px-4 py-3 flex items-center justify-between gap-3">
                      <span className="text-[12.5px] font-semibold text-slate-600">
                        Next renewal date
                      </span>
                      <span className="text-[13px] font-black text-[#6D28D9]">
                        {formatSubscriptionDate(schedulePreview.fromPaymentIso)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Group 2: Method & Reference (Payment Method Accordion + Optional Ref / UTR) */}
              <div className="space-y-2" ref={paymentMenuRef}>
                <h4 className="text-[14px] font-black text-[#1E1042] px-0.5">
                  Method &amp; Reference
                </h4>

                <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-slate-100">
                  {/* Row 1: Payment Method Accordion Trigger (Matches Mark EMI as Paid 1:1) */}
                  <button
                    type="button"
                    onClick={() => setIsPaymentMenuOpen((prev) => !prev)}
                    className="w-full min-h-[52px] px-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50/40 transition-colors rounded-t-[20px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">{currentPaymentOption?.icon}</span>
                      <span className="text-[13.5px] sm:text-sm font-bold text-[#1E1042] truncate">
                        {currentPaymentOption?.label || paymentMethod}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {paymentMethod === "Auto Debit" && (
                        <span className="px-2 py-0.5 rounded-lg bg-violet-50 border border-violet-200/80 text-[10.5px] font-bold text-[#5B21B6]">
                          Auto-Debit
                        </span>
                      )}
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-slate-400 transition-transform",
                          isPaymentMenuOpen && "rotate-180 text-[#6D28D9]"
                        )}
                      />
                    </div>
                  </button>

                  {isPaymentMenuOpen && (
                    <div className="p-2 space-y-1 bg-slate-50/50 animate-in fade-in duration-150">
                      {PAYMENT_METHOD_OPTIONS.map((opt) => {
                        const isSelected = paymentMethod === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(opt.value);
                              setIsPaymentMenuOpen(false);
                            }}
                            className={cn(
                              "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer",
                              isSelected
                                ? "bg-violet-50 text-[#1E1042] font-bold border border-violet-200/80"
                                : "hover:bg-white text-slate-700"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {opt.icon}
                              <span className="truncate">{opt.label}</span>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Row 2: Transaction Ref / UTR (Optional) */}
                  <label
                    htmlFor="mark-sub-paid-txn"
                    className="min-h-[52px] px-4 flex items-center justify-between gap-3 cursor-text rounded-b-[20px]"
                  >
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="w-6 h-6 rounded-md bg-violet-50 border border-violet-200/70 flex items-center justify-center text-[#6D28D9] shrink-0">
                        <Hash className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[13px] sm:text-sm font-medium text-slate-500 whitespace-nowrap">
                        Ref / UTR <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
                      </span>
                    </div>

                    <input
                      id="mark-sub-paid-txn"
                      type="text"
                      inputMode="text"
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck="false"
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      placeholder="e.g. UPI-TXN-1294"
                      className="flex-1 min-w-0 h-10 bg-transparent border-0 text-right font-mono text-[13px] sm:text-sm font-bold text-[#1E1042] placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:outline-none touch-manipulation"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t border-violet-100/80 shrink-0">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 min-h-[48px] rounded-2xl btn-gradient-violet text-white text-sm font-extrabold shadow-md shadow-violet-600/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Recording...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isReactivating ? "Confirm & Reactivate" : "Confirm & Mark Paid"}
                    </span>
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function RecordSubscriptionPaymentModal({
  isOpen,
  onClose,
  onSuccess,
  subscription,
}: RecordSubscriptionPaymentModalProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!isOpen || !subscription || !mounted) return null;

  return createPortal(
    <MarkSubscriptionPaidSheetBody
      key={`${subscription.id}-${subscription.next_payment_date || "due"}`}
      subscription={subscription}
      onClose={onClose}
      onSuccess={onSuccess}
    />,
    document.body
  );
}
