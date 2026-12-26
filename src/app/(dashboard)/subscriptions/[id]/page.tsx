"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import {
  ArrowLeft,
  Check,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SubscriptionDetailSkeleton } from "@/components/subscriptions/SubscriptionDetailSkeleton";
import {
  SubscriptionDetailTopBar,
  SubscriptionDetailHeroCard,
  SubscriptionKpiCardsRow,
} from "@/components/subscriptions/SubscriptionDetailSections";
import { SubscriptionDetailTabsCard } from "@/components/subscriptions/SubscriptionDetailTabsCard";
import { subscriptionService } from "@/services/subscriptionService";
import { dedupeRequest, listenQuickSync, shouldRefetchOnFocus } from "@/lib/quickSync";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { DEFAULT_REMINDER_TIME } from "@/lib/reminderTimes";
import { formatCurrency } from "@/lib/formatters";
import {
  computeSubscriptionDaysUntil,
  formatSubscriptionDate,
} from "@/lib/subscriptionBrands";
import { cn } from "@/lib/utils";
import type { Subscription, SubscriptionPayment } from "@/types/subscription";

const RecordSubscriptionPaymentModal = dynamic(
  () =>
    import("@/components/subscriptions/RecordSubscriptionPaymentModal").then(
      (mod) => mod.RecordSubscriptionPaymentModal
    ),
  { ssr: false }
);

const subscriptionDetailCache = new Map<string, Subscription>();

function areSubscriptionsEqual(a: Subscription, b: Subscription): boolean {
  if (
    a.id !== b.id ||
    a.updated_at !== b.updated_at ||
    a.name !== b.name ||
    a.merchant !== b.merchant ||
    a.amount !== b.amount ||
    a.currency !== b.currency ||
    a.billing_cycle !== b.billing_cycle ||
    a.start_date !== b.start_date ||
    a.next_payment_date !== b.next_payment_date ||
    a.payment_method !== b.payment_method ||
    a.auto_renewal !== b.auto_renewal ||
    a.status !== b.status ||
    a.ownership_type !== b.ownership_type ||
    a.family_id !== b.family_id ||
    a.reminder_enabled !== b.reminder_enabled ||
    a.reminder_time !== b.reminder_time ||
    a.effective_reminder_time !== b.effective_reminder_time ||
    JSON.stringify(a.reminder_days_before || []) !==
      JSON.stringify(b.reminder_days_before || [])
  ) {
    return false;
  }

  const aPay = a.payments || [];
  const bPay = b.payments || [];
  if (aPay.length !== bPay.length) return false;
  for (let i = 0; i < aPay.length; i++) {
    if (
      aPay[i].id !== bPay[i].id ||
      aPay[i].amount !== bPay[i].amount ||
      aPay[i].payment_date !== bPay[i].payment_date ||
      aPay[i].payment_status !== bPay[i].payment_status
    ) {
      return false;
    }
  }

  return (a.price_histories?.length ?? 0) === (b.price_histories?.length ?? 0);
}

function shouldDefaultRevertDueDate(
  target: SubscriptionPayment,
  allPayments: SubscriptionPayment[],
  nextPaymentDate?: string | null
): boolean {
  if (target.payment_status !== "paid" || !nextPaymentDate) return false;
  const paidRows = allPayments.filter((p) => p.payment_status === "paid");
  if (paidRows.length === 0) return false;

  const targetDate = (target.payment_date || "").slice(0, 10);
  const sameDateCount = paidRows.filter(
    (p) => (p.payment_date || "").slice(0, 10) === targetDate
  ).length;
  if (sameDateCount > 1) return false;

  const latestDate = paidRows.reduce((max, p) => {
    const d = (p.payment_date || "").slice(0, 10);
    return d > max ? d : max;
  }, "");

  return targetDate >= latestDate;
}

function SubscriptionDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { goBack } = useAppNavigation();

  const subId = Number(params.id);
  const saveSuccess = searchParams.get("saved") === "1";

  const cacheKey = `${user?.id ?? "anon"}:${subId}`;
  const initialCachedSub =
    !Number.isNaN(subId) && subId > 0
      ? subscriptionDetailCache.get(cacheKey) ?? null
      : null;

  const [subscription, setSubscription] = useState<Subscription | null>(
    initialCachedSub
  );
  const [isLoading, setIsLoading] = useState(!initialCachedSub);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] =
    useState<SubscriptionPayment | null>(null);
  const [revertDueDate, setRevertDueDate] = useState(false);
  const [isDeletingPayment, setIsDeletingPayment] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  const vaultCurrency = user?.preferred_currency || "INR";

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: "/subscriptions" });
      return;
    }
    setIsPopupExiting(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:popup_closing"));
    }
    setTimeout(() => {
      goBack({ fallback: "/subscriptions" });
    }, 200);
  }, [isPopupExiting, goBack]);

  const lastFetchAtRef = useRef<number>(0);

  const loadSubscription = useCallback(async (isSilent = false) => {
    if (Number.isNaN(subId) || subId <= 0) {
      setError("Invalid subscription ID.");
      setIsLoading(false);
      return;
    }

    if (!isSilent && !subscriptionDetailCache.has(cacheKey)) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const fresh = await dedupeRequest(`sub_detail:${cacheKey}`, () =>
        subscriptionService.getSubscription(subId)
      );
      lastFetchAtRef.current = Date.now();
      const existing = subscriptionDetailCache.get(cacheKey);
      subscriptionDetailCache.set(cacheKey, fresh);
      setSubscription((prev) => {
        if (
          prev &&
          existing &&
          prev === existing &&
          areSubscriptionsEqual(prev, fresh)
        ) {
          return prev;
        }
        return fresh;
      });
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } } };
      if (!subscriptionDetailCache.has(cacheKey)) {
        setError(
          errObj.response?.data?.message ||
            "Failed to load subscription details."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [subId, cacheKey]);

  useEffect(() => {
    if (isAuthLoading || !user) return;
    loadSubscription();
  }, [isAuthLoading, user, loadSubscription]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    router.prefetch("/subscriptions");
    if (!Number.isNaN(subId) && subId > 0) {
      router.prefetch(`/subscriptions/new?edit=${subId}`);
    }
  }, [router, subId]);

  useEffect(() => {
    const unsub = listenQuickSync(["subscriptions"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void loadSubscription(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadSubscription(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadSubscription]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (paymentToDelete && !isDeletingPayment) {
        setPaymentToDelete(null);
        return;
      }
      if (isDeleteModalOpen && !isDeleting) {
        setIsDeleteModalOpen(false);
        return;
      }
      if (isPaymentModalOpen) {
        setIsPaymentModalOpen(false);
        return;
      }
      handleClosePopup();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    paymentToDelete,
    isDeletingPayment,
    isDeleteModalOpen,
    isDeleting,
    isPaymentModalOpen,
    handleClosePopup,
  ]);

  const notifySync = () => {
    // Service layer automatically emits targeted coalesced quickSync events & cross-tab broadcasts.
  };

  const handleOpenEdit = () => {
    router.push(`/subscriptions/new?edit=${subId}`);
  };

  const handlePauseOrResume = async () => {
    if (!subscription || isMutating) return;
    setIsMutating(true);
    setActionError(null);
    const prevStatus = subscription.status;
    const isReactivating =
      prevStatus === "paused" || prevStatus === "cancelled" || prevStatus === "archived";
    const optimisticStatus = isReactivating ? "active" : "paused";
    setSubscription((prev) => (prev ? { ...prev, status: optimisticStatus } : prev));
    try {
      const updated = isReactivating
        ? await subscriptionService.resumeSubscription(subscription.id)
        : await subscriptionService.pauseSubscription(subscription.id);
      setSubscription(updated);
      subscriptionDetailCache.set(cacheKey, updated);
    } catch (err: unknown) {
      setSubscription((prev) => (prev ? { ...prev, status: prevStatus } : prev));
      const errObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errObj.response?.data?.message || "Failed to update subscription status."
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleCancelSub = async () => {
    if (!subscription || isMutating) return;
    setIsMutating(true);
    setActionError(null);
    const prevStatus = subscription.status;
    setSubscription((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
    try {
      const updated = await subscriptionService.cancelSubscription(subscription.id);
      setSubscription(updated);
      subscriptionDetailCache.set(cacheKey, updated);
    } catch (err: unknown) {
      setSubscription((prev) => (prev ? { ...prev, status: prevStatus } : prev));
      const errObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errObj.response?.data?.message || "Failed to cancel subscription."
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleArchiveSub = async () => {
    if (!subscription || isMutating) return;
    setIsMutating(true);
    setActionError(null);
    const prevStatus = subscription.status;
    setSubscription((prev) => (prev ? { ...prev, status: "archived" } : prev));
    try {
      const updated = await subscriptionService.archiveSubscription(subscription.id);
      setSubscription(updated);
      subscriptionDetailCache.set(cacheKey, updated);
    } catch (err: unknown) {
      setSubscription((prev) => (prev ? { ...prev, status: prevStatus } : prev));
      const errObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errObj.response?.data?.message || "Failed to archive subscription."
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleExportCsv = () => {
    if (!subscription) return;
    const rows: string[][] = [
      ["Subscription", subscription.name],
      ["Service / Platform", subscription.merchant],
      ["Billing Amount", `${subscription.amount} ${subscription.currency}`],
      ["Billing Cycle", subscription.billing_cycle],
      ["Next Renewal", subscription.next_payment_date || ""],
      [],
      ["Payment Date", "Amount", "Currency", "Method", "Status", "Reference", "Source"],
    ];

    const list = subscription.payments || [];
    for (const p of list) {
      rows.push([
        p.payment_date || "",
        String(p.amount ?? ""),
        p.currency || subscription.currency,
        p.payment_method || subscription.payment_method || "Manual",
        p.payment_status || "paid",
        p.reference_number || "",
        p.source || "manual",
      ]);
    }

    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${subscription.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-payments.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectPaymentForRevert = (payment: SubscriptionPayment) => {
    setPaymentToDelete(payment);
    setRevertDueDate(
      shouldDefaultRevertDueDate(
        payment,
        subscription?.payments || [],
        subscription?.next_payment_date
      )
    );
  };

  const handleConfirmDeletePayment = async () => {
    if (!subscription || !paymentToDelete) return;
    setIsDeletingPayment(true);
    setActionError(null);
    try {
      await subscriptionService.deletePayment(
        subscription.id,
        paymentToDelete.id,
        { revert_due_date: revertDueDate }
      );
      setPaymentToDelete(null);
      await loadSubscription();
      notifySync();
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errObj.response?.data?.message || "Failed to revert payment record."
      );
    } finally {
      setIsDeletingPayment(false);
    }
  };

  const handleDeleteSubscription = async () => {
    if (!subscription) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await subscriptionService.deleteSubscription(subscription.id);
      subscriptionDetailCache.delete(cacheKey);
      notifySync();
      router.replace("/subscriptions");
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errObj.response?.data?.message || "Failed to delete subscription."
      );
      setIsDeleting(false);
    }
  };

  if (isLoading && !subscription) {
    return <SubscriptionDetailSkeleton />;
  }

  if (error || !subscription) {
    return (
      <div className="relative w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-[#1E1042] tracking-tight">
          Subscription Not Found
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
          {error ||
            `The requested subscription #${subId} does not exist in your vault or you do not have permission to view it.`}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/subscriptions" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Subscriptions</span>
            </button>
          </Link>
          <Link href="/subscriptions/new" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl btn-gradient-violet text-white text-xs font-bold shadow-md shadow-violet-500/25 cursor-pointer active:scale-95 touch-manipulation transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add Subscription</span>
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const vaultLabel =
    subscription.ownership_type === "family_shared"
      ? subscription.family?.name || "Group Vault"
      : "Personal Vault";

  const payments = subscription.payments || [];
  const priceHistories = subscription.price_histories || [];
  const heroDaysUntil = computeSubscriptionDaysUntil(
    subscription.next_payment_date,
    subscription.days_until_due
  );
  const isPastDue = heroDaysUntil !== null && heroDaysUntil < 0;

  const isOwner = Boolean(user?.id && subscription.user_id === user.id);
  const isFamilyAdmin = Boolean(
    user?.id &&
      subscription.ownership_type === "family_shared" &&
      subscription.family?.members?.some(
        (m) => m.user_id === user.id && (m.role === "admin" || m.role === "owner")
      )
  );
  const canManagePayments = isOwner || isFamilyAdmin;

  return (
    <>
      {/* Desktop Top-Right Sticky Close Button */}
      <header
        className={cn(
          "hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none",
          isPopupExiting ? "animate-popup-exit" : "animate-popup-enter"
        )}
      >
        <button
          type="button"
          onClick={handleClosePopup}
          disabled={isPopupExiting}
          aria-label="Close popup and return to Subscriptions"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-[#1E1042] shadow-[0_4px_16px_-4px_rgba(46,16,101,0.12)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-violet-200"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        className={cn(
          "relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 overflow-x-clip select-none",
          isPopupExiting
            ? "animate-popup-exit pointer-events-none"
            : "animate-popup-enter"
        )}
      >
        {/* Top Action Bar */}
        <SubscriptionDetailTopBar
          vaultLabel={vaultLabel}
          isFamilyShared={subscription.ownership_type === "family_shared"}
          isExiting={isPopupExiting}
          status={subscription.status}
          isPastDue={isPastDue}
          isMutating={isMutating}
          onBack={handleClosePopup}
          onEdit={handleOpenEdit}
          onRecordPayment={() => setIsPaymentModalOpen(true)}
          onPauseOrResume={handlePauseOrResume}
          onCancelSub={handleCancelSub}
          onArchiveSub={handleArchiveSub}
          onExportCsv={handleExportCsv}
          onDelete={() => setIsDeleteModalOpen(true)}
        />

        {actionError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Hero Overview Card */}
        <SubscriptionDetailHeroCard
          subscription={subscription}
          defaultReminderTime={
            user?.notification_preferences?.default_reminder_time ||
            DEFAULT_REMINDER_TIME
          }
          saveSuccess={saveSuccess}
          onRecordPayment={() => setIsPaymentModalOpen(true)}
        />

        {/* Swipeable 5-Card KPI Strip */}
        <SubscriptionKpiCardsRow
          subscription={subscription}
          vaultCurrency={vaultCurrency}
        />

        {/* Main 3-Tab Detail Card: Payment History, Price History, Specifications */}
        <SubscriptionDetailTabsCard
          subscription={subscription}
          payments={payments}
          priceHistories={priceHistories}
          vaultCurrency={vaultCurrency}
          currentUser={user}
          canManagePayments={canManagePayments}
          onDeletePayment={handleSelectPaymentForRevert}
          onEditSpecs={handleOpenEdit}
        />

        {/* Revert / Remove Renewal Payment Modal (Matches EMI Mark Unpaid UX) */}
        {typeof document !== "undefined" &&
          paymentToDelete &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="revert-sub-payment-title"
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
              onClick={() => !isDeletingPayment && setPaymentToDelete(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-lg bg-[#FFF7ED] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-orange-200/75 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up"
              >
                {/* Header */}
                <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
                  <div className="w-10 h-1 bg-orange-950/15 rounded-full mx-auto mb-3 sm:hidden" />

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3
                        id="revert-sub-payment-title"
                        className="text-[22px] sm:text-[24px] font-black tracking-tight text-[#1E1042] leading-tight"
                      >
                        {paymentToDelete.payment_status === "paid"
                          ? "Revert Renewal Payment?"
                          : "Remove Payment Log?"}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                        Undo payment for{" "}
                        <span className="font-bold text-amber-700">
                          {subscription.name}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isDeletingPayment}
                      onClick={() => setPaymentToDelete(null)}
                      aria-label="Close modal"
                      className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#1E1042] hover:text-amber-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(124,45,18,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50"
                    >
                      <X className="w-4.5 h-4.5 stroke-[2.2]" />
                    </button>
                  </div>
                </div>

                {/* Grouped Summary & Rollback Option Card */}
                <div className="px-4 sm:px-6 pb-5 overflow-y-auto">
                  <div className="bg-white rounded-[20px] border border-orange-100/90 shadow-[0_4px_20px_-6px_rgba(124,45,18,0.06)] divide-y divide-orange-100/60">
                    {/* Summary Row */}
                    <div className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-[12px] bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
                          <RotateCcw className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-[#1E1042] text-xs sm:text-[13.5px] truncate">
                            Renewal &ndash; {formatSubscriptionDate(paymentToDelete.payment_date)}
                          </div>
                          <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate capitalize">
                            Source: {(paymentToDelete.source || "manual").replace(/_/g, " ")} &bull;{" "}
                            {paymentToDelete.payment_method ||
                              subscription.payment_method ||
                              "Manual"}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          suppressHydrationWarning
                          className="text-sm sm:text-base font-black text-[#1E1042] tracking-tight tabular-nums block"
                        >
                          {formatCurrency(
                            paymentToDelete.amount,
                            paymentToDelete.currency || subscription.currency
                          )}
                        </span>
                        <span className="text-[10px] font-bold text-amber-600 block capitalize">
                          {paymentToDelete.payment_status === "paid"
                            ? "Revert Paid Log"
                            : paymentToDelete.payment_status}
                        </span>
                      </div>
                    </div>

                    {/* Smart Cycle Rollback Toggle for Paid Renewals */}
                    {paymentToDelete.payment_status === "paid" &&
                      Boolean(subscription.next_payment_date) && (
                        <label className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-orange-50/40 transition-colors">
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-[#1E1042] block">
                              Step Next Renewal back 1 cycle
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium block mt-0.5 leading-snug">
                              {revertDueDate
                                ? `Move next due date back from ${formatSubscriptionDate(
                                    subscription.next_payment_date
                                  )} to the previous cycle.`
                                : "Recommended for duplicate logs — keeps current Next Renewal date unchanged."}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                              revertDueDate
                                ? "bg-amber-600 border-amber-600 text-white"
                                : "bg-orange-50/60 border-orange-200 text-transparent"
                            )}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={revertDueDate}
                            onChange={(e) => setRevertDueDate(e.target.checked)}
                          />
                        </label>
                      )}

                    {/* Explanation Row */}
                    <div className="px-4 py-3.5">
                      <p className="text-xs text-slate-500 leading-relaxed">
                        This will remove the recorded payment of{" "}
                        <strong className="text-[#1E1042] font-bold">
                          {formatCurrency(
                            paymentToDelete.amount,
                            paymentToDelete.currency || subscription.currency
                          )}
                        </strong>{" "}
                        from your renewal history
                        {revertDueDate
                          ? " and restore your previous renewal due date."
                          : " without altering your upcoming due date."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t border-orange-100/90 shrink-0">
                  <button
                    type="button"
                    disabled={isDeletingPayment}
                    onClick={handleConfirmDeletePayment}
                    className="w-full h-12 min-h-[48px] rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-extrabold shadow-md shadow-amber-600/20 active:scale-[0.99] touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <RotateCcw className="w-4 h-4 stroke-[2.4]" />
                    <span>
                      {isDeletingPayment
                        ? "Updating..."
                        : revertDueDate
                        ? "Yes, Revert Payment"
                        : "Yes, Remove Entry"}
                    </span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Delete Subscription Confirmation Modal */}
        {typeof document !== "undefined" &&
          isDeleteModalOpen &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
              onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-sm sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-slate-200/90 shadow-2xl p-5 sm:p-6 space-y-4 max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] animate-sheet-up"
              >
                <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mt-1 mb-2 sm:hidden shrink-0" />

                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mx-auto shadow-2xs">
                  <Trash2 className="w-6 h-6" />
                </div>

                <div className="text-center space-y-1.5 pb-1">
                  <h3 className="text-base sm:text-lg font-black text-[#1E1042]">
                    Delete Subscription?
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                    Are you sure you want to delete{" "}
                    <strong className="text-slate-900 font-bold">
                      {subscription.name}
                    </strong>
                    ? All payment logs and automated alerts for this subscription will be removed.
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="min-h-[44px] flex-1 sm:flex-initial px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs active:scale-95 touch-manipulation transition-all cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteSubscription}
                    className="min-h-[44px] flex-1 sm:flex-initial px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Record Renewal / Payment Modal */}
        <RecordSubscriptionPaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          subscription={subscription}
          onSuccess={() => {
            setIsPaymentModalOpen(false);
            void loadSubscription(true);
          }}
        />
      </div>
    </>
  );
}

export default function SubscriptionDetailPage() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <Suspense fallback={<SubscriptionDetailSkeleton />}>
        <SubscriptionDetailContent />
      </Suspense>
    </DashboardLayout>
  );
}
