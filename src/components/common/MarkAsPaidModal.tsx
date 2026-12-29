"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  X,
  CheckCircle2,
  Hash,
  User,
  Check,
  ChevronDown,
  AlertCircle,
} from "@/components/icons/SolarIcons";
import { formatCurrency, formatDate, getCurrencySymbol } from "@/lib/formatters";
import { getCategoryVisualTheme, PAYMENT_METHOD_OPTIONS } from "@/lib/categoryConfig";
import { useAuth } from "@/modules/authentication/AuthContext";
import { emiService } from "@/services/emiService";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { FamilyMemberWithUser } from "@/types";
import { cn } from "@/lib/utils";

export interface PayTarget {
  id: number;
  loanName: string;
  bankName: string;
  loanCategory?: string;
  currency?: string;
  emiAmount: number;
  nextDueDate?: string | null;
  scheduleId?: number | null;
  paymentMethod?: string | null;
  familyMembers?: FamilyMemberWithUser[] | null;
  ownershipType?: string;
  familyName?: string;
}

export type MarkAsPaidTarget =
  | PayTarget
  | {
      id: number;
      loan_name: string;
      lender_name: string;
      loan_category?: string;
      currency?: string;
      emi_amount: number;
      next_due_date?: string | null;
      next_schedule_id?: number | null;
      payment_method?: string | null;
      family?: { id: number; name: string; members?: FamilyMemberWithUser[] } | null;
      ownership_type?: string;
    };

interface MarkAsPaidModalProps {
  isOpen: boolean;
  onClose: () => void;
  emi: MarkAsPaidTarget | null;
  familyMembers?: FamilyMemberWithUser[] | null;
  onSuccess: (paymentData: {
    emiId: number;
    amount: number;
    date: string;
    method: string;
    reference: string;
    paidByUserId?: number;
  }) => void;
}

function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

interface NormalizedTarget {
  loanId: number;
  loanName: string;
  bankName: string;
  loanCategory: string;
  currency: string;
  emiAmount: number;
  nextDueDate: string;
  scheduleId: number | null;
  defaultPaymentMethod: string;
}

function normalizeTarget(
  emi: MarkAsPaidTarget,
  fallbackCurrency: string
): NormalizedTarget {
  const loanId = emi.id;
  const loanName = "loan_name" in emi ? emi.loan_name : emi.loanName;
  const bankName = "lender_name" in emi ? emi.lender_name : emi.bankName;
  const loanCategory =
    "loan_category" in emi
      ? emi.loan_category || ""
      : "loanCategory" in emi
      ? emi.loanCategory || ""
      : "";
  const currency =
    ("currency" in emi && emi.currency) || fallbackCurrency || "INR";
  const emiAmount =
    "emi_amount" in emi ? Number(emi.emi_amount) : Number(emi.emiAmount);
  const nextDueDate =
    "next_due_date" in emi
      ? emi.next_due_date || ""
      : "nextDueDate" in emi
      ? emi.nextDueDate || ""
      : "";
  const scheduleId =
    "next_schedule_id" in emi
      ? emi.next_schedule_id ?? null
      : "scheduleId" in emi
      ? emi.scheduleId ?? null
      : null;

  const rawMethod =
    "payment_method" in emi
      ? emi.payment_method
      : "paymentMethod" in emi
      ? emi.paymentMethod
      : null;
  const matchedMethod = PAYMENT_METHOD_OPTIONS.find(
    (opt) => opt.value === rawMethod
  )?.value;

  return {
    loanId,
    loanName,
    bankName,
    loanCategory,
    currency,
    emiAmount,
    nextDueDate,
    scheduleId,
    defaultPaymentMethod: matchedMethod || "Auto Debit",
  };
}

interface MarkAsPaidSheetBodyProps {
  target: NormalizedTarget;
  membersList: FamilyMemberWithUser[];
  currentUserId?: number;
  onClose: () => void;
  onSuccess: MarkAsPaidModalProps["onSuccess"];
}

function MarkAsPaidSheetBody({
  target,
  membersList,
  currentUserId,
  onClose,
  onSuccess,
}: MarkAsPaidSheetBodyProps) {
  const currencySymbol = getCurrencySymbol(target.currency);
  const visualTheme = useMemo(
    () => getCategoryVisualTheme(target.loanCategory, target.loanName),
    [target.loanCategory, target.loanName]
  );

  const [paymentDate, setPaymentDate] = useState(getLocalTodayIso);
  const [paymentAmount, setPaymentAmount] = useState(() =>
    String(target.emiAmount || 0)
  );
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(target.defaultPaymentMethod);
  const [isPaymentMenuOpen, setIsPaymentMenuOpen] = useState(false);
  const paymentMenuRef = useRef<HTMLDivElement>(null);
  const [reference, setReference] = useState("");
  const [paidByUserId, setPaidByUserId] = useState<number | null>(
    currentUserId || null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isPaymentMenuOpen) {
        setIsPaymentMenuOpen(false);
        return;
      }
      if (!isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
    (o) => o.value === paymentMethod
  );

  const formattedDueDate = useMemo(() => {
    if (!target.nextDueDate) return "Scheduled";
    const parsed = formatDate(target.nextDueDate);
    return parsed === "—" ? target.nextDueDate : parsed;
  }, [target.nextDueDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (target.scheduleId && target.loanId) {
        await emiService.markScheduleAsPaid(target.loanId, target.scheduleId, {
          paid_amount: Number(paymentAmount),
          payment_date: paymentDate || getLocalTodayIso(),
          payment_method: paymentMethod,
          transaction_reference: reference.trim() || undefined,
          paid_by_user_id: paidByUserId || undefined,
        });
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }

      setIsDone(true);
      setTimeout(() => {
        onSuccess({
          emiId: target.loanId,
          amount: Number(paymentAmount),
          date: paymentDate || getLocalTodayIso(),
          method: paymentMethod,
          reference: reference.trim(),
          paidByUserId: paidByUserId || undefined,
        });
        onClose();
      }, 1850);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setErrorMessage(
        apiErr?.response?.data?.message ||
          "Unable to record this payment right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDone) {
    const sparkAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
    return (
      <div
        role="status"
        aria-live="polite"
        onClick={() => {
          onSuccess({
            emiId: target.loanId,
            amount: Number(paymentAmount),
            date: paymentDate || getLocalTodayIso(),
            method: paymentMethod,
            reference: reference.trim(),
            paidByUserId: paidByUserId || undefined,
          });
          onClose();
        }}
        className="fixed inset-0 z-[140] flex flex-col items-center justify-center px-8 text-center text-white select-none cursor-pointer animate-in fade-in duration-200"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, #22C55E 0%, #059669 48%, #024B27 100%)",
        }}
      >
        <div className="flex flex-col items-center justify-center w-full max-w-xs">
          {/* Compact centered checkmark emblem; bursts overflow without adding gap */}
          <div className="relative w-[104px] h-[104px] flex items-center justify-center overflow-visible mb-4">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-28 h-28 rounded-full bg-[#86EFAC]/30 blur-2xl"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-36 h-36 rounded-full border-2 border-white/45 animate-pay-ripple"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-36 h-36 rounded-full bg-white/15 animate-pay-ripple-delayed"
            />

            {/* 12 Radial Gold / White / Mint Sparkles */}
            {sparkAngles.map((deg, idx) => (
              <span
                key={deg}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ transform: `rotate(${deg}deg)` }}
              >
                <span
                  className={cn(
                    "block animate-pay-spark rounded-full",
                    idx % 2 === 0 ? "w-[3px] h-3" : "w-1.5 h-1.5",
                    idx % 3 === 0
                      ? "bg-[#FDE68A]"
                      : idx % 3 === 1
                      ? "bg-white"
                      : "bg-[#BBF7D0]"
                  )}
                />
              </span>
            ))}

            {/* Self-drawing outer white halo ring */}
            <svg
              viewBox="0 0 104 104"
              className="pointer-events-none absolute w-[104px] h-[104px] -rotate-90"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="52"
                cy="52"
                r="49"
                stroke="rgba(255,255,255,0.88)"
                strokeWidth="2.6"
                strokeLinecap="round"
                className="animate-pay-ring"
              />
            </svg>

            {/* Elastic white check disk */}
            <div className="relative w-[84px] h-[84px] rounded-full bg-white shadow-[0_14px_34px_-6px_rgba(2,54,27,0.45)] flex items-center justify-center animate-pay-pop">
              <svg
                viewBox="0 0 64 64"
                className="w-11 h-11"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M17 33L27.5 43.5L47.5 22.5"
                  stroke="#059669"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-pay-check"
                />
              </svg>
            </div>
          </div>

          <div className="animate-pay-rise space-y-1">
            <p className="text-[30px] font-black tabular-nums tracking-tight leading-none">
              {formatCurrency(Number(paymentAmount) || 0, target.currency)}
            </p>
            <h3 className="text-[17px] font-extrabold tracking-tight leading-tight">
              Payment Recorded!
            </h3>
          </div>

          <p className="animate-pay-meta text-[12.5px] font-semibold text-white/85 max-w-xs mx-auto mt-1 leading-snug">
            {target.loanName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#02361B]/45 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-as-paid-title"
    >
      <div className="relative w-full max-w-lg bg-[#EDF8F2] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-emerald-100/90 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up">
        {/* Header Matching Add New EMI Aesthetic */}
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-7 pb-3.5 shrink-0">
          <div className="w-10 h-1 bg-emerald-950/15 rounded-full mx-auto mb-5 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="mark-as-paid-title"
                className="text-[22px] sm:text-[24px] font-black tracking-tight text-[#02361B] leading-tight"
              >
                Mark EMI as Paid
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                Record payment for{" "}
                <span className="font-bold text-[#0E6A39]">{target.loanName}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#02361B] hover:text-emerald-700 border border-white/80 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50"
              aria-label="Close modal"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {isDone ? (
          <div className="px-4 sm:px-6 pb-8 pt-2">
            <div className="bg-white rounded-[22px] border border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] p-8 text-center space-y-3.5">
              <div className="w-14 h-14 bg-[#E7F8EE] border border-[#BDEBD0] text-[#1C9E30] rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
                <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
              </div>
              <h4 className="text-lg font-black text-[#02361B] tracking-tight">
                Payment Recorded!
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                Schedule updated, outstanding principal recalculated, and entry saved to Payment History.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
            {/* Scrollable Body with Grouped White Cards */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
              {/* Loan Summary Pill Card */}
              <div className="bg-white rounded-[20px] border border-emerald-100/80 p-3.5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={{ background: visualTheme.heroGradient }}
                    className="w-11 h-11 rounded-[12px] p-1.5 flex items-center justify-center shrink-0 overflow-hidden"
                  >
                    <Image
                      src={visualTheme.imageUrl}
                      alt={target.loanCategory || "Loan"}
                      width={44}
                      height={44}
                      unoptimized
                      className={cn(
                        "max-h-full max-w-full object-contain pointer-events-none select-none",
                        visualTheme.isPhoto && "mix-blend-multiply scale-105"
                      )}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-[#02361B] text-xs sm:text-[13.5px] truncate">
                      {target.loanName}
                    </div>
                    <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                      {target.bankName ? `${target.bankName} • ` : ""}
                      Due {formattedDueDate}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    suppressHydrationWarning
                    className="text-sm sm:text-base font-black text-[#02361B] tracking-tight tabular-nums block"
                  >
                    {formatCurrency(target.emiAmount, target.currency)}
                  </span>
                  <span className="text-[10px] font-bold text-[#0E6A39] block">
                    Monthly EMI
                  </span>
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Shared Workspace Payer Selection */}
              {membersList.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <h4 className="text-[14px] font-black text-[#02361B] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#0E6A39]" />
                      <span>Paid By Member</span>
                    </h4>
                    <span className="text-[10.5px] text-slate-400 font-semibold">
                      Shared vault log
                    </span>
                  </div>

                  <div className="bg-white rounded-[20px] border border-emerald-100/80 p-2 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] grid grid-cols-2 gap-1.5">
                    {membersList.map((m) => {
                      const isSelected = paidByUserId === m.user_id;
                      const isMe = m.user_id === currentUserId;
                      const name = m.user?.name || "Member";

                      return (
                        <button
                          key={m.user_id}
                          type="button"
                          onClick={() => setPaidByUserId(m.user_id)}
                          className={cn(
                            "p-2 rounded-[14px] border text-left transition-all cursor-pointer flex items-center gap-2 touch-manipulation",
                            isSelected
                              ? "bg-[#E7F8EE] border-[#BDEBD0] shadow-2xs"
                              : "bg-white border-transparent hover:bg-slate-50"
                          )}
                        >
                          <div className="relative w-7 h-7 rounded-full bg-gradient-to-tr from-[#1C9E30] to-[#005E35] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden shadow-2xs">
                            {m.user?.profile_photo ? (
                              <Image
                                src={m.user.profile_photo}
                                alt={name}
                                fill
                                unoptimized
                                sizes="28px"
                                className="object-cover"
                              />
                            ) : (
                              <span>{name.charAt(0).toUpperCase()}</span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-[#02361B] block truncate">
                              {name} {isMe ? "(You)" : ""}
                            </span>
                            <span className="text-[10px] text-slate-400 block capitalize">
                              {m.role || "Member"}
                            </span>
                          </div>

                          {isSelected && (
                            <span className="w-4.5 h-4.5 rounded-full bg-[#1C9E30] text-white flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group 1: Payment Details (Date + Amount Paid) */}
              <div className="space-y-2">
                <h4 className="text-[14px] font-black text-[#02361B] px-0.5">
                  Payment Details
                </h4>

                <div className="bg-white rounded-[20px] border border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-slate-100">
                  {/* Row 1: Inline Expanding Date Picker (Add New EMI grouped variant) */}
                  <div>
                    <CustomDatePicker
                      variant="grouped"
                      label="Payment Date"
                      required
                      value={paymentDate}
                      onChange={setPaymentDate}
                      placeholder="Select payment date"
                    />
                  </div>

                  {/* Row 2: Amount Paid */}
                  <label
                    htmlFor="mark-paid-amount"
                    className="min-h-[52px] px-4 flex items-center justify-between gap-3 cursor-text hover:bg-slate-50/40 transition-colors rounded-b-[20px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 font-black text-xs shrink-0">
                        {currencySymbol}
                      </div>
                      <span className="text-[13px] sm:text-sm font-medium text-slate-500 whitespace-nowrap">
                        Amount Paid
                        <span className="text-rose-500 font-bold ml-1">*</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-0.5 flex-1 min-w-0">
                      {!isAmountFocused && paymentAmount.trim() !== "" && (
                        <span className="text-[15px] sm:text-sm font-black text-[#0E6A39] select-none leading-none">
                          {currencySymbol}
                        </span>
                      )}
                      <div className="inline-grid items-center">
                        <span
                          aria-hidden="true"
                          className="col-start-1 row-start-1 invisible whitespace-pre text-[15px] sm:text-sm font-black tabular-nums px-0.5 min-w-[2ch]"
                        >
                          {isAmountFocused
                            ? (paymentAmount || "0").padStart(8, " ")
                            : paymentAmount || "0"}
                        </span>
                        <input
                          id="mark-paid-amount"
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min="1"
                          required
                          value={paymentAmount}
                          onFocus={() => setIsAmountFocused(true)}
                          onBlur={() => setIsAmountFocused(false)}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="col-start-1 row-start-1 w-full h-10 bg-transparent border-0 text-right text-[15px] sm:text-sm font-black text-[#02361B] tabular-nums focus:outline-none touch-manipulation [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Group 2: Method & Reference (Payment Method Accordion + TXN + Notes) */}
              <div className="space-y-2" ref={paymentMenuRef}>
                <h4 className="text-[14px] font-black text-[#02361B] px-0.5">
                  Method &amp; Reference
                </h4>

                <div className="bg-white rounded-[20px] border border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-slate-100">
                  {/* Row 1: Payment Method Accordion Trigger (Add New EMI Step 4 style) */}
                  <button
                    type="button"
                    onClick={() => setIsPaymentMenuOpen((prev) => !prev)}
                    className="w-full min-h-[52px] px-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50/40 transition-colors rounded-t-[20px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">{currentPaymentOption?.icon}</span>
                      <span className="text-[13.5px] sm:text-sm font-bold text-[#02361B] truncate">
                        {currentPaymentOption?.label || paymentMethod}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {paymentMethod === "Auto Debit" && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[10.5px] font-bold text-[#0E6A39]">
                          Auto-Debit
                        </span>
                      )}
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-slate-400 transition-transform",
                          isPaymentMenuOpen && "rotate-180 text-emerald-700"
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
                                ? "bg-emerald-50 text-[#02361B] font-bold border border-emerald-200/80"
                                : "hover:bg-white text-slate-700"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {opt.icon}
                              <span className="truncate">{opt.label}</span>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#0E6A39] shrink-0 stroke-[2.5]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Row 2: Transaction Ref / UTR */}
                  <label
                    htmlFor="mark-paid-txn"
                    className="min-h-[52px] px-4 flex items-center justify-between gap-3 cursor-text rounded-b-[20px]"
                  >
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="w-6 h-6 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0">
                        <Hash className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[13px] sm:text-sm font-medium text-slate-500 whitespace-nowrap">
                        Ref / UTR <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
                      </span>
                    </div>

                    <input
                      id="mark-paid-txn"
                      type="text"
                      inputMode="text"
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck="false"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="e.g. UTR-982142"
                      className="flex-1 min-w-0 h-10 bg-transparent border-0 text-right font-mono text-[13px] sm:text-sm font-bold text-[#02361B] placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:outline-none touch-manipulation"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar Matching Add New EMI */}
            <div className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t border-emerald-100/80 shrink-0">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 min-h-[48px] rounded-2xl btn-gradient-glow text-white text-sm font-extrabold shadow-md shadow-emerald-600/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Recording...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm &amp; Mark Paid</span>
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

/**
 * Portal modal / bottom sheet for recording an EMI installment payment,
 * styled with Add New EMI grouped-card inputs and category artwork.
 */
export function MarkAsPaidModal({
  isOpen,
  onClose,
  emi,
  familyMembers,
  onSuccess,
}: MarkAsPaidModalProps) {
  const { user } = useAuth();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const membersList = useMemo(() => {
    if (familyMembers && familyMembers.length > 0) return familyMembers;
    if (emi && "family" in emi && emi.family && Array.isArray(emi.family.members)) {
      return emi.family.members;
    }
    if (emi && "familyMembers" in emi && Array.isArray((emi as PayTarget).familyMembers)) {
      return (emi as PayTarget).familyMembers as FamilyMemberWithUser[];
    }
    return [];
  }, [familyMembers, emi]);

  if (!isOpen || !emi || !mounted) return null;

  const target = normalizeTarget(emi, user?.preferred_currency || "INR");

  return createPortal(
    <MarkAsPaidSheetBody
      key={`${target.loanId}-${target.scheduleId ?? "next"}`}
      target={target}
      membersList={membersList}
      currentUserId={user?.id}
      onClose={onClose}
      onSuccess={onSuccess}
    />,
    document.body
  );
}
