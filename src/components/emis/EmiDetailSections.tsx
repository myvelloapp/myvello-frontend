"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  Landmark,
  CreditCard,
  Wallet,
  TrendingUp,
  Lock,
  Clock,
  BellOff,
  BadgePercent,
  Sparkles,
} from "lucide-react";
import {
  ChevronLeft,
  Pencil,
  MoreHorizontal,
  Download,
  Archive,
  ArchiveRestore,
  Trash2,
  RotateCcw,
  Calendar,
  CheckCircle2,
  Percent,
  Users,
} from "@/components/icons/SolarIcons";
import { Emi, EmiSchedule } from "@/types";
import { BankLogo } from "@/components/ui/BankLogo";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { parseLocalIsoDate } from "@/lib/subscriptionBrands";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { cn } from "@/lib/utils";

export interface ScheduleWithBreakdown extends EmiSchedule {
  principalPart: number;
  interestPart: number;
  year: string;
}

/**
 * Formats a day of month number with its English ordinal suffix (1st, 2nd, 3rd, 10th, etc.).
 */
export function ordinalDay(day: number | string | undefined | null): string {
  const num = Number(day) || 1;
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

/**
 * Computes per-installment principal and interest components using reducing-balance amortization.
 */
export function buildScheduleAmortization(
  loan: Emi,
  schedules: EmiSchedule[]
): ScheduleWithBreakdown[] {
  const originalPrincipal = Number(loan.original_loan_amount) || 0;
  const feeAmount = Number(loan.processing_fee) || 0;
  const effectivePrincipal =
    feeAmount > 0 && loan.processing_fee_type === "financed"
      ? originalPrincipal + feeAmount
      : originalPrincipal;

  const annualRate = Number(loan.interest_rate) || 0;
  const monthlyRate = annualRate > 0 ? annualRate / (12 * 100) : 0;
  const regularEmi = Number(loan.emi_amount) || 0;

  let balance = effectivePrincipal;

  return schedules.map((schedule, index) => {
    const dueAmount = Number(schedule.due_amount) || regularEmi;
    const isLast = index === schedules.length - 1;

    let interestPart = 0;
    let principalPart = 0;

    if (monthlyRate <= 0) {
      interestPart = 0;
      principalPart = balance > 0 ? Math.min(balance, dueAmount) : dueAmount;
    } else if (
      schedule.installment_number === 1 &&
      loan.first_emi_type === "bpi" &&
      regularEmi > 0 &&
      dueAmount > regularEmi
    ) {
      // Extra amount above regular EMI on broken-period first installment represents pre-EMI interest
      const baseInterest = Math.round(balance * monthlyRate);
      principalPart = Math.max(0, regularEmi - baseInterest);
      interestPart = Math.max(0, dueAmount - principalPart);
    } else {
      const rawInterest = balance * monthlyRate;
      interestPart = Math.min(dueAmount, Math.max(0, Math.round(rawInterest)));
      principalPart = Math.max(0, Math.round((dueAmount - interestPart) * 100) / 100);
      if (isLast && balance > 0 && balance < dueAmount) {
        principalPart = Math.round(balance * 100) / 100;
        interestPart = Math.max(0, Math.round((dueAmount - principalPart) * 100) / 100);
      }
    }

    balance = Math.max(0, balance - principalPart);
    const yearMatch = (schedule.due_date || "").match(/^(\d{4})/);
    const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());

    return {
      ...schedule,
      principalPart,
      interestPart,
      year,
    };
  });
}

interface EmiDetailTopBarProps {
  vaultLabel: string;
  isFamilyShared: boolean;
  isExiting: boolean;
  isClosed: boolean;
  isCompleted: boolean;
  canForeclose: boolean;
  isArchiving: boolean;
  hasNextDue?: boolean;
  onBack: () => void;
  onEdit: () => void;
  onPayNext?: () => void;
  onForeclose: () => void;
  onExportCsv: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

/**
 * Minimalist popup header bar matching the mobile & desktop detail design.
 */
export function EmiDetailTopBar({
  vaultLabel,
  isFamilyShared,
  isExiting,
  isClosed,
  isCompleted,
  canForeclose,
  isArchiving,
  hasNextDue = false,
  onBack,
  onEdit,
  onPayNext,
  onForeclose,
  onExportCsv,
  onToggleArchive,
  onDelete,
}: EmiDetailTopBarProps) {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  return (
    <div className="flex items-center justify-between gap-3">
      {/* Left: Mobile/Tablet Back button + module title / Desktop Vault name */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          disabled={isExiting}
          aria-label="Go back"
          title="Back (Esc)"
          className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-emerald-200/75 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="sm:hidden text-[16px] font-black tracking-tight text-[#02361B] truncate">
            EMIs
          </span>
          <span className="hidden sm:inline text-lg lg:text-[24px] font-black tracking-tight text-[#02361B] truncate">
            {vaultLabel}
          </span>
          <span
            className={cn(
              "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
              isFamilyShared
                ? "bg-teal-50/90 text-teal-800 border-teal-200/80"
                : "bg-white/80 text-[#2E5541] border-emerald-200/75"
            )}
          >
            {isFamilyShared ? (
              <Users className="w-3 h-3 text-teal-600" />
            ) : (
              <Lock className="w-3 h-3 text-[#5A7D6B]" />
            )}
            <span>{isFamilyShared ? "Shared Group" : "Private"}</span>
          </span>
        </div>
      </div>

      {/* Right: Desktop quick Mark Paid + Edit + More dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        {!isClosed && !isCompleted && hasNextDue && onPayNext && (
          <button
            type="button"
            onClick={onPayNext}
            className="hidden sm:inline-flex h-10 px-4 rounded-[14px] bg-gradient-to-r from-[#16A34A] to-[#059669] hover:from-[#15803D] hover:to-[#047857] text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 items-center gap-1.5 cursor-pointer active:scale-95 transition-all touch-manipulation"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.4]" />
            <span>Mark Next Paid</span>
          </button>
        )}

        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit loan details"
          title="Edit Loan"
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-emerald-200/75 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] hover:text-emerald-700 transition-all cursor-pointer active:scale-95 touch-manipulation"
        >
          <Pencil className="w-4 h-4 stroke-[2.1]" />
        </button>

        <div className="relative inline-block text-left">
          <button
            type="button"
            onClick={() => setIsMoreOpen((prev) => !prev)}
            aria-label="More loan actions"
            aria-expanded={isMoreOpen}
            title="More Actions"
            className={cn(
              "relative w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-emerald-200/75 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 touch-manipulation",
              isMoreOpen && "z-50 ring-2 ring-emerald-500/25 border-emerald-300 text-emerald-700 bg-white"
            )}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {isMoreOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-[#02361B]/25 backdrop-blur-[2px] animate-fade-in"
                onClick={() => setIsMoreOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 z-50 w-56 bg-white rounded-[20px] shadow-[0_18px_44px_-8px_rgba(2,54,27,0.22)] border border-emerald-200/75 p-1.5 text-left space-y-0.5 animate-fade-in">
                {!isClosed && !isCompleted && canForeclose && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      onForeclose();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-amber-50 text-amber-800 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                  >
                    <Landmark className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Foreclose Loan</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onExportCsv();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#F4FBF7] text-[#1D4030] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                >
                  <Download className="w-4 h-4 text-[#4D7260] shrink-0" />
                  <span>Export Schedule (CSV)</span>
                </button>

                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onToggleArchive();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#F4FBF7] text-[#1D4030] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                >
                  {isClosed ? (
                    <>
                      <ArchiveRestore className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Reactivate Loan</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4 text-[#4D7260] shrink-0" />
                      <span>Archive Loan</span>
                    </>
                  )}
                </button>

                <div className="my-1 border-t border-emerald-100/80" />

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onDelete();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                >
                  <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>Delete Loan</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface EmiDetailHeroCardProps {
  loan: Emi;
  paidCount: number;
  totalCount: number;
  progressPercent: number;
  outstandingPrincipal: number;
  sanctionedAmount: number;
  paidTotalAmount: number;
  nextDueDate?: string | null;
  nextSchedule?: EmiSchedule | null;
  currency: string;
  defaultReminderTime?: string;
  saveSuccess: boolean;
  onPayNext?: () => void;
}

function computeDaysUntilDue(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  const parsed = parseLocalIsoDate(isoDate);
  if (!parsed) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/**
 * Top summary hero:
 * - Mobile (< sm): Purpose-built Emerald Loan Payoff Cockpit — circular bank payoff ring,
 *   giant remaining balance, paid-vs-remaining bar, and direct Next EMI "Mark Paid" action card.
 * - Desktop (sm+): Classic horizontal artwork + progress overview card.
 */
export function EmiDetailHeroCard({
  loan,
  paidCount,
  totalCount,
  progressPercent,
  outstandingPrincipal,
  sanctionedAmount,
  paidTotalAmount,
  nextDueDate,
  nextSchedule,
  currency,
  defaultReminderTime = DEFAULT_REMINDER_TIME,
  saveSuccess,
  onPayNext,
}: EmiDetailHeroCardProps) {
  const visualTheme = getCategoryVisualTheme(loan.loan_category, loan.loan_name);
  const isClosed = loan.status === "closed";
  const isCompleted = loan.status === "completed";
  const statusLabel = isClosed ? "Archived" : isCompleted ? "Completed" : "Active";

  const customTime = normalizeReminderTime(loan.reminder_time);
  const effectiveReminderTime =
    customTime ||
    normalizeReminderTime(loan.effective_reminder_time) ||
    normalizeReminderTime(defaultReminderTime) ||
    DEFAULT_REMINDER_TIME;

  const dueLabel = nextDueDate
    ? formatDate(nextDueDate)
    : isCompleted
    ? "All Paid"
    : isClosed
    ? "Archived"
    : "—";

  const nextDueDays = computeDaysUntilDue(nextSchedule?.due_date || nextDueDate);
  const isNextOverdue =
    !isClosed && !isCompleted && nextDueDays !== null && nextDueDays < 0;
  const isNextDueSoon =
    !isClosed && !isCompleted && nextDueDays !== null && nextDueDays >= 0 && nextDueDays <= 5;

  const nextBadgeText =
    nextDueDays === null
      ? null
      : nextDueDays < 0
      ? `${Math.abs(nextDueDays)}d overdue`
      : nextDueDays === 0
      ? "Due today"
      : nextDueDays === 1
      ? "Tomorrow"
      : `In ${nextDueDays}d`;

  // Circular payoff ring geometry (mobile hero)
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, progressPercent)) / 100);

  return (
    <>
      {/* MOBILE (< sm): Distinct Emerald Loan Payoff Cockpit */}
      <div className="sm:hidden pt-1 space-y-3 animate-emi-loan-in">
        {/* Identity + Payoff Ring + Remaining Balance Card */}
        <div className="bg-white/95 rounded-[24px] border border-emerald-200/80 shadow-[0_8px_28px_-10px_rgba(2,54,27,0.14)] p-4 space-y-4">
          {/* Top row: Circular Category Artwork Payoff Ring + Identity with inline Bank Logo */}
          <div className="flex items-center gap-3.5">
            <div className="relative w-[74px] h-[74px] shrink-0 select-none flex items-center justify-center">
              <svg
                viewBox="0 0 74 74"
                className="absolute inset-0 w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="37"
                  cy="37"
                  r={ringRadius}
                  fill="none"
                  stroke="#E2F4EA"
                  strokeWidth="4.5"
                />
                <circle
                  cx="37"
                  cy="37"
                  r={ringRadius}
                  fill="none"
                  stroke={isClosed ? "#7A9E8B" : isCompleted ? "#0284C7" : "#16A34A"}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div
                style={{ background: visualTheme.heroGradient }}
                className="w-[56px] h-[56px] rounded-full shadow-xs border border-white/90 flex items-center justify-center overflow-hidden p-1.5"
              >
                <Image
                  src={visualTheme.imageUrl}
                  alt={loan.loan_category}
                  width={56}
                  height={56}
                  unoptimized
                  className={cn(
                    "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
                    visualTheme.isPhoto && "mix-blend-multiply scale-110"
                  )}
                />
              </div>
              <span
                className={cn(
                  "absolute -bottom-1 px-1.5 py-[1px] rounded-full text-[9px] font-black tabular-nums border shadow-2xs leading-tight",
                  isClosed
                    ? "bg-[#E9F5EE] text-[#2E5541] border-emerald-200/75"
                    : isCompleted
                    ? "bg-sky-50 text-sky-700 border-sky-200"
                    : "bg-[#02361B] text-white border-white"
                )}
              >
                {progressPercent}%
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-[16.5px] font-black text-[#02361B] leading-snug tracking-tight line-clamp-2">
                  {loan.loan_name}
                </h1>
                {saveSuccess && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#16A34A] text-white shrink-0">
                    Saved
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <BankLogo bankName={loan.lender_name} size="sm" />
                <p className="text-[11.5px] font-semibold text-[#5A7D6B] truncate">
                  {loan.lender_name} &bull; {loan.loan_category}
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 h-[21px] px-2 rounded-full text-[10px] font-extrabold border whitespace-nowrap",
                    isClosed
                      ? "bg-[#E9F5EE] text-[#2E5541] border-emerald-200/75"
                      : isCompleted
                      ? "bg-sky-50 text-sky-700 border-sky-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200/90"
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      isClosed
                        ? "bg-[#7A9E8B]"
                        : isCompleted
                        ? "bg-sky-500"
                        : "bg-emerald-500"
                    )}
                  />
                  <span>{statusLabel}</span>
                </span>

                <span className="inline-flex items-center gap-1 h-[21px] px-2 rounded-full bg-[#F4FBF7] text-[#0E6A39] border border-emerald-200/70 text-[10px] font-bold whitespace-nowrap max-w-[155px] truncate">
                  {loan.payment_method === "Auto Debit" || loan.debit_bank_name ? (
                    <>
                      <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">Auto-Debit</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-2.5 h-2.5 shrink-0 text-emerald-600" />
                      <span className="truncate">{loan.payment_method}</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Remaining Balance Spotlight + Paid vs Left Bar */}
          <div className="pt-3 border-t border-emerald-100/90 space-y-2">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-[#5A7D6B]">
                  {isCompleted ? "Total Repaid" : "Remaining Balance"}
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span
                    suppressHydrationWarning
                    className="text-[29px] font-black text-[#02361B] tracking-[-0.03em] leading-none tabular-nums"
                  >
                    {formatCurrency(
                      isCompleted ? paidTotalAmount : outstandingPrincipal,
                      currency
                    )}
                  </span>
                  <span
                    suppressHydrationWarning
                    className="text-[11.5px] font-semibold text-[#5A7D6B] tabular-nums whitespace-nowrap"
                  >
                    of {formatCurrency(sanctionedAmount, currency)}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0 pb-0.5">
                <span className="text-[11px] font-extrabold text-[#02361B] tabular-nums block leading-tight">
                  {paidCount} / {totalCount}
                </span>
                <span className="text-[9.5px] font-semibold text-[#5A7D6B] block leading-tight">
                  EMIs paid
                </span>
              </div>
            </div>

            {/* Segmented Repayment Progress Bar */}
            <div className="w-full h-2.5 bg-[#E6F4EC] rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700 ease-out",
                  progressPercent > 0
                    ? isCompleted
                      ? "bg-gradient-to-r from-sky-500 to-emerald-500"
                      : "bg-gradient-to-r from-[#16A34A] to-[#059669]"
                    : "bg-transparent"
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10.5px] font-semibold">
              <span className="text-[#059669] tabular-nums">
                {formatCurrency(paidTotalAmount, currency)} paid
              </span>
              <span className="text-[#5A7D6B] tabular-nums">
                {isCompleted
                  ? "Debt-free"
                  : `${formatCurrency(outstandingPrincipal, currency)} left`}
              </span>
            </div>
          </div>
        </div>

        {/* Dedicated Next-EMI Quick-Pay Action Strip (The #1 User Task) */}
        {!isClosed && !isCompleted && nextSchedule && (
          <div
            className={cn(
              "rounded-[20px] px-4 py-3 border shadow-[0_6px_20px_-8px_rgba(2,54,27,0.12)] flex items-center justify-between gap-3",
              isNextOverdue
                ? "bg-rose-50/95 border-rose-200/90"
                : isNextDueSoon
                ? "bg-amber-50/95 border-amber-200/90"
                : "bg-white/95 border-emerald-200/80"
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={cn(
                    "text-[9.5px] font-extrabold uppercase tracking-[0.06em]",
                    isNextOverdue
                      ? "text-rose-700"
                      : isNextDueSoon
                      ? "text-amber-700"
                      : "text-[#059669]"
                  )}
                >
                  Next EMI &bull; #{nextSchedule.installment_number}
                </span>
                {nextBadgeText && (
                  <span
                    className={cn(
                      "px-1.5 py-[1px] rounded-full text-[9.5px] font-extrabold border leading-tight",
                      isNextOverdue
                        ? "bg-rose-100 text-rose-700 border-rose-200"
                        : isNextDueSoon
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                    )}
                  >
                    {nextBadgeText}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span
                  suppressHydrationWarning
                  className="text-[16px] font-black text-[#02361B] tabular-nums leading-tight"
                >
                  {formatCurrency(nextSchedule.due_amount, currency)}
                </span>
                <span className="text-[11px] font-semibold text-[#5A7D6B] truncate">
                  due {formatDate(nextSchedule.due_date)}
                </span>
              </div>
            </div>

            {onPayNext && (
              <button
                type="button"
                onClick={onPayNext}
                className={cn(
                  "h-10 px-4 rounded-full text-white text-[12px] font-extrabold shadow-md inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all touch-manipulation",
                  isNextOverdue
                    ? "bg-gradient-to-r from-rose-600 to-rose-700 shadow-rose-600/25"
                    : "bg-gradient-to-r from-[#16A34A] to-[#059669] shadow-emerald-600/25"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.4]" />
                <span>Mark Paid</span>
              </button>
            )}
          </div>
        )}

        {isCompleted && (
          <div className="rounded-[20px] px-4 py-3 bg-emerald-50/95 border border-emerald-200/90 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-black text-[#02361B]">Loan Fully Repaid!</p>
              <p className="text-[11px] font-medium text-[#0E6A39]">
                All {totalCount} instalments have been settled.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP (sm+): Horizontal Overview Card */}
      <div className="hidden sm:block bg-white rounded-[22px] border border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] p-5 animate-emi-loan-in">
      <div className="flex items-center gap-5">
        {/* Left: Category Artwork Tile with Docked Status Pill */}
        <div className="relative shrink-0 pb-3 select-none">
          <div
            style={{ background: visualTheme.heroGradient, animationDelay: "90ms" }}
            className="w-[120px] h-[112px] rounded-[16px] p-2 flex items-center justify-center overflow-hidden animate-emi-thumb-pop"
          >
            <Image
              src={visualTheme.imageUrl}
              alt={loan.loan_category}
              width={120}
              height={112}
              unoptimized
              className={cn(
                "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
                visualTheme.isPhoto && "mix-blend-multiply scale-105"
              )}
            />
          </div>

          <span
            className={cn(
              "absolute bottom-0 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs whitespace-nowrap",
              isClosed
                ? "bg-[#E9F5EE] text-[#2E5541] border-emerald-200/75"
                : isCompleted
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : "bg-emerald-50 text-[#1C9E30] border-emerald-200"
            )}
          >
            {statusLabel}
          </span>
        </div>

        {/* Right: Loan Identity, Auto-Debit Pill & Progress */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h1 className="text-lg lg:text-xl font-black text-[#02361B] leading-snug break-words">
              {loan.loan_name}
            </h1>
            {saveSuccess && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1C9E30] text-white shadow-xs shrink-0">
                Changes saved
              </span>
            )}
          </div>

          <div className="text-xs font-medium text-[#5A7D6B] flex items-center gap-1.5 flex-wrap">
            <BankLogo bankName={loan.lender_name} size="xs" />
            <span className="font-semibold text-[#2E5541]">
              {loan.lender_name}
            </span>
            <span>•</span>
            <span className="truncate">{loan.loan_category}</span>
            {loan.loan_reference && (
              <>
                <span>•</span>
                <span className="font-mono text-[11px] text-[#4D7260]">
                  {loan.loan_reference}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(loan.payment_method === "Auto Debit" || loan.debit_bank_name) ? (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/75 max-w-full truncate"
                title={`Auto-debit registered with ${loan.debit_bank_name || loan.lender_name}`}
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  Auto-Debit: {loan.debit_bank_name || loan.lender_name}
                </span>
                {loan.debit_account_number && (
                  <span className="text-emerald-600/85 font-mono">
                    ({loan.debit_account_number})
                  </span>
                )}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-[#F4FBF7] text-[#2E5541] border border-emerald-200/75 max-w-full truncate">
                <CreditCard className="w-3 h-3 shrink-0 text-[#5A7D6B]" />
                <span className="truncate">{loan.payment_method}</span>
              </span>
            )}

            {loan.reminder_enabled === false ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-[#F4FBF7] text-[#5A7D6B] border border-emerald-200/75"
                title="Automated reminders are disabled for this loan"
              >
                <BellOff className="w-3 h-3 shrink-0" />
                <span>Alerts Off</span>
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-[#F4FBF7] text-[#2E5541] border border-emerald-200/75"
                title={
                  customTime
                    ? `Custom reminder time: ${formatReminderTimeDisplay(effectiveReminderTime)}`
                    : `Default reminder time from Reminder Settings: ${formatReminderTimeDisplay(effectiveReminderTime)}`
                }
              >
                <Clock className="w-3 h-3 shrink-0 text-[#1C9E30]" />
                <span>Alert: {formatReminderTimeDisplay(effectiveReminderTime)}</span>
              </span>
            )}
          </div>

          {/* Progress Info + Bar */}
          <div className="pt-0.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#5A7D6B] truncate">
                {paidCount} of {totalCount} EMIs paid
              </span>

              <div className="flex items-center gap-1 font-semibold text-[#1D4030] shrink-0">
                <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="whitespace-nowrap">{dueLabel}</span>
              </div>

              <span className="text-emerald-700 font-black tabular-nums shrink-0">
                {progressPercent}%
              </span>
            </div>

            <div className="w-full h-2 bg-[#E9F5EE] rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700 ease-out",
                  progressPercent > 0
                    ? "bg-gradient-to-r from-emerald-500 to-[#1C9E30]"
                    : "bg-transparent"
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

interface LoanKpiCardsRowProps {
  emiAmount: number;
  dueDay: number;
  outstandingPrincipal: number;
  sanctionedAmount: number;
  remainingCount: number;
  paidCount: number;
  interestRate?: number | string | null;
  totalCount: number;
  maturityDateStr: string;
  totalInterest: number;
  totalPayable: number;
  currency: string;
}

/**
 * Swipeable horizontal KPI strip on mobile/tablet and 5-column KPI grid on desktop.
 */
export function LoanKpiCardsRow({
  emiAmount,
  dueDay,
  outstandingPrincipal,
  sanctionedAmount,
  remainingCount,
  paidCount,
  interestRate,
  totalCount,
  maturityDateStr,
  totalInterest,
  totalPayable,
  currency,
}: LoanKpiCardsRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !scrollerRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: scrollerRef.current.scrollLeft,
    };
    scrollerRef.current.style.scrollSnapType = "none";
    scrollerRef.current.style.scrollBehavior = "auto";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !scrollerRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    scrollerRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const endMouseDrag = () => {
    if (!dragStateRef.current.isDown || !scrollerRef.current) return;
    dragStateRef.current.isDown = false;
    scrollerRef.current.style.scrollSnapType = "";
    scrollerRef.current.style.scrollBehavior = "";
  };

  const rateFormatted =
    interestRate !== undefined && interestRate !== null && interestRate !== ""
      ? Number(interestRate).toFixed(2)
      : "0.00";

  const cards = [
    {
      key: "monthly",
      value: formatCurrency(emiAmount, currency),
      suffix: undefined,
      label: "Monthly EMI",
      sub: `${ordinalDay(dueDay)} of Every Month`,
      icon: Calendar,
      iconBg: "bg-sky-50 text-sky-500 border border-sky-100",
    },
    {
      key: "outstanding",
      value: formatCurrency(outstandingPrincipal, currency),
      suffix: undefined,
      label: "Outstanding",
      sub: `Sanctioned: ${formatCurrency(sanctionedAmount, currency)}`,
      icon: Wallet,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      key: "remaining",
      value: String(remainingCount),
      suffix: undefined,
      label: "Months Left",
      sub: `Total Paid EMI : ${paidCount}`,
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
    },
    {
      key: "interest",
      value: `${rateFormatted}%`,
      suffix: "p.a.",
      label: "Interest & Timeline",
      sub: `${totalCount} months • Ends ${maturityDateStr}`,
      icon: Percent,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      key: "total-interest",
      value: formatCurrency(totalInterest, currency),
      suffix: undefined,
      label: "Total Interest",
      sub: `Payable: ${formatCurrency(totalPayable, currency)}`,
      icon: TrendingUp,
      iconBg: "bg-amber-50 text-amber-600 border border-amber-100",
    },
  ];

  const hasInterest = Number(totalInterest) > 0;

  return (
    <div className="w-full">
      {/* MOBILE (< sm): 3 Smart Zero-Duplicate Insight Tiles (Zero horizontal clipping!) */}
      <div className="sm:hidden grid grid-cols-3 gap-2 animate-emi-stat-in">
        <div className="bg-white/95 rounded-[18px] border border-emerald-200/75 shadow-[0_4px_16px_-8px_rgba(2,54,27,0.1)] px-2 py-2.5 flex flex-col items-center text-center min-w-0">
          <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center mb-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <span
            suppressHydrationWarning
            className="text-[12.5px] font-black text-[#02361B] tabular-nums leading-tight truncate max-w-full"
          >
            {formatCurrency(emiAmount, currency)}
          </span>
          <span className="text-[9.5px] font-semibold text-[#5A7D6B] truncate max-w-full mt-0.5">
            {ordinalDay(dueDay)} monthly
          </span>
          <span className="text-[9px] font-bold text-[#5A7D6B] truncate max-w-full">
            Monthly EMI
          </span>
        </div>

        <div className="bg-white/95 rounded-[18px] border border-emerald-200/75 shadow-[0_4px_16px_-8px_rgba(2,54,27,0.1)] px-2 py-2.5 flex flex-col items-center text-center min-w-0">
          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center mb-1.5 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-[12.5px] font-black text-[#02361B] tabular-nums leading-tight truncate max-w-full">
            {remainingCount} left
          </span>
          <span className="text-[9.5px] font-semibold text-[#5A7D6B] truncate max-w-full mt-0.5">
            Ends {maturityDateStr}
          </span>
          <span className="text-[9px] font-bold text-[#5A7D6B] truncate max-w-full">
            Tenure
          </span>
        </div>

        <div className="bg-white/95 rounded-[18px] border border-emerald-200/75 shadow-[0_4px_16px_-8px_rgba(2,54,27,0.1)] px-2 py-2.5 flex flex-col items-center text-center min-w-0">
          <div
            className={cn(
              "w-8 h-8 rounded-full border flex items-center justify-center mb-1.5 shrink-0",
              hasInterest
                ? "bg-amber-50 text-amber-600 border-amber-100"
                : "bg-teal-50 text-teal-600 border-teal-100"
            )}
          >
            {hasInterest ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : (
              <BadgePercent className="w-3.5 h-3.5" />
            )}
          </div>
          <span
            suppressHydrationWarning
            className="text-[12.5px] font-black text-[#02361B] tabular-nums leading-tight truncate max-w-full"
          >
            {hasInterest ? formatCurrency(totalInterest, currency) : "0%"}
          </span>
          <span className="text-[9.5px] font-semibold text-[#5A7D6B] truncate max-w-full mt-0.5">
            {hasInterest ? `${rateFormatted}% p.a.` : "No-cost EMI"}
          </span>
          <span className="text-[9px] font-bold text-[#5A7D6B] truncate max-w-full">
            {hasInterest ? "Total Interest" : "Interest"}
          </span>
        </div>
      </div>

      {/* DESKTOP (sm+): 5-Card KPI Strip */}
      <div
        ref={scrollerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onPointerLeave={endMouseDrag}
        className="hidden sm:flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar gap-2.5 py-1.5 -my-1.5 -mx-3.5 px-3.5 scroll-px-3.5 cursor-grab active:cursor-grabbing lg:mx-0 lg:px-0 xl:py-0 xl:my-0 xl:grid xl:grid-cols-5 xl:gap-3 xl:overflow-visible xl:cursor-default"
      >
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={c.key}
              style={{ animationDelay: `${80 + idx * 65}ms` }}
              className="shrink-0 w-auto min-w-[218px] sm:min-w-[234px] max-w-[300px] snap-start last:snap-end xl:min-w-0 xl:max-w-none xl:w-auto xl:shrink bg-white/95 backdrop-blur-xs rounded-[16px] px-3.5 py-2.5 sm:px-4 sm:py-3 xl:px-3 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.07)] border border-emerald-100/90 transition-all duration-200 hover:shadow-md hover:border-emerald-200/90 flex items-center gap-2.5 select-none animate-emi-stat-in"
            >
              <div
                className={cn(
                  "w-8 h-8 sm:w-9 sm:h-9 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0",
                  c.iconBg
                )}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    suppressHydrationWarning
                    className="text-[14px] sm:text-[15px] font-black text-[#02361B] tracking-tight whitespace-nowrap xl:truncate leading-tight"
                  >
                    {c.value}
                  </span>
                  {c.suffix && (
                    <span className="text-[11px] font-bold text-[#5A7D6B] shrink-0">
                      {c.suffix}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold text-[#2E5541] block whitespace-nowrap xl:truncate leading-tight mt-0.5">
                  {c.label}
                </span>
                <span className="text-[10.5px] xl:text-[10px] font-medium text-[#5A7D6B] block whitespace-nowrap xl:whitespace-normal leading-snug mt-0.5">
                  {c.sub}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
