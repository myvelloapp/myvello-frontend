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
  onBack: () => void;
  onEdit: () => void;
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
  onBack,
  onEdit,
  onForeclose,
  onExportCsv,
  onToggleArchive,
  onDelete,
}: EmiDetailTopBarProps) {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  return (
    <div className="flex items-center justify-between gap-3">
      {/* Left: Mobile/Tablet Back button (hidden on lg+ where top-right Close button is used) + Vault name */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          disabled={isExiting}
          aria-label="Go back"
          title="Back (Esc)"
          className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[15px] sm:text-lg lg:text-[24px] font-black tracking-tight text-[#02361B] truncate">
            {vaultLabel}
          </span>
          <span
            className={cn(
              "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
              isFamilyShared
                ? "bg-teal-50/90 text-teal-800 border-teal-200/80"
                : "bg-white/80 text-slate-600 border-slate-200/80"
            )}
          >
            {isFamilyShared ? (
              <Users className="w-3 h-3 text-teal-600" />
            ) : (
              <Lock className="w-3 h-3 text-slate-400" />
            )}
            <span>{isFamilyShared ? "Shared Group" : "Private"}</span>
          </span>
        </div>
      </div>

      {/* Right: Edit button + More dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit loan details"
          title="Edit Loan"
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] hover:text-emerald-700 transition-all cursor-pointer active:scale-95 touch-manipulation"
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
              "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 touch-manipulation",
              isMoreOpen && "ring-2 ring-emerald-500/20 border-emerald-300 text-emerald-700"
            )}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {isMoreOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsMoreOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 z-50 w-56 bg-white rounded-[18px] shadow-[0_16px_40px_-8px_rgba(15,23,42,0.18)] border border-slate-200/80 p-1.5 text-left space-y-0.5 animate-fade-in">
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
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                >
                  <Download className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Export Schedule (CSV)</span>
                </button>

                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onToggleArchive();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                >
                  {isClosed ? (
                    <>
                      <ArchiveRestore className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Reactivate Loan</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Archive Loan</span>
                    </>
                  )}
                </button>

                <div className="my-1 border-t border-slate-100" />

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
  nextDueDate?: string | null;
  defaultReminderTime?: string;
  saveSuccess: boolean;
}

/**
 * Top summary hero card displaying category artwork with docked status badge,
 * lender metadata, auto-debit pill, and EMI repayment progress.
 */
export function EmiDetailHeroCard({
  loan,
  paidCount,
  totalCount,
  progressPercent,
  nextDueDate,
  defaultReminderTime = DEFAULT_REMINDER_TIME,
  saveSuccess,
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

  return (
    <div className="bg-white rounded-[22px] border border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] p-3.5 sm:p-5 animate-emi-loan-in">
      <div className="flex items-center gap-3.5 sm:gap-5">
        {/* Left: Category Artwork Tile with Docked Status Pill */}
        <div className="relative shrink-0 pb-3 select-none">
          <div
            style={{ background: visualTheme.heroGradient, animationDelay: "90ms" }}
            className="w-[92px] h-[92px] sm:w-[120px] sm:h-[112px] rounded-[16px] p-2 flex items-center justify-center overflow-hidden animate-emi-thumb-pop"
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
                ? "bg-slate-100 text-slate-600 border-slate-200"
                : isCompleted
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : "bg-emerald-50 text-[#1C9E30] border-emerald-200"
            )}
          >
            {statusLabel}
          </span>
        </div>

        {/* Right: Loan Identity, Auto-Debit Pill & Progress */}
        <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h1 className="text-[15px] sm:text-lg lg:text-xl font-black text-[#02361B] leading-snug break-words">
              {loan.loan_name}
            </h1>
            {saveSuccess && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1C9E30] text-white shadow-xs shrink-0">
                Changes saved
              </span>
            )}
          </div>

          <div className="text-[11px] sm:text-xs font-medium text-slate-400 flex items-center gap-1.5 flex-wrap">
            <BankLogo bankName={loan.lender_name} size="xs" />
            <span className="font-semibold text-slate-600 truncate max-w-[160px] sm:max-w-none">
              {loan.lender_name}
            </span>
            <span>•</span>
            <span className="truncate">{loan.loan_category}</span>
            {loan.loan_reference && (
              <>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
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
                  <span className="text-emerald-600/85 font-mono hidden sm:inline">
                    ({loan.debit_account_number})
                  </span>
                )}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-600 border border-slate-200/80 max-w-full truncate">
                <CreditCard className="w-3 h-3 shrink-0 text-slate-400" />
                <span className="truncate">{loan.payment_method}</span>
              </span>
            )}

            {loan.reminder_enabled === false ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-400 border border-slate-200/80"
                title="Automated reminders are disabled for this loan"
              >
                <BellOff className="w-3 h-3 shrink-0" />
                <span>Alerts Off</span>
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-600 border border-slate-200/80"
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
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className="font-semibold text-slate-400 truncate">
                {paidCount} of {totalCount} EMIs paid
              </span>

              <div className="flex items-center gap-1 font-semibold text-slate-700 shrink-0">
                <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="whitespace-nowrap">{dueLabel}</span>
              </div>

              <span className="text-emerald-700 font-black tabular-nums shrink-0">
                {progressPercent}%
              </span>
            </div>

            <div className="w-full h-1.5 sm:h-2 bg-slate-100 rounded-full overflow-hidden">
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

  return (
    <div className="w-full">
      <div
        ref={scrollerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onPointerLeave={endMouseDrag}
        className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar gap-2.5 py-1.5 -my-1.5 -mx-3.5 px-3.5 scroll-px-3.5 cursor-grab active:cursor-grabbing lg:mx-0 lg:px-0 xl:py-0 xl:my-0 xl:grid xl:grid-cols-5 xl:gap-3 xl:overflow-visible xl:cursor-default"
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
                    <span className="text-[11px] font-bold text-slate-400 shrink-0">
                      {c.suffix}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold text-slate-600 block whitespace-nowrap xl:truncate leading-tight mt-0.5">
                  {c.label}
                </span>
                <span className="text-[10.5px] xl:text-[10px] font-medium text-slate-400 block whitespace-nowrap xl:whitespace-normal leading-snug mt-0.5">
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
