"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  TrendingUp,
  AlertCircle,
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

    const rows: SpecRowItem[] = [
      {
        label: "Subscription Name",
        value: subscription.name,
      },
      {
        label: "Service / Platform",
        value: (
          <span className="inline-flex items-center gap-2">
            <SubscriptionLogo
              name={subscription.name}
              merchant={subscription.merchant}
              logoUrl={subscription.logo_url}
              websiteUrl={subscription.website_url}
              categoryName={subscription.category?.name}
              size="xs"
            />
            <span>{subscription.merchant}</span>
          </span>
        ),
      },
      {
        label: "Category",
        value: subscription.category?.name || brandTheme.shortLabel,
      },
      {
        label: "Billing Plan & Cycle",
        value: `${formatCurrency(subscription.amount, subCurrency)} ${getBillingCycleLabel(
          subscription.billing_cycle,
          true
        )}`,
        subValue: `${getBillingCycleLabel(subscription.billing_cycle)} • ${
          subscription.auto_renewal ? "Auto-Renewal Enabled" : "Manual Renewal"
        }`,
      },
      {
        label: "Normalized Cost",
        value: `${formatCurrency(Math.round(monthlyNorm), subCurrency)} / month`,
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
        label: "Start Date",
        value: formatSubscriptionDate(subscription.start_date),
      },
      {
        label: "Next Renewal Date",
        value: formatSubscriptionDate(subscription.next_payment_date),
      },
      {
        label: "Payment Method",
        value: subscription.payment_method || "Not Specified",
      },
      {
        label: "Vault & Privacy",
        value:
          subscription.ownership_type === "family_shared"
            ? `Shared Group (${subscription.family?.name || "Group Vault"})`
            : "Personal Vault (Private)",
      },
    ];

    const userDefaultReminderTime =
      normalizeReminderTime(currentUser?.notification_preferences?.default_reminder_time) ||
      DEFAULT_REMINDER_TIME;
    const customReminderTime = normalizeReminderTime(subscription.reminder_time);
    const effectiveReminderTime =
      customReminderTime ||
      normalizeReminderTime(subscription.effective_reminder_time) ||
      userDefaultReminderTime;
    const isRemindersOn = subscription.reminder_enabled !== false;
    const daysSummary = formatReminderDaysSummary(subscription.reminder_days_before);

    rows.push({
      label: "Automated Reminder Alerts",
      value: isRemindersOn ? (
        <span className="inline-flex items-center gap-1.5 flex-wrap">
          <Clock className="w-4 h-4 text-[#6D28D9] shrink-0" />
          <span>{formatReminderTimeDisplay(effectiveReminderTime)}</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-bold border",
              customReminderTime
                ? "bg-violet-50 text-[#5B21B6] border-violet-200"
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
        ? `${customReminderTime ? "Custom time for this subscription" : "From Reminder Settings"} • ${daysSummary}`
        : "Enable alerts in Edit Subscription to receive reminders",
    });

    if (subscription.website_url) {
      const cleanHref = subscription.website_url.startsWith("http")
        ? subscription.website_url
        : `https://${subscription.website_url}`;
      rows.push({
        label: "Service Portal",
        value: (
          <a
            href={cleanHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#6D28D9] hover:underline break-all"
          >
            <span>{subscription.website_url.replace(/^https?:\/\//i, "")}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        ),
      });
    }

    if (subscription.source) {
      rows.push({
        label: "Added Via",
        value: (
          <span className="capitalize">
            {subscription.source.replace(/_/g, " ")}
          </span>
        ),
      });
    }

    return rows;
  }, [
    subscription,
    subCurrency,
    isForeign,
    vaultCurrency,
    brandTheme.shortLabel,
    currentUser?.notification_preferences?.default_reminder_time,
  ]);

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

      {/* TAB 3: SUBSCRIPTION SPECIFICATIONS */}
      {activeTab === "specs" && (
        <div className="animate-fade-in">
          <div className="px-4 sm:px-6 py-3.5 border-b border-violet-100/80 flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] sm:text-base font-black text-[#1E1042] tracking-tight">
              Subscription Specifications
            </h2>
            <button
              type="button"
              onClick={onEditSpecs}
              aria-label="Edit subscription specifications"
              title="Edit Subscription"
              className="w-8 h-8 rounded-full bg-violet-50 hover:bg-violet-100 text-[#6D28D9] border border-violet-200/70 flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 space-y-2 sm:p-0 sm:space-y-0 sm:grid sm:grid-cols-2 sm:px-6">
            {specificationRows.map((row) => (
              <div
                key={row.label}
                className={cn(
                  "rounded-[16px] border border-violet-100/90 bg-[#FCF9FF]/70 px-3.5 py-2.5 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:py-3.5 sm:border-b sm:border-slate-100 sm:last:border-b-0 sm:odd:pr-6 sm:even:pl-6 sm:even:border-l sm:even:border-slate-100",
                  row.fullWidth && "sm:col-span-2 sm:!pl-0 sm:!border-l-0"
                )}
              >
                <span className="text-[11px] sm:text-xs text-[#7C6A9E] sm:text-slate-400 font-semibold sm:font-medium block">
                  {row.label}
                </span>
                <div className="text-[13.5px] sm:text-[15px] font-bold text-[#1E1042] mt-0.5 break-words">
                  {row.value}
                </div>
                {row.subValue && (
                  <span className="text-[11px] sm:text-xs text-[#6B5B8E] sm:text-slate-500 font-medium block mt-0.5">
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
