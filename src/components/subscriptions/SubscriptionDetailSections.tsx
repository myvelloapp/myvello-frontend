"use client";

import React, { useRef, useState } from "react";
import {
  PauseCircle,
  PlayCircle,
  XCircle,
  CreditCard,
  Wallet,
  TrendingUp,
  Repeat,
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
  Trash2,
  RotateCcw,
  Calendar,
  CheckCircle2,
  Users,
} from "@/components/icons/SolarIcons";
import type { Subscription } from "@/types/subscription";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { formatCurrency } from "@/lib/formatters";
import {
  computeMonthlyEquivalent,
  computeSubscriptionCycleProgress,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
  isSubscriptionMissedCycleLapsed,
} from "@/lib/subscriptionBrands";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { cn } from "@/lib/utils";

interface SubscriptionDetailTopBarProps {
  vaultLabel: string;
  isFamilyShared: boolean;
  isExiting: boolean;
  status: Subscription["status"];
  isPastDue?: boolean;
  isMutating: boolean;
  onBack: () => void;
  onEdit: () => void;
  onRecordPayment: () => void;
  onPauseOrResume: () => void;
  onCancelSub: () => void;
  onArchiveSub: () => void;
  onExportCsv: () => void;
  onDelete: () => void;
}

/**
 * Minimalist popup header bar matching EmiDetailTopBar in Violet theme.
 */
export function SubscriptionDetailTopBar({
  vaultLabel,
  isFamilyShared,
  isExiting,
  status,
  isPastDue = false,
  isMutating,
  onBack,
  onEdit,
  onRecordPayment,
  onPauseOrResume,
  onCancelSub,
  onArchiveSub,
  onExportCsv,
  onDelete,
}: SubscriptionDetailTopBarProps) {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const isPaused = status === "paused";
  const isInactive = status === "cancelled" || status === "archived";
  const showRenewResumeCta = isPaused && isPastDue;

  return (
    <div className="flex items-center justify-between gap-3">
      {/* Left: Mobile Back button + Vault Name + Privacy Badge */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          disabled={isExiting}
          aria-label="Go back"
          title="Back (Esc)"
          className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)] flex items-center justify-center text-[#1E1042] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[15px] sm:text-lg lg:text-[24px] font-black tracking-tight text-[#1E1042] truncate">
            {vaultLabel}
          </span>
          <span
            className={cn(
              "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
              isFamilyShared
                ? "bg-violet-50/90 text-[#5B21B6] border-violet-200/80"
                : "bg-white/80 text-slate-600 border-slate-200/80"
            )}
          >
            {isFamilyShared ? (
              <Users className="w-3 h-3 text-[#6D28D9]" />
            ) : (
              <Lock className="w-3 h-3 text-slate-400" />
            )}
            <span>{isFamilyShared ? "Shared Group" : "Private"}</span>
          </span>
        </div>
      </div>

      {/* Right: Primary Mark Paid / Renew & Resume + Edit + More Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {(!isInactive && (!isPaused || showRenewResumeCta)) && (
          <button
            type="button"
            onClick={onRecordPayment}
            className="hidden sm:inline-flex h-10 px-4 rounded-[14px] btn-gradient-violet text-white text-xs font-extrabold shadow-md shadow-violet-500/25 items-center gap-1.5 cursor-pointer active:scale-95 transition-all touch-manipulation"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.4]" />
            <span>{showRenewResumeCta ? "Renew & Resume" : "Mark Paid"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit subscription details"
          title="Edit Subscription"
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)] flex items-center justify-center text-[#1E1042] hover:text-[#6D28D9] transition-all cursor-pointer active:scale-95 touch-manipulation"
        >
          <Pencil className="w-4 h-4 stroke-[2.1]" />
        </button>

        <div className="relative inline-block text-left">
          <button
            type="button"
            onClick={() => setIsMoreOpen((prev) => !prev)}
            aria-label="More subscription actions"
            aria-expanded={isMoreOpen}
            title="More Actions"
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)] flex items-center justify-center text-[#1E1042] transition-all cursor-pointer active:scale-95 touch-manipulation",
              isMoreOpen && "ring-2 ring-violet-500/20 border-violet-300 text-[#6D28D9]"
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
              <div className="absolute right-0 top-full mt-2 z-50 w-56 bg-white rounded-[18px] shadow-[0_16px_40px_-8px_rgba(46,16,101,0.2)] border border-slate-200/80 p-1.5 text-left space-y-0.5 animate-fade-in">
                {!isInactive && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      onRecordPayment();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-violet-50 text-[#5B21B6] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    <span>Log Renewal Payment</span>
                  </button>
                )}

                {!isInactive && (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => {
                      setIsMoreOpen(false);
                      onPauseOrResume();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                  >
                    {isPaused ? (
                      <>
                        <PlayCircle className="w-4 h-4 text-[#6D28D9] shrink-0" />
                        <span>Resume Subscription</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Pause Subscription</span>
                      </>
                    )}
                  </button>
                )}

                {isInactive && (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => {
                      setIsMoreOpen(false);
                      onPauseOrResume();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-violet-50 text-[#5B21B6] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                  >
                    <PlayCircle className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    <span>Reactivate Subscription</span>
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
                  <span>Export Payments (CSV)</span>
                </button>

                {!isInactive && (
                  <>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => {
                        setIsMoreOpen(false);
                        onCancelSub();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Cancel Subscription</span>
                    </button>

                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => {
                        setIsMoreOpen(false);
                        onArchiveSub();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                    >
                      <Archive className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Archive Subscription</span>
                    </button>
                  </>
                )}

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
                  <span>Delete Subscription</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface SubscriptionDetailHeroCardProps {
  subscription: Subscription;
  defaultReminderTime?: string;
  saveSuccess: boolean;
  onRecordPayment: () => void;
}

/**
 * Top summary hero card displaying service logo artwork with docked status pill,
 * payment mode, reminder alert time, and billing-cycle progress track.
 */
export function SubscriptionDetailHeroCard({
  subscription,
  defaultReminderTime = DEFAULT_REMINDER_TIME,
  saveSuccess,
  onRecordPayment,
}: SubscriptionDetailHeroCardProps) {
  const brandTheme = getSubscriptionVisualTheme({
    name: subscription.name,
    merchant: subscription.merchant,
    websiteUrl: subscription.website_url,
    categoryName: subscription.category?.name,
  });

  const cycleMetrics = computeSubscriptionCycleProgress(
    subscription.next_payment_date,
    subscription.billing_cycle,
    subscription.billing_interval,
    subscription.days_until_due
  );
  const progressPercent =
    subscription.status === "paused" ||
    subscription.status === "cancelled" ||
    subscription.status === "archived"
      ? 0
      : Math.min(100, Math.max(0, Math.round(cycleMetrics.progress * 100)));

  const daysLeft = cycleMetrics.daysLeft;
  const isOverdue = subscription.status === "active" && daysLeft !== null && daysLeft < 0;
  const isLapsed = isSubscriptionMissedCycleLapsed({
    status: subscription.status,
    nextPaymentDate: subscription.next_payment_date,
    billingCycle: subscription.billing_cycle,
    billingInterval: subscription.billing_interval,
    fallbackDays: subscription.days_until_due,
  });

  const statusLabel =
    subscription.status === "paused"
      ? "Paused"
      : subscription.status === "cancelled"
      ? "Cancelled"
      : subscription.status === "archived"
      ? "Archived"
      : isOverdue
      ? "Overdue"
      : "Active";

  const customTime = normalizeReminderTime(subscription.reminder_time);
  const effectiveReminderTime =
    customTime ||
    normalizeReminderTime(subscription.effective_reminder_time) ||
    normalizeReminderTime(defaultReminderTime) ||
    DEFAULT_REMINDER_TIME;

  const countdownText =
    subscription.status !== "active"
      ? statusLabel
      : daysLeft === null
      ? getBillingCycleLabel(subscription.billing_cycle)
      : daysLeft < 0
      ? isLapsed
        ? `Lapsed • ${Math.abs(daysLeft)}d overdue`
        : `${Math.abs(daysLeft)}d overdue`
      : daysLeft === 0
      ? "Due today"
      : daysLeft === 1
      ? "1 day left in cycle"
      : `${daysLeft} days left in cycle`;

  const dueLabel = formatSubscriptionDate(subscription.next_payment_date);
  const isInactive =
    subscription.status === "cancelled" || subscription.status === "archived";

  return (
    <div className="bg-white rounded-[22px] border border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)] p-3.5 sm:p-5 animate-emi-loan-in">
      <div className="flex items-center gap-3.5 sm:gap-5">
        {/* Left: Brand Tile + Docked Status Pill */}
        <div className="relative shrink-0 pb-3 select-none">
          <div
            style={{ background: brandTheme.heroGradient, animationDelay: "90ms" }}
            className="w-[92px] h-[92px] sm:w-[120px] sm:h-[112px] rounded-[16px] p-2 flex items-center justify-center overflow-hidden animate-emi-thumb-pop border border-violet-100/60"
          >
            <SubscriptionLogo
              name={subscription.name}
              merchant={subscription.merchant}
              logoUrl={subscription.logo_url}
              websiteUrl={subscription.website_url}
              categoryName={subscription.category?.name}
              size="hero"
              className="shadow-sm"
            />
          </div>

          <span
            className={cn(
              "absolute bottom-0 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs whitespace-nowrap",
              subscription.status === "paused"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : isInactive
                ? "bg-slate-100 text-slate-600 border-slate-200"
                : isOverdue
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            )}
          >
            {statusLabel}
          </span>
        </div>

        {/* Right: Subscription Identity, Payment & Reminder Pills, Cycle Track */}
        <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h1 className="text-[15px] sm:text-lg lg:text-xl font-black text-[#1E1042] leading-snug break-words">
              {subscription.name}
            </h1>
            {saveSuccess && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#6D28D9] text-white shadow-xs shrink-0">
                Changes saved
              </span>
            )}
          </div>

          <div className="text-[11px] sm:text-xs font-medium text-slate-400 flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-600 truncate max-w-[160px] sm:max-w-none">
              {subscription.merchant}
            </span>
            <span>&bull;</span>
            <span className="truncate">
              {subscription.category?.name || brandTheme.shortLabel}
            </span>
            <span>&bull;</span>
            <span className="text-[#5B21B6] font-semibold">
              {getBillingCycleLabel(subscription.billing_cycle)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-violet-50 text-[#5B21B6] border border-violet-200/75 max-w-full truncate">
              {subscription.auto_renewal ? (
                <RotateCcw className="w-3 h-3 shrink-0" />
              ) : (
                <CreditCard className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">
                {subscription.payment_method || "Manual"}
                {subscription.auto_renewal ? " • Auto-Renew" : ""}
              </span>
            </span>

            {subscription.reminder_enabled === false ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-400 border border-slate-200/80"
                title="Automated reminders are disabled"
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
                    : `Default reminder time: ${formatReminderTimeDisplay(effectiveReminderTime)}`
                }
              >
                <Clock className="w-3 h-3 shrink-0 text-[#6D28D9]" />
                <span>Alert: {formatReminderTimeDisplay(effectiveReminderTime)}</span>
              </span>
            )}
          </div>

          {/* Mobile Quick Mark Paid / Renew & Resume CTA inside Hero */}
          {!isInactive && (subscription.status !== "paused" || (daysLeft !== null && daysLeft < 0)) && (
            <div className="sm:hidden pt-0.5">
              <button
                type="button"
                onClick={onRecordPayment}
                className="h-8 px-3.5 rounded-full btn-gradient-violet text-white text-[11.5px] font-extrabold shadow-xs inline-flex items-center gap-1.5 cursor-pointer active:scale-95 touch-manipulation"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {subscription.status === "paused" ? "Renew & Resume" : "Mark Paid"}
                </span>
              </button>
            </div>
          )}

          {/* Cycle Progress Info + Bar */}
          <div className="pt-0.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span
                className={cn(
                  "truncate",
                  isOverdue ? "font-bold text-rose-600" : "font-semibold text-slate-400"
                )}
              >
                {countdownText}
              </span>

              <div
                className={cn(
                  "flex items-center gap-1 font-semibold shrink-0",
                  isOverdue ? "text-rose-700" : "text-slate-700"
                )}
              >
                <Calendar
                  className={cn(
                    "w-3.5 h-3.5 shrink-0",
                    isOverdue ? "text-rose-500" : "text-[#6D28D9]"
                  )}
                />
                <span className="whitespace-nowrap">{dueLabel}</span>
              </div>

              <span
                className={cn(
                  "font-black tabular-nums shrink-0",
                  isOverdue ? "text-rose-600" : "text-[#5B21B6]"
                )}
              >
                {progressPercent}%
              </span>
            </div>

            <div className="w-full h-1.5 sm:h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700 ease-out",
                  progressPercent > 0
                    ? isOverdue
                      ? "bg-gradient-to-r from-rose-500 to-red-600"
                      : "bg-gradient-to-r from-violet-500 to-[#6D28D9]"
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

interface SubscriptionKpiCardsRowProps {
  subscription: Subscription;
  vaultCurrency: string;
}

/**
 * Swipeable 5-card KPI strip on mobile/tablet and 5-column grid on xl+ desktop,
 * mirroring LoanKpiCardsRow in Violet theme.
 */
export function SubscriptionKpiCardsRow({
  subscription,
  vaultCurrency,
}: SubscriptionKpiCardsRowProps) {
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

  const subCurrency = (subscription.currency || vaultCurrency || "INR").toUpperCase();
  const isForeign =
    subCurrency !== vaultCurrency.toUpperCase() &&
    subscription.converted_amount != null;

  const monthlyCost =
    subscription.monthly_equivalent ??
    computeMonthlyEquivalent(
      subscription.amount,
      subscription.billing_cycle,
      subscription.billing_interval
    );
  const annualCost = subscription.annual_equivalent ?? monthlyCost * 12;

  const totalPaid =
    subscription.payment_summary?.total_paid ??
    (subscription.payments || [])
      .filter((p) => p.payment_status === "paid")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const paidCount =
    subscription.payment_summary?.paid_count ??
    (subscription.payments || []).filter((p) => p.payment_status === "paid").length;

  const cycleMetrics = computeSubscriptionCycleProgress(
    subscription.next_payment_date,
    subscription.billing_cycle,
    subscription.billing_interval,
    subscription.days_until_due
  );

  const cards = [
    {
      key: "plan",
      value: formatCurrency(subscription.amount, subCurrency),
      suffix: getBillingCycleLabel(subscription.billing_cycle, true),
      label: "Plan Rate",
      sub: isForeign
        ? `≈ ${formatCurrency(Math.round(subscription.converted_amount || 0), subscription.converted_currency || vaultCurrency)} in ${vaultCurrency}`
        : `${subscription.auto_renewal ? "Auto-Renewal" : "Manual"} • ${subscription.payment_method || "Standard"}`,
      icon: Repeat,
      iconBg: "bg-violet-50 text-[#6D28D9] border border-violet-200/80",
    },
    {
      key: "monthly",
      value: formatCurrency(Math.round(monthlyCost), subCurrency),
      suffix: "/ mo",
      label: "Monthly Cost",
      sub:
        isForeign && subscription.converted_monthly_equivalent != null
          ? `≈ ${formatCurrency(Math.round(subscription.converted_monthly_equivalent), subscription.converted_currency || vaultCurrency)} / mo`
          : `Cycle: ${getBillingCycleLabel(subscription.billing_cycle)}`,
      icon: Wallet,
      iconBg: "bg-sky-50 text-sky-600 border border-sky-100",
    },
    {
      key: "paid",
      value: formatCurrency(totalPaid, subCurrency),
      suffix: undefined,
      label: "Total Logged Paid",
      sub:
        paidCount > 0
          ? `${paidCount} renewal${paidCount === 1 ? "" : "s"} recorded`
          : "No payments logged yet",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
    },
    {
      key: "renewal",
      value: formatSubscriptionDate(subscription.next_payment_date),
      suffix: undefined,
      label: "Next Renewal",
      sub:
        cycleMetrics.daysLeft !== null
          ? cycleMetrics.daysLeft < 0
            ? `${Math.abs(cycleMetrics.daysLeft)}d overdue`
            : cycleMetrics.daysLeft === 0
            ? "Due today"
            : `In ${cycleMetrics.daysLeft}d • Since ${formatSubscriptionDate(subscription.start_date)}`
          : `Started ${formatSubscriptionDate(subscription.start_date)}`,
      icon: Calendar,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      key: "annual",
      value: formatCurrency(Math.round(annualCost), subCurrency),
      suffix: "/ yr",
      label: "Annual Projected",
      sub:
        isForeign && subscription.converted_annual_equivalent != null
          ? `≈ ${formatCurrency(Math.round(subscription.converted_annual_equivalent), subscription.converted_currency || vaultCurrency)} / yr`
          : "12-month recurring spend",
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
              className="shrink-0 w-auto min-w-[218px] sm:min-w-[234px] max-w-[300px] snap-start last:snap-end xl:min-w-0 xl:max-w-none xl:w-auto xl:shrink bg-white/95 backdrop-blur-xs rounded-[16px] px-3.5 py-2.5 sm:px-4 sm:py-3 xl:px-3 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.06)] border border-violet-100/90 transition-all duration-200 hover:shadow-md flex items-center gap-2.5 select-none animate-emi-stat-in"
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
                    className="text-[14px] sm:text-[15px] font-black text-[#1E1042] tracking-tight whitespace-nowrap xl:truncate leading-tight"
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
