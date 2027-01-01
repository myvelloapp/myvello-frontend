"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Clock } from "lucide-react";
import {
  Check,
  MoreHorizontal,
  Calendar,
  Receipt,
  Pencil,
} from "@/components/icons/SolarIcons";
import { Emi, EmiPayment, EmiSchedule, User } from "@/types";
import { BankLogo } from "@/components/ui/BankLogo";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderDaysSummary,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";
import { ordinalDay, ScheduleWithBreakdown } from "./EmiDetailSections";

export type ScheduleFilterType = "all" | "pending" | "paid" | "overdue";
export type DetailTabType = "schedule" | "history" | "terms";

interface EmiDetailTabsCardProps {
  loan: Emi & {
    family?: { id: number; name: string } | null;
  };
  schedulesWithBreakdown: ScheduleWithBreakdown[];
  rawSchedules: EmiSchedule[];
  payments: EmiPayment[];
  currency: string;
  maturityDateStr: string;
  currentUser: User | null;
  isClosed: boolean;
  onMarkAsPaid: (schedule: EmiSchedule) => void;
  onMarkAsUnpaid?: (schedule: ScheduleWithBreakdown) => void;
  onEditTerms: () => void;
}

interface SpecRowItem {
  label: string;
  value: React.ReactNode;
  subValue?: string;
  fullWidth?: boolean;
}

function groupByYear<T>(items: T[], getYear: (item: T) => string): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const yr = getYear(item);
    const existing = groups.get(yr);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(yr, [item]);
    }
  }
  return Array.from(groups.entries());
}

/**
 * Unified 3-tab card containing Payment Schedule (year-grouped with per-EMI P&I),
 * Payment History (year-grouped transactions), and Loan Specifications.
 */
export function EmiDetailTabsCard({
  loan,
  schedulesWithBreakdown,
  rawSchedules,
  payments,
  currency,
  maturityDateStr,
  currentUser,
  isClosed,
  onMarkAsPaid,
  onMarkAsUnpaid,
  onEditTerms,
}: EmiDetailTabsCardProps) {
  const [activeTab, setActiveTab] = useState<DetailTabType>("schedule");
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilterType>("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFilterOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isFilterOpen]);

  const paidCount = useMemo(
    () => schedulesWithBreakdown.filter((s) => s.status === "paid").length,
    [schedulesWithBreakdown]
  );
  const pendingCount = useMemo(
    () => schedulesWithBreakdown.filter((s) => s.status !== "paid").length,
    [schedulesWithBreakdown]
  );
  const overdueCount = useMemo(
    () => schedulesWithBreakdown.filter((s) => s.status === "overdue").length,
    [schedulesWithBreakdown]
  );

  const filteredSchedules = useMemo(() => {
    return schedulesWithBreakdown.filter((s) => {
      if (scheduleFilter === "paid") return s.status === "paid";
      if (scheduleFilter === "pending") return s.status !== "paid";
      if (scheduleFilter === "overdue") return s.status === "overdue";
      return true;
    });
  }, [schedulesWithBreakdown, scheduleFilter]);

  const scheduleYears = useMemo(
    () => groupByYear(filteredSchedules, (s) => s.year),
    [filteredSchedules]
  );

  const paymentYears = useMemo(
    () =>
      groupByYear(payments, (p) => {
        const match = (p.payment_date || p.created_at || "").match(/^(\d{4})/);
        return match ? match[1] : String(new Date().getFullYear());
      }),
    [payments]
  );

  const scheduleMapById = useMemo(() => {
    const map = new Map<number, EmiSchedule>();
    for (const s of rawSchedules) {
      map.set(s.id, s);
    }
    return map;
  }, [rawSchedules]);

  const filterHeading =
    scheduleFilter === "all"
      ? "All Payments"
      : scheduleFilter === "pending"
      ? "Pending Payments"
      : scheduleFilter === "paid"
      ? "Paid Payments"
      : "Overdue Payments";

  const specificationRows = useMemo<SpecRowItem[]>(() => {
    const totalCount = loan.loan_tenure_months || loan.total_emis || rawSchedules.length || 0;
    const rateLabel =
      loan.interest_rate !== undefined && loan.interest_rate !== null && String(loan.interest_rate) !== ""
        ? `${Number(loan.interest_rate).toFixed(2)}% p.a.`
        : "0.00% p.a.";

    const rows: SpecRowItem[] = [
      {
        label: "Loan Name",
        value: loan.loan_name,
      },
      {
        label: "Lender / Bank / Institution",
        value: (
          <span className="inline-flex items-center gap-2">
            <BankLogo bankName={loan.lender_name} size="xs" />
            <span>{loan.lender_name}</span>
          </span>
        ),
      },
      {
        label: "Loan Category",
        value: loan.loan_category,
      },
      {
        label: "Sanctioned Principal Amount",
        value: formatCurrency(loan.original_loan_amount, currency),
      },
      {
        label: "Annual Interest Rate",
        value: rateLabel,
      },
      {
        label: "Loan Tenure",
        value: `${totalCount} months`,
      },
      {
        label: "Start Date & Maturity",
        value: `${formatDate(loan.loan_start_date)} to ${maturityDateStr}`,
      },
      {
        label: "Monthly Due Day",
        value: `Every month on the ${ordinalDay(loan.due_day)}`,
      },
      {
        label: "Payment Method",
        value:
          loan.payment_method === "Auto Debit"
            ? "Auto Debit (Bank Mandate / NACH)"
            : loan.payment_method,
        subValue:
          loan.payment_method === "Auto Debit" && (loan.debit_bank_name || loan.debit_account_number)
            ? `${loan.debit_bank_name || loan.lender_name}${
                loan.debit_account_number ? ` • ${loan.debit_account_number}` : ""
              }`
            : undefined,
      },
      {
        label: "First EMI Due Date",
        value: formatDate(loan.first_emi_date),
      },
      {
        label: "Vault & Privacy",
        value:
          loan.ownership_type === "family_shared"
            ? `Shared Group (${loan.family?.name || "Group Vault"})`
            : "Personal Vault (Private)",
      },
    ];

    const userDefaultReminderTime =
      normalizeReminderTime(currentUser?.notification_preferences?.default_reminder_time) ||
      DEFAULT_REMINDER_TIME;
    const customReminderTime = normalizeReminderTime(loan.reminder_time);
    const effectiveReminderTime =
      customReminderTime ||
      normalizeReminderTime(loan.effective_reminder_time) ||
      userDefaultReminderTime;
    const isRemindersOn = loan.reminder_enabled !== false;
    const daysSummary = formatReminderDaysSummary(loan.reminder_days_before);

    rows.push({
      label: "Automated Reminder Alerts",
      value: isRemindersOn ? (
        <span className="inline-flex items-center gap-1.5 flex-wrap">
          <Clock className="w-4 h-4 text-[#1C9E30] shrink-0" />
          <span>{formatReminderTimeDisplay(effectiveReminderTime)}</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-bold border",
              customReminderTime
                ? "bg-emerald-50 text-[#0E6A39] border-emerald-200"
                : "bg-slate-50 text-slate-500 border-slate-200"
            )}
          >
            {customReminderTime ? "Custom" : "Default"}
          </span>
        </span>
      ) : (
        <span className="text-slate-400">Disabled</span>
      ),
      subValue: isRemindersOn
        ? `${customReminderTime ? "Custom time for this loan" : "From Reminder Settings"} • ${daysSummary}`
        : "Enable alerts in Edit Loan to receive reminders",
    });

    if (loan.loan_reference) {
      rows.push({
        label: "Loan Account / Reference No.",
        value: <span className="font-mono">{loan.loan_reference}</span>,
      });
    }

    if (loan.first_emi_amount && Number(loan.first_emi_amount) > 0) {
      rows.push({
        label: "1st Month Custom / BPI EMI",
        value: formatCurrency(loan.first_emi_amount, currency),
      });
    }

    if (loan.processing_fee && Number(loan.processing_fee) > 0) {
      rows.push({
        label: "Processing Fee",
        value: formatCurrency(loan.processing_fee, currency),
        subValue:
          loan.processing_fee_type === "financed"
            ? "Financed into EMI principal"
            : "Deducted upfront from disbursal",
      });
    }

    return rows;
  }, [
    loan,
    rawSchedules.length,
    currency,
    maturityDateStr,
    currentUser?.notification_preferences?.default_reminder_time,
  ]);

  return (
    <div
      style={{ animationDelay: "120ms" }}
      className="bg-white rounded-[22px] border border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] overflow-hidden animate-emi-calendar-in"
    >
      {/* Top Tab Bar: Clean Pill Tabs (Matches My Groups filter bar for visual continuity) */}
      <ScrollFadeRow
        fadeSize={36}
        edgeShadowColor="rgba(255, 255, 255, 0.96)"
        className="border-b border-slate-100"
        scrollClassName="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
      >
        <div
          role="tablist"
          aria-label="Loan detail sections"
          className="flex items-center gap-1.5 w-max min-w-full sm:w-auto"
        >
          {(
            [
              {
                key: "schedule",
                mobileLabel: "Schedule",
                desktopLabel: "Payment Schedule",
                count: rawSchedules.length,
              },
              {
                key: "history",
                mobileLabel: "History",
                desktopLabel: "Payment History",
                count: payments.length,
              },
              {
                key: "terms",
                mobileLabel: "Details",
                desktopLabel: "Loan Specifications",
              },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.key);
                  setIsFilterOpen(false);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  isActive
                    ? "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs"
                    : "bg-transparent border-transparent text-slate-600 hover:text-[#02361B] hover:bg-slate-50 font-semibold"
                )}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.desktopLabel}</span>
                {"count" in tab && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center",
                      isActive
                        ? "bg-[#1C9E30] text-white"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </ScrollFadeRow>

      {/* TAB 1: PAYMENT SCHEDULE */}
      {activeTab === "schedule" && (
        <div className="animate-fade-in pb-3">
          {/* Sub-header + Filter Trigger */}
          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#02361B] tracking-tight">
              {filterHeading}
            </h2>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
                Showing {filteredSchedules.length} of {rawSchedules.length} instalments
              </span>

              <div ref={filterMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsFilterOpen((prev) => !prev)}
                  aria-label="Filter schedule installments"
                  aria-expanded={isFilterOpen}
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
                    isFilterOpen || scheduleFilter !== "all"
                      ? "bg-[#E7F8EE] text-[#02361B] ring-1 ring-[#BDEBD0]"
                      : "bg-slate-100 hover:bg-slate-200/75 text-slate-500"
                  )}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {isFilterOpen && (
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-44 bg-white rounded-[16px] shadow-[0_14px_34px_-8px_rgba(15,23,42,0.18)] border border-slate-200/80 p-1.5 space-y-0.5 animate-fade-in">
                      {(
                        [
                          { key: "all", label: `All (${rawSchedules.length})` },
                          { key: "pending", label: `Pending (${pendingCount})` },
                          { key: "paid", label: `Paid (${paidCount})` },
                          { key: "overdue", label: `Overdue (${overdueCount})` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setScheduleFilter(opt.key);
                            setIsFilterOpen(false);
                          }}
                          className={cn(
                            "w-full px-3 py-2 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer flex items-center justify-between",
                            scheduleFilter === opt.key
                              ? "bg-[#E7F8EE] text-[#02361B]"
                              : "text-slate-700 hover:bg-slate-50"
                          )}
                        >
                          <span>{opt.label}</span>
                          {scheduleFilter === opt.key && (
                            <Check className="w-3.5 h-3.5 text-[#1C9E30]" />
                          )}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {filteredSchedules.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 space-y-2">
              <Calendar className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">No instalments found for this filter.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {scheduleYears.map(([year, items]) => (
                <div key={year}>
                  <div className="flex items-center gap-2.5 px-4 sm:px-6 pt-2.5 pb-1">
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {year}
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>

                  <div className="divide-y divide-slate-100/80">
                    {items.map((item) => {
                      const isPaid = item.status === "paid";
                      const isOverdue = item.status === "overdue";
                      const isDueToday = item.status === "due_today";
                      const isDueSoon = item.status === "due_soon";
                      const canMarkPaid = !isPaid && !isClosed;
                      const canMarkUnpaid = isPaid && !isClosed && Boolean(onMarkAsUnpaid);

                      const paidAmountVal =
                        Number(item.paid_amount) > 0 ? item.paid_amount : item.due_amount;

                      return (
                        <div
                          key={item.id}
                          onClick={canMarkPaid ? () => onMarkAsPaid(item) : undefined}
                          role={canMarkPaid ? "button" : undefined}
                          tabIndex={canMarkPaid ? 0 : undefined}
                          onKeyDown={
                            canMarkPaid
                              ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onMarkAsPaid(item);
                                  }
                                }
                              : undefined
                          }
                          aria-label={
                            canMarkPaid
                              ? `Mark EMI ${item.installment_number} due on ${formatDate(
                                  item.due_date
                                )} as paid`
                              : undefined
                          }
                          className={cn(
                            "px-4 sm:px-6 py-3 flex items-center gap-3 transition-colors group",
                            canMarkPaid && "cursor-pointer hover:bg-emerald-50/45 active:bg-emerald-50/70"
                          )}
                        >
                          {/* Left Status Circle: Clickable green check on paid rows to undo back to unpaid */}
                          {isPaid ? (
                            <button
                              type="button"
                              disabled={!canMarkUnpaid}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (canMarkUnpaid) {
                                  onMarkAsUnpaid?.(item);
                                }
                              }}
                              title={
                                isClosed
                                  ? "Loan is archived"
                                  : "Click to mark back as unpaid"
                              }
                              aria-label={`Mark EMI ${item.installment_number} as unpaid`}
                              className={cn(
                                "p-1.5 -m-1.5 rounded-full flex items-center justify-center shrink-0 transition-all touch-manipulation focus:outline-none",
                                canMarkUnpaid
                                  ? "cursor-pointer group/tick active:scale-90"
                                  : "cursor-default opacity-80"
                              )}
                            >
                              <span
                                className={cn(
                                  "w-6 h-6 rounded-full bg-[#1C9E30] text-white flex items-center justify-center shadow-2xs transition-all",
                                  canMarkUnpaid &&
                                    "group-hover/tick:scale-105 group-hover/tick:ring-4 group-hover/tick:ring-emerald-500/20"
                                )}
                              >
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            </button>
                          ) : (
                            <span
                              title={
                                canMarkPaid
                                  ? "Click to mark this EMI as paid"
                                  : "Loan is archived"
                              }
                              className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                                isClosed
                                  ? "border-slate-300 bg-slate-50"
                                  : isOverdue
                                  ? "border-rose-500 group-hover:bg-rose-50 group-hover:scale-105"
                                  : "border-[#1C9E30] group-hover:bg-emerald-50 group-hover:scale-105"
                              )}
                            >
                              <Check
                                className={cn(
                                  "w-3 h-3 stroke-[3] opacity-0 transition-opacity",
                                  canMarkPaid && "group-hover:opacity-60",
                                  isOverdue ? "text-rose-500" : "text-[#1C9E30]"
                                )}
                              />
                            </span>
                          )}

                          {/* Right Full-Width Content Block */}
                          <div className="min-w-0 flex-1">
                            {/* Line 1: Title (+ Paid By on shared loans) | Inline Status/Amount */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap min-w-0">
                                <span className="text-[13px] sm:text-sm font-bold text-[#02361B] leading-snug">
                                  EMI {item.installment_number} – {formatDate(item.due_date)}
                                </span>

                                {loan.ownership_type === "family_shared" &&
                                  isPaid &&
                                  item.payment?.user && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/75">
                                      <span>Paid by {item.payment.user.name}</span>
                                    </span>
                                  )}
                              </div>

                              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                                {isPaid && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E7F8EE] text-[#1C9E30] border border-[#BDEBD0]">
                                    Paid
                                  </span>
                                )}
                                <span className="text-[13px] sm:text-sm font-black text-[#02361B] tabular-nums">
                                  {formatCurrency(item.due_amount, currency)}
                                </span>
                              </div>
                            </div>

                            {/* Line 2: Full-width breakdown (Paid spans edge-to-edge; Unpaid aligns Upcoming pill right) */}
                            {isPaid ? (
                              <p className="w-full text-[10.5px] sm:text-[11.5px] text-slate-400 font-medium mt-1 leading-relaxed">
                                <span className="whitespace-nowrap">
                                  Principal : {formatCurrency(item.principalPart, currency)}
                                </span>
                                {" • "}
                                <span className="whitespace-nowrap">
                                  Interest : {formatCurrency(item.interestPart, currency)}
                                </span>
                                {" • "}
                                <span className="whitespace-nowrap">
                                  Paid Amount : {formatCurrency(paidAmountVal, currency)}
                                </span>
                                {" • "}
                                <span className="whitespace-nowrap">
                                  Paid Date : {formatDate(item.paid_date || item.due_date)}
                                </span>
                              </p>
                            ) : (
                              <div className="flex items-center justify-between gap-2 mt-1">
                                <p className="text-[10.5px] sm:text-[11.5px] text-slate-400 font-medium leading-relaxed min-w-0">
                                  Principal : {formatCurrency(item.principalPart, currency)}
                                  {" • "}Interest : {formatCurrency(item.interestPart, currency)}
                                </p>
                                <span
                                  className={cn(
                                    "shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                                    isOverdue
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : isDueToday || isDueSoon
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : "bg-slate-50 text-slate-500 border-slate-200/90"
                                  )}
                                >
                                  {isOverdue
                                    ? "Overdue"
                                    : isDueToday
                                    ? "Due Today"
                                    : isDueSoon
                                    ? "Due Soon"
                                    : "Upcoming"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PAYMENT HISTORY */}
      {activeTab === "history" && (
        <div className="animate-fade-in pb-4">
          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#02361B] tracking-tight">
              Transactions
            </h2>
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
              {payments.length} {payments.length === 1 ? "payment" : "payments"} recorded
            </span>
          </div>

          {payments.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 space-y-2">
              <Receipt className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">No recorded payments yet.</p>
              <p className="text-[11px] text-slate-400">
                Payments will appear here once instalments are marked paid.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {paymentYears.map(([year, yearPayments]) => (
                <div key={year}>
                  <div className="flex items-center gap-2.5 px-4 sm:px-6 pt-2.5 pb-1">
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {year}
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>

                  <div className="divide-y divide-slate-100/80">
                    {yearPayments.map((p) => {
                      const linkedSchedule = p.emi_schedule_id
                        ? scheduleMapById.get(p.emi_schedule_id)
                        : undefined;
                      const installmentNum =
                        linkedSchedule?.installment_number || p.emi_schedule_id || "—";
                      const dateLabel = formatDate(
                        linkedSchedule?.due_date || p.payment_date
                      );

                      return (
                        <div
                          key={p.id}
                          className="px-4 sm:px-6 py-3 flex items-center gap-3"
                        >
                          <span className="w-6 h-6 rounded-full bg-[#1C9E30] text-white flex items-center justify-center shrink-0 shadow-2xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>

                          <div className="min-w-0 flex-1">
                            {/* Line 1: EMI title on left | Paid-by pill + Amount inline on right (matching Schedule) */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] sm:text-sm font-bold text-[#02361B] whitespace-nowrap shrink-0">
                                EMI {installmentNum} – {dateLabel}
                              </span>

                              <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 flex-1 min-w-0">
                                {p.user && (
                                  <span className="inline-flex items-center gap-1 sm:gap-1.5 pl-1 pr-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-semibold bg-white text-slate-600 border border-slate-200/80 min-w-0 max-w-full sm:max-w-none shadow-2xs">
                                    <span className="relative w-3.5 h-3.5 rounded-full bg-emerald-200 text-emerald-800 font-black text-[8px] flex items-center justify-center shrink-0 overflow-hidden">
                                      {p.user.profile_photo ? (
                                        <Image
                                          src={p.user.profile_photo}
                                          alt={p.user.name}
                                          fill
                                          unoptimized
                                          sizes="14px"
                                          className="object-cover"
                                        />
                                      ) : (
                                        <span>{p.user.name.charAt(0).toUpperCase()}</span>
                                      )}
                                    </span>
                                    <span className="truncate">
                                      Paid by {p.user.name}
                                      {p.user.id === currentUser?.id ? " (You)" : ""}
                                    </span>
                                  </span>
                                )}

                                <span className="text-[12.5px] sm:text-sm font-black text-[#02361B] tabular-nums shrink-0">
                                  {formatCurrency(p.amount, currency)}
                                </span>
                              </div>
                            </div>

                            {/* Line 2: Full-width payment metadata row */}
                            <p className="w-full text-[10.5px] sm:text-[11.5px] text-slate-400 font-medium mt-1 leading-relaxed">
                              <span className="whitespace-nowrap">
                                Paid Amount : {formatCurrency(p.amount, currency)}
                              </span>
                              {" • "}
                              <span className="whitespace-nowrap">
                                Paid Date : {formatDate(p.payment_date)}
                              </span>
                              {" • "}
                              <span className="whitespace-nowrap">
                                Mode : {p.payment_method || loan.payment_method}
                              </span>
                              {" • "}
                              <span className="whitespace-nowrap">
                                TXN : {p.transaction_reference || "Direct Mark"}
                              </span>
                              {p.notes ? ` • "${p.notes}"` : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LOAN SPECIFICATIONS */}
      {activeTab === "terms" && (
        <div className="animate-fade-in">
          <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#02361B] tracking-tight">
              Complete Loan Specifications
            </h2>
            <button
              type="button"
              onClick={onEditTerms}
              aria-label="Edit loan specifications"
              title="Edit Loan"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/75 text-slate-500 hover:text-[#02361B] flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 px-4 sm:px-6">
            {specificationRows.map((row) => (
              <div
                key={row.label}
                className={cn(
                  "py-3.5 border-b border-slate-100 last:border-b-0 sm:odd:pr-6 sm:even:pl-6 sm:even:border-l sm:even:border-slate-100",
                  row.fullWidth && "sm:col-span-2 sm:!pl-0 sm:!border-l-0"
                )}
              >
                <span className="text-xs text-slate-400 font-medium block">
                  {row.label}
                </span>
                <div className="text-sm sm:text-[15px] font-bold text-[#02361B] mt-0.5 break-words">
                  {row.value}
                </div>
                {row.subValue && (
                  <span className="text-xs text-slate-500 font-medium block mt-0.5">
                    {row.subValue}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
