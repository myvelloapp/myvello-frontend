"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  TrendingUp,
  AlertCircle,
  Copy,
} from "lucide-react";
import {
  Check,
  ChevronRight,
  Receipt,
  Pencil,
  ExternalLink,
} from "@/components/icons/SolarIcons";
import type {
  Subscription,
  SubscriptionPayment,
  SubscriptionPriceHistory,
} from "@/types/subscription";
import type { User } from "@/types";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { formatCurrency } from "@/lib/formatters";
import {
  computeMonthlyEquivalent,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
} from "@/lib/subscriptionBrands";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderDaysSummary,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

export type SubscriptionDetailTab = "history" | "pricing" | "specs";

interface SubscriptionDetailTabsCardProps {
  subscription: Subscription;
  payments: SubscriptionPayment[];
  priceHistories: SubscriptionPriceHistory[];
  vaultCurrency: string;
  currentUser: User | null;
  canManagePayments: boolean;
  onDeletePayment: (payment: SubscriptionPayment) => void;
  onEditSpecs: () => void;
}

interface SpecRowItem {
  key: string;
  label: string;
  value: React.ReactNode;
  copyValue?: string;
  subValue?: string;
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
 * Unified 3-tab card for Subscription Detail Page matching EmiDetailTabsCard:
 * Payment History (year-grouped), Price History, and Complete Subscription Specifications.
 */
export function SubscriptionDetailTabsCard({
  subscription,
  payments,
  priceHistories,
  vaultCurrency,
  currentUser,
  canManagePayments,
  onDeletePayment,
  onEditSpecs,
}: SubscriptionDetailTabsCardProps) {
  const [activeTab, setActiveTab] = useState<SubscriptionDetailTab>("history");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopySpec = async (key: string, text?: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures in restricted webviews
    }
  };

  const subCurrency = (subscription.currency || vaultCurrency || "INR").toUpperCase();
  const isForeign =
    subCurrency !== vaultCurrency.toUpperCase() &&
    subscription.converted_amount != null;

  const brandTheme = getSubscriptionVisualTheme({
    name: subscription.name,
    merchant: subscription.merchant,
    websiteUrl: subscription.website_url,
    categoryName: subscription.category?.name,
  });

  const visiblePriceHistories = useMemo(
    () =>
      priceHistories.filter((ph) => {
        const oldAmt = Number(ph.old_amount);
        const newAmt = Number(ph.new_amount);
        return Number.isFinite(oldAmt) && oldAmt > 0 && Number.isFinite(newAmt) && newAmt !== oldAmt;
      }),
    [priceHistories]
  );

  const paymentYears = useMemo(
    () =>
      groupByYear(payments, (p) => {
        const match = (p.payment_date || p.created_at || "").match(/^(\d{4})/);
        return match ? match[1] : String(new Date().getFullYear());
      }),
    [payments]
  );

  const specificationRows = useMemo<SpecRowItem[]>(() => {
    const monthlyNorm =
      subscription.monthly_equivalent ??
      computeMonthlyEquivalent(
        subscription.amount,
        subscription.billing_cycle,
        subscription.billing_interval
      );
    const annualNorm = subscription.annual_equivalent ?? monthlyNorm * 12;

    const billingValue = `${formatCurrency(subscription.amount, subCurrency)} ${getBillingCycleLabel(
      subscription.billing_cycle,
      true
    )}`;
    const normalizedMonthly = `${formatCurrency(Math.round(monthlyNorm), subCurrency)} / month`;
    const startFormatted = formatSubscriptionDate(subscription.start_date);
    const nextFormatted = formatSubscriptionDate(subscription.next_payment_date);
    const paymentMethodText = subscription.payment_method || "Not Specified";
    const vaultPrivacyText =
      subscription.ownership_type === "family_shared"
        ? `Shared Group (${subscription.family?.name || "Group Vault"})`
        : "Personal Vault (Private)";
    const categoryText = subscription.category?.name || brandTheme.shortLabel;

    const rows: SpecRowItem[] = [
      {
        key: "name",
        label: "Subscription Name",
        value: subscription.name,
        copyValue: subscription.name,
      },
      {
        key: "merchant",
        label: "Service / Platform",
        value: (
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <SubscriptionLogo
              name={subscription.name}
              merchant={subscription.merchant}
              logoUrl={subscription.logo_url}
              websiteUrl={subscription.website_url}
              categoryName={subscription.category?.name}
              size="xs"
            />
            <span className="truncate">{subscription.merchant}</span>
          </span>
        ),
        copyValue: subscription.merchant,
      },
      {
        key: "category",
        label: "Category",
        value: categoryText,
        copyValue: categoryText,
      },
      {
        key: "billing",
        label: "Billing Plan & Cycle",
        value: billingValue,
        copyValue: billingValue,
        subValue: `${getBillingCycleLabel(subscription.billing_cycle)} • ${
          subscription.auto_renewal ? "Auto-Renewal Enabled" : "Manual Renewal"
        }`,
      },
      {
        key: "normalized",
        label: "Normalized Cost",
        value: normalizedMonthly,
        copyValue: normalizedMonthly,
        subValue:
          isForeign && subscription.converted_monthly_equivalent != null
            ? `≈ ${formatCurrency(
                Math.round(subscription.converted_monthly_equivalent),
                subscription.converted_currency || vaultCurrency
              )} / mo • ${formatCurrency(
                Math.round(annualNorm),
                subCurrency
              )} / year`
            : `${formatCurrency(Math.round(annualNorm), subCurrency)} / year projected`,
      },
      {
        key: "start_date",
        label: "Start Date",
        value: startFormatted,
        copyValue: startFormatted,
      },
      {
        key: "next_renewal",
        label: "Next Renewal Date",
        value: nextFormatted,
        copyValue: nextFormatted,
      },
      {
        key: "payment_method",
        label: "Payment Method",
        value: paymentMethodText,
        copyValue: subscription.payment_method || undefined,
      },
      {
        key: "vault",
        label: "Vault & Privacy",
        value: vaultPrivacyText,
        copyValue: vaultPrivacyText,
      },
    ];

    if (subscription.source) {
      const sourceText = subscription.source
        .replace(/_/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      rows.push({
        key: "source",
        label: "Added Via",
        value: sourceText,
        copyValue: sourceText,
      });
    }

    return rows;
  }, [
    subscription,
    subCurrency,
    isForeign,
    vaultCurrency,
    brandTheme.shortLabel,
  ]);

  const userDefaultReminderTime =
    normalizeReminderTime(currentUser?.notification_preferences?.default_reminder_time) ||
    DEFAULT_REMINDER_TIME;
  const customReminderTime = normalizeReminderTime(subscription.reminder_time);
  const effectiveReminderTime =
    customReminderTime ||
    normalizeReminderTime(subscription.effective_reminder_time) ||
    userDefaultReminderTime;
  const isRemindersOn = subscription.reminder_enabled !== false;
  const reminderDaysSummary = formatReminderDaysSummary(subscription.reminder_days_before);
  const portalHref = subscription.website_url
    ? subscription.website_url.startsWith("http")
      ? subscription.website_url
      : `https://${subscription.website_url}`
    : null;

  return (
    <div
      style={{ animationDelay: "120ms" }}
      className="bg-white rounded-[24px] sm:rounded-[22px] border border-violet-200/80 sm:border-violet-100/90 shadow-[0_8px_26px_-8px_rgba(46,16,101,0.1)] overflow-hidden animate-emi-calendar-in"
    >
      {/* Top Pill Tab Bar matching unified MyVello detail standard */}
      <ScrollFadeRow
        fadeSize={36}
        edgeShadowColor="#ffffff"
        className="border-b border-violet-100/90"
        scrollClassName="px-3.5 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
      >
        <div
          role="tablist"
          aria-label="Subscription detail sections"
          className="flex items-center gap-1.5 w-max min-w-full sm:w-auto"
        >
          {(
            [
              {
                key: "history",
                mobileLabel: "History",
                desktopLabel: "Payment History",
                count: payments.length,
              },
              {
                key: "specs",
                mobileLabel: "Details",
                desktopLabel: "Subscription Specifications",
              },
              {
                key: "pricing",
                mobileLabel: "Pricing",
                desktopLabel: "Price History",
                count: visiblePriceHistories.length,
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
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "shrink-0 h-8 sm:h-auto px-3 py-1.5 rounded-full text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  isActive
                    ? "bg-[#EFEAFE] text-[#1E1042] border-[#C4B5FD] font-bold shadow-2xs"
                    : "bg-transparent border-transparent text-[#6B5B8E] hover:text-[#1E1042] hover:bg-violet-50/50 font-semibold"
                )}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.desktopLabel}</span>
                {"count" in tab && (
                  <span
                    className={cn(
                      "min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-extrabold leading-none inline-flex items-center justify-center tabular-nums",
                      isActive
                        ? "bg-[#6D28D9] text-white"
                        : "bg-violet-100/80 text-[#6B5B8E]"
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

      {/* TAB 1: PAYMENT HISTORY */}
      {activeTab === "history" && (
        <div className="animate-fade-in pb-4">
          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#1E1042] tracking-tight">
              Renewal &amp; Payment Log
            </h2>
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
              {payments.length} {payments.length === 1 ? "payment" : "payments"} recorded
            </span>
          </div>

          {payments.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-100 flex items-center justify-center text-[#6D28D9] mx-auto">
                <Receipt className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#1E1042]">No Payments Logged Yet</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Log renewals using &ldquo;Mark Paid&rdquo; to track past charges and automatically advance your next due date.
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
                      const isPaid = p.payment_status === "paid";
                      const pCurr = p.currency || subCurrency;

                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            if (canManagePayments) onDeletePayment(p);
                          }}
                          title={
                            canManagePayments
                              ? isPaid
                                ? "Click to revert or remove payment"
                                : "Click to remove payment log"
                              : undefined
                          }
                          className={cn(
                            "px-4 sm:px-6 py-3 flex items-center gap-3 transition-colors group select-none",
                            canManagePayments &&
                              "cursor-pointer hover:bg-[#FAF8FE] active:bg-[#F3EEFE]/70 touch-manipulation"
                          )}
                        >
                          {canManagePayments ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeletePayment(p);
                              }}
                              title={
                                isPaid
                                  ? "Click to revert or remove payment"
                                  : "Click to remove payment log"
                              }
                              aria-label={
                                isPaid
                                  ? `Revert renewal payment on ${formatSubscriptionDate(
                                      p.payment_date
                                    )}`
                                  : `Remove payment log on ${formatSubscriptionDate(
                                      p.payment_date
                                    )}`
                              }
                              className="p-1.5 -m-1.5 rounded-full flex items-center justify-center shrink-0 transition-all touch-manipulation focus:outline-none cursor-pointer group/tick active:scale-90"
                            >
                              <span
                                className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-2xs transition-all group-hover/tick:scale-105 group-hover/tick:ring-4",
                                  isPaid
                                    ? "bg-[#6D28D9] text-white group-hover/tick:ring-violet-500/20"
                                    : "bg-amber-100 text-amber-700 group-hover/tick:ring-amber-500/20"
                                )}
                              >
                                {isPaid ? (
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                ) : (
                                  <AlertCircle className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </button>
                          ) : (
                            <span
                              className={cn(
                                "w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-2xs",
                                isPaid
                                  ? "bg-[#6D28D9] text-white"
                                  : "bg-amber-100 text-amber-700"
                              )}
                            >
                              {isPaid ? (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5" />
                              )}
                            </span>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] sm:text-sm font-bold text-[#1E1042] truncate">
                                Renewal &ndash; {formatSubscriptionDate(p.payment_date)}
                              </span>

                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border",
                                    isPaid
                                      ? "bg-violet-50 text-[#5B21B6] border-violet-200/70"
                                      : "bg-amber-50 text-amber-700 border-amber-200/70"
                                  )}
                                >
                                  {p.payment_status}
                                </span>
                                <span
                                  suppressHydrationWarning
                                  className="text-[12.5px] sm:text-sm font-black text-[#1E1042] tabular-nums"
                                >
                                  {formatCurrency(p.amount, pCurr)}
                                </span>
                                {canManagePayments && (
                                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#6D28D9] transition-colors shrink-0" />
                                )}
                              </div>
                            </div>

                            <p className="w-full text-[10.5px] sm:text-[11.5px] text-slate-400 font-medium mt-0.5 leading-relaxed truncate">
                              <span>Mode : {p.payment_method || subscription.payment_method || "Manual"}</span>
                              {" • "}
                              <span>TXN : {p.reference_number || "Direct Log"}</span>
                              {" • "}
                              <span className="capitalize">
                                Source : {(p.source || "manual").replace(/_/g, " ")}
                              </span>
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

      {/* TAB 2: PRICE HISTORY */}
      {activeTab === "pricing" && (
        <div className="animate-fade-in pb-3">
          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#1E1042] tracking-tight">
              Plan &amp; Price Changes
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">
              {visiblePriceHistories.length} change{visiblePriceHistories.length === 1 ? "" : "s"}
            </span>
          </div>

          {visiblePriceHistories.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-100 flex items-center justify-center text-[#6D28D9] mx-auto">
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#1E1042]">Stable Plan Pricing</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                No price revisions recorded yet. Any future plan upgrades or price hikes will be logged automatically here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100/80">
              {visiblePriceHistories.map((ph) => {
                const oldAmt = Number(ph.old_amount);
                const newAmt = Number(ph.new_amount);
                const delta = newAmt - oldAmt;
                const isIncrease = delta > 0;
                const phCurr = ph.currency || subCurrency;

                return (
                  <div
                    key={ph.id}
                    className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] sm:text-sm font-bold text-[#1E1042]">
                        {formatCurrency(oldAmt, phCurr)} &rarr;{" "}
                        {formatCurrency(newAmt, phCurr)}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        Effective {formatSubscriptionDate(ph.effective_date)}
                        {ph.change_reason ? ` • ${ph.change_reason}` : ""}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border shrink-0",
                        isIncrease
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      )}
                    >
                      {isIncrease ? "+" : ""}
                      {formatCurrency(delta, phCurr)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUBSCRIPTION SPECIFICATIONS (1:1 Garage & Documents Standard) */}
      {activeTab === "specs" && (
        <div className="p-4 sm:p-6 space-y-5 animate-fade-in">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-extrabold text-[#4C1D95]">
                Subscription Specifications
              </h2>
              <button
                type="button"
                onClick={onEditSpecs}
                aria-label="Edit subscription specifications"
                title="Edit Subscription"
                className="w-7.5 h-7.5 rounded-full bg-[#EFEAFE] hover:bg-[#E4DCFC] text-[#6D28D9] flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {specificationRows.map((row) => (
                <div
                  key={row.key}
                  className="rounded-2xl bg-[#FAF7FF] border border-violet-200/75 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#7C6A9E]">
                      {row.label}
                    </p>
                    <div className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#1E1042] truncate mt-0.5">
                      {row.value}
                    </div>
                    {row.subValue && (
                      <p className="text-[10.5px] font-medium text-[#6B5B8E] truncate mt-0.5">
                        {row.subValue}
                      </p>
                    )}
                  </div>
                  {row.copyValue && (
                    <button
                      type="button"
                      onClick={() => handleCopySpec(row.key, row.copyValue)}
                      title={`Copy ${row.label}`}
                      aria-label={`Copy ${row.label}`}
                      className="w-7.5 h-7.5 rounded-full bg-white hover:bg-[#EFEAFE] border border-violet-200/80 text-[#6D28D9] flex items-center justify-center shrink-0 cursor-pointer transition-colors active:scale-95"
                    >
                      {copiedKey === row.key ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Notes (when present) */}
          {subscription.notes && (
            <div className="pt-3.5 border-t border-violet-100/85 space-y-1.5">
              <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#7C6A9E]">
                Notes
              </h3>
              <p className="rounded-2xl bg-[#FAF7FF] border border-violet-200/75 px-3.5 py-2.5 text-[11.5px] font-semibold text-[#1E1042] leading-relaxed whitespace-pre-wrap">
                {subscription.notes}
              </p>
            </div>
          )}

          {/* Service Portal Card (Above Automated Renewal Alerts — Exact Documents Continuity) */}
          {portalHref && (
            <div className="pt-3.5 border-t border-violet-100/85">
              <div className="rounded-2xl bg-[#FAF7FF] border border-violet-200/75 px-3.5 py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] sm:text-xs font-extrabold text-[#1E1042]">
                    {subscription.merchant || subscription.name} Portal
                  </p>
                  <p className="text-[10.5px] font-medium text-[#7C6A9E] mt-0.5 truncate">
                    {subscription.website_url?.replace(/^https?:\/\//i, "")}
                  </p>
                </div>
                <a
                  href={portalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3.5 rounded-full bg-white hover:bg-[#EFEAFE] border border-violet-200/90 text-[#5B21B6] text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <span>Open Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* Automated Renewal Alerts (Always Last — Exact Garage / Documents Reference Style) */}
          <div className="pt-3.5 border-t border-violet-100/85">
            <div className="space-y-1">
              <p className="text-[10.5px] font-semibold text-[#7C6A9E]">
                Automated Renewal Alerts
              </p>
              {isRemindersOn ? (
                <>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Clock className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                    <span className="text-[13px] font-black text-[#1E1042] tabular-nums">
                      {formatReminderTimeDisplay(effectiveReminderTime)}
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9.5px] font-bold border",
                        customReminderTime
                          ? "bg-[#EFEAFE] text-[#5B21B6] border-[#C4B5FD]"
                          : "bg-[#FAF7FF] text-[#7C6A9E] border-violet-200/80"
                      )}
                    >
                      {customReminderTime ? "Custom" : "Default"}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-medium text-[#7C6A9E]">
                    {customReminderTime ? "Custom time for this subscription" : "From Reminder Settings"} • {reminderDaysSummary}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13px] font-bold text-[#7C6A9E]">
                    Disabled
                  </p>
                  <p className="text-[10.5px] font-medium text-[#7C6A9E]/80">
                    Enable alerts in Edit Subscription to receive reminders
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
