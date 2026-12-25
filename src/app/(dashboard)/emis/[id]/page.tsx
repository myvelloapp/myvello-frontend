"use client";

import React, { useState, useEffect, useCallback, Suspense, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Plus,
  ArrowLeft,
  Trash2,
  RotateCcw,
  X,
} from "@/components/icons/SolarIcons";
import dynamic from "next/dynamic";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { parseLocalIsoDate } from "@/lib/subscriptionBrands";
import type { PayTarget } from "@/components/common/MarkAsPaidModal";
import {
  EmiDetailTopBar,
  EmiDetailHeroCard,
  LoanKpiCardsRow,
  buildScheduleAmortization,
  type ScheduleWithBreakdown,
} from "@/components/emis/EmiDetailSections";
import { EmiDetailTabsCard } from "@/components/emis/EmiDetailTabsCard";
import { EmiDetailSkeleton } from "@/components/emis/EmiDetailSkeleton";
import { emiService } from "@/services/emiService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { DEFAULT_REMINDER_TIME } from "@/lib/reminderTimes";
import { Emi, EmiSchedule, EmiPayment, FamilyMemberWithUser } from "@/types";

const MarkAsPaidModal = dynamic(
  () => import("@/components/common/MarkAsPaidModal").then((mod) => mod.MarkAsPaidModal),
  { ssr: false }
);

const ForeclosureModal = dynamic(
  () => import("@/components/common/ForeclosureModal").then((mod) => mod.ForeclosureModal),
  { ssr: false }
);

type DetailedEmi = Emi & {
  schedules: EmiSchedule[];
  payments: EmiPayment[];
  family?: {
    id: number;
    name: string;
    members?: FamilyMemberWithUser[];
  } | null;
};

// Deep equality diffing to prevent unnecessary DOM re-renders on silent updates
function areLoanDetailsEqual(a: DetailedEmi | null, b: DetailedEmi | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;

  if (
    a.id !== b.id ||
    a.loan_name !== b.loan_name ||
    a.lender_name !== b.lender_name ||
    a.loan_category !== b.loan_category ||
    a.loan_reference !== b.loan_reference ||
    a.status !== b.status ||
    a.original_loan_amount !== b.original_loan_amount ||
    a.outstanding_principal !== b.outstanding_principal ||
    a.emi_amount !== b.emi_amount ||
    a.interest_rate !== b.interest_rate ||
    a.processing_fee !== b.processing_fee ||
    a.processing_fee_type !== b.processing_fee_type ||
    a.first_emi_amount !== b.first_emi_amount ||
    a.first_emi_type !== b.first_emi_type ||
    a.loan_start_date !== b.loan_start_date ||
    a.first_emi_date !== b.first_emi_date ||
    a.total_emis !== b.total_emis ||
    a.loan_tenure_months !== b.loan_tenure_months ||
    a.due_day !== b.due_day ||
    a.ownership_type !== b.ownership_type ||
    a.family_id !== b.family_id ||
    a.debit_bank_name !== b.debit_bank_name ||
    a.debit_account_number !== b.debit_account_number ||
    a.payment_method !== b.payment_method ||
    a.reminder_enabled !== b.reminder_enabled ||
    a.reminder_time !== b.reminder_time ||
    a.effective_reminder_time !== b.effective_reminder_time ||
    JSON.stringify(a.reminder_days_before || []) !== JSON.stringify(b.reminder_days_before || [])
  ) {
    return false;
  }

  const aSchedules = a.schedules || [];
  const bSchedules = b.schedules || [];
  if (aSchedules.length !== bSchedules.length) return false;
  for (let i = 0; i < aSchedules.length; i++) {
    const sA = aSchedules[i];
    const sB = bSchedules[i];
    if (
      sA.id !== sB.id ||
      sA.status !== sB.status ||
      sA.due_amount !== sB.due_amount ||
      sA.paid_amount !== sB.paid_amount ||
      sA.paid_date !== sB.paid_date
    ) {
      return false;
    }
  }

  const aPayments = a.payments || [];
  const bPayments = b.payments || [];
  if (aPayments.length !== bPayments.length) return false;
  for (let i = 0; i < aPayments.length; i++) {
    if (
      aPayments[i].id !== bPayments[i].id ||
      aPayments[i].amount !== bPayments[i].amount ||
      aPayments[i].payment_date !== bPayments[i].payment_date
    ) {
      return false;
    }
  }

  return true;
}

function EmiDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { goBack } = useAppNavigation();
  const params = useParams();
  const rawId = params?.id;
  const loanId = Number(rawId);

  const [loan, setLoan] = useState<DetailedEmi | null>(null);
  const currency = loan?.currency || user?.preferred_currency || "INR";
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [payTarget, setPayTarget] = useState<PayTarget | null>(null);
  const [unpayTarget, setUnpayTarget] = useState<ScheduleWithBreakdown | null>(null);

  // Modals & Action Statuses
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isForecloseModalOpen, setIsForecloseModalOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRevertingPayment, setIsRevertingPayment] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(() => searchParams.get("saved") === "1");
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    const rawReturnTo = searchParams.get("returnTo");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: "/emis", returnTo: rawReturnTo });
      return;
    }
    setIsPopupExiting(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:popup_closing"));
    }
    setTimeout(() => {
      goBack({ fallback: "/emis", returnTo: rawReturnTo });
    }, 200);
  }, [isPopupExiting, goBack, searchParams]);

  const handleOpenEdit = useCallback(() => {
    if (!loan || isPopupExiting) return;
    router.push(`/emis/${loan.id}/edit`);
  }, [loan, isPopupExiting, router]);

  // Clean ?saved=1 query param and auto-dismiss feedback badge
  useEffect(() => {
    if (!saveSuccess) return;
    if (
      typeof window !== "undefined" &&
      searchParams.get("saved") === "1" &&
      loanId &&
      !Number.isNaN(loanId)
    ) {
      window.history.replaceState(null, "", `/emis/${loanId}`);
    }
    const timer = setTimeout(() => setSaveSuccess(false), 3500);
    return () => clearTimeout(timer);
  }, [saveSuccess, searchParams, loanId]);

  // Background refresh helper for modals & live window events
  const loadLoanDetails = useCallback(async (isSilent = false) => {
    if (!loanId || isNaN(loanId)) {
      if (!isSilent) {
        setError("Invalid loan identifier.");
        setIsLoading(false);
      }
      return;
    }

    if (!isSilent) {
      setIsLoading(true);
    }
    try {
      const data = (await emiService.getEmi(loanId)) as DetailedEmi;
      setError(null);
      setLoan((prev) => (areLoanDetailsEqual(prev, data) ? prev : data));
      router.prefetch(`/emis/${loanId}/edit`);
    } catch (err: unknown) {
      if (!isSilent) {
        const apiErr = err as { response?: { data?: { message?: string } } };
        const msg =
          apiErr?.response?.data?.message ||
          "Loan record not found or you do not have permission to view it.";
        setError(msg);
      }
    } finally {
      if (!isSilent) {
        setIsLoading(false);
      }
    }
  }, [loanId, router]);

  useEffect(() => {
    let cancelled = false;
    if (!loanId || isNaN(loanId)) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setError("Invalid loan identifier.");
          setIsLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    emiService
      .getEmi(loanId)
      .then((res) => {
        if (cancelled) return;
        const data = res as DetailedEmi;
        setError(null);
        setLoan((prev) => (areLoanDetailsEqual(prev, data) ? prev : data));
        router.prefetch(`/emis/${loanId}/edit`);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const apiErr = err as { response?: { data?: { message?: string } } };
        setError(
          apiErr?.response?.data?.message ||
            "Loan record not found or you do not have permission to view it."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loanId, router]);

  // Live real-time background sync when viewing this EMI
  useEffect(() => {
    const handleRefresh = () => loadLoanDetails(true);
    window.addEventListener("myvello:refresh_emis", handleRefresh);
    window.addEventListener("myvello:refresh_profile", handleRefresh);
    window.addEventListener("myvello:live_data_update", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      window.removeEventListener("myvello:refresh_emis", handleRefresh);
      window.removeEventListener("myvello:refresh_profile", handleRefresh);
      window.removeEventListener("myvello:live_data_update", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, [loadLoanDetails]);

  // Archive / Reactivate
  const handleToggleArchive = async () => {
    if (!loan) return;
    setIsArchiving(true);
    setActionError(null);
    try {
      const res = await emiService.archiveEmi(loan.id);
      setLoan((prev) => (prev ? { ...prev, status: res.status as DetailedEmi["status"] } : null));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setActionError(apiErr?.response?.data?.message || "Failed to update archive status.");
    } finally {
      setIsArchiving(false);
    }
  };

  // Delete
  const handleDeleteLoan = async () => {
    if (!loan) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await emiService.deleteEmi(loan.id);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
      }
      router.replace("/emis");
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setActionError(apiErr?.response?.data?.message || "Failed to delete loan.");
      setIsDeleting(false);
    }
  };

  // Revert accidentally marked paid installment back to unpaid
  const handleConfirmMarkUnpaid = async () => {
    if (!loan || !unpayTarget) return;
    setIsRevertingPayment(true);
    setActionError(null);
    try {
      await emiService.markScheduleAsUnpaid(loan.id, unpayTarget.id);
      setUnpayTarget(null);
      await loadLoanDetails(true);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setActionError(apiErr?.response?.data?.message || "Failed to mark installment as unpaid.");
      setUnpayTarget(null);
    } finally {
      setIsRevertingPayment(false);
    }
  };

  // CSV Statement Export
  const handleExportCsv = () => {
    if (!loan || !loan.schedules?.length) return;
    const headers = "Installment #,Due Date,Due Amount,Paid Amount,Paid Date,Status\n";
    const rows = loan.schedules
      .map(
        (s) =>
          `#${s.installment_number},"${s.due_date}",${s.due_amount},${s.paid_amount || 0},"${s.paid_date || ""}",${s.status}`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${loan.loan_name.replace(/\s+/g, "_")}_schedule.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const schedules = useMemo(() => loan?.schedules || [], [loan?.schedules]);
  const payments = useMemo(() => loan?.payments || [], [loan?.payments]);
  const paidCount = useMemo(() => schedules.filter((s) => s.status === "paid").length, [schedules]);
  const totalCount = loan?.loan_tenure_months || loan?.total_emis || schedules.length || 1;
  const remainingCount = Math.max(0, totalCount - paidCount);
  const progressPercent = Math.min(100, Math.round((paidCount / totalCount) * 100));
  const nextPendingSchedule = schedules.find((s) => s.status !== "paid");

  const isClosed = loan?.status === "closed";
  const isCompleted = loan?.status === "completed";

  const schedulesWithBreakdown = useMemo(() => {
    if (!loan) return [];
    return buildScheduleAmortization(loan, schedules);
  }, [loan, schedules]);

  const effectivePrincipal = useMemo(() => {
    const basePrincipal = Number(loan?.original_loan_amount) || 0;
    const fee = Number(loan?.processing_fee) || 0;
    return fee > 0 && loan?.processing_fee_type === "financed"
      ? basePrincipal + fee
      : basePrincipal;
  }, [loan?.original_loan_amount, loan?.processing_fee, loan?.processing_fee_type]);

  const estimatedRemainingPrincipal = useMemo(() => {
    if (loan?.outstanding_principal !== undefined && loan?.outstanding_principal !== null) {
      return Number(loan.outstanding_principal);
    }
    if (paidCount <= 0 || totalCount <= 0 || effectivePrincipal <= 0) return effectivePrincipal;
    const ratio = Math.max(0, (totalCount - paidCount) / totalCount);
    return Math.round(effectivePrincipal * ratio);
  }, [loan?.outstanding_principal, paidCount, totalCount, effectivePrincipal]);

  const loanTotalPayable = useMemo(() => {
    if (schedules.length > 0) {
      return schedules.reduce((sum, s) => sum + (Number(s.due_amount) || 0), 0);
    }
    const emiVal = Number(loan?.emi_amount) || 0;
    const firstVal = Number(loan?.first_emi_amount) || 0;
    if (firstVal > 0 && totalCount > 1) {
      return firstVal + emiVal * (totalCount - 1);
    }
    return emiVal * totalCount;
  }, [schedules, loan?.emi_amount, loan?.first_emi_amount, totalCount]);

  const loanTotalInterest = useMemo(() => {
    return Math.max(0, Math.round(loanTotalPayable - effectivePrincipal));
  }, [loanTotalPayable, effectivePrincipal]);

  const loanStartDate = loan?.loan_start_date;
  const maturityDateStr = useMemo(() => {
    if (!totalCount || totalCount <= 0) return "—";
    try {
      const d = parseLocalIsoDate(loanStartDate) || new Date();
      d.setMonth(d.getMonth() + totalCount);
      return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    } catch {
      return "—";
    }
  }, [loanStartDate, totalCount]);

  // Escape key closes open modal first or returns to /emis
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (unpayTarget && !isRevertingPayment) {
        setUnpayTarget(null);
        return;
      }
      if (isDeleteModalOpen && !isDeleting) {
        setIsDeleteModalOpen(false);
        return;
      }
      if (!isDeleteModalOpen && !isForecloseModalOpen && !payTarget) {
        handleClosePopup();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDeleteModalOpen, isDeleting, isForecloseModalOpen, payTarget, unpayTarget, isRevertingPayment, handleClosePopup]);

  if (isLoading && !loan) {
    return <EmiDetailSkeleton />;
  }

  if (error || !loan) {
    return (
      <div className="relative w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-[#02361B] tracking-tight">
          EMI Record Not Found
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
          {error || `The requested EMI record #${loanId} does not exist in your vault or you do not have permission to view it.`}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/emis" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to EMI Management</span>
            </button>
          </Link>
          <Link href="/emis/new" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl btn-gradient-glow text-white text-xs font-bold shadow-md shadow-emerald-500/25 cursor-pointer active:scale-95 touch-manipulation transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add New EMI</span>
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const vaultLabel =
    loan.ownership_type === "family_shared"
      ? loan.family?.name || "Group Vault"
      : "Personal Vault";

  return (
    <>
      {/* Desktop Window-Level Top-Right Close Button (Matches Add New EMI) */}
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
          aria-label="Close popup and return to EMIs"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-slate-300"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        className={cn(
          "relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 overflow-x-clip select-none",
          isPopupExiting ? "animate-popup-exit pointer-events-none" : "animate-popup-enter"
        )}
      >
      {/* Top Bar: Back + Vault Label | Edit + More Actions */}
      <EmiDetailTopBar
        vaultLabel={vaultLabel}
        isFamilyShared={loan.ownership_type === "family_shared"}
        isExiting={isPopupExiting}
        isClosed={Boolean(isClosed)}
        isCompleted={Boolean(isCompleted)}
        canForeclose={Number(loan.outstanding_principal) > 0}
        isArchiving={isArchiving}
        onBack={handleClosePopup}
        onEdit={handleOpenEdit}
        onForeclose={() => setIsForecloseModalOpen(true)}
        onExportCsv={handleExportCsv}
        onToggleArchive={handleToggleArchive}
        onDelete={() => setIsDeleteModalOpen(true)}
      />

      {actionError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Hero Loan Card: Category Artwork + Active Pill + Details + Progress */}
      <EmiDetailHeroCard
        loan={loan}
        paidCount={paidCount}
        totalCount={totalCount}
        progressPercent={progressPercent}
        nextDueDate={nextPendingSchedule?.due_date ?? null}
        defaultReminderTime={
          user?.notification_preferences?.default_reminder_time || DEFAULT_REMINDER_TIME
        }
        saveSuccess={saveSuccess}
      />

      {/* Swipeable KPI Dashboard Row (5 Cards) */}
      <LoanKpiCardsRow
        emiAmount={Number(loan.emi_amount) || 0}
        dueDay={loan.due_day}
        outstandingPrincipal={estimatedRemainingPrincipal}
        sanctionedAmount={Number(loan.original_loan_amount) || 0}
        remainingCount={remainingCount}
        paidCount={paidCount}
        interestRate={loan.interest_rate}
        totalCount={totalCount}
        maturityDateStr={maturityDateStr}
        totalInterest={loanTotalInterest}
        totalPayable={loanTotalPayable}
        currency={currency}
      />

      {/* Unified 3-Tab Card: Payment Schedule, Payment History, Loan Specifications */}
      <EmiDetailTabsCard
        loan={loan}
        schedulesWithBreakdown={schedulesWithBreakdown}
        rawSchedules={schedules}
        payments={payments}
        currency={currency}
        maturityDateStr={maturityDateStr}
        currentUser={user}
        isClosed={Boolean(isClosed)}
        onMarkAsPaid={(item) =>
          setPayTarget({
            id: loan.id,
            loanName: loan.loan_name,
            bankName: loan.lender_name,
            loanCategory: loan.loan_category,
            currency,
            emiAmount: Number(item.due_amount),
            nextDueDate: item.due_date,
            scheduleId: item.id,
            paymentMethod: loan.payment_method,
            familyMembers: loan.family?.members,
          })
        }
        onMarkAsUnpaid={(item) => setUnpayTarget(item)}
        onEditTerms={handleOpenEdit}
      />

      {/* MARK AS UNPAID CONFIRMATION MODAL (Matches Mark EMI as Paid shell with existing amber colors) */}
      {typeof document !== "undefined" &&
        unpayTarget &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mark-unpaid-title"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
            onClick={() => !isRevertingPayment && setUnpayTarget(null)}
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
                      id="mark-unpaid-title"
                      className="text-[22px] sm:text-[24px] font-black tracking-tight text-[#02361B] leading-tight"
                    >
                      Mark EMI #{unpayTarget.installment_number} Unpaid?
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      Revert payment for{" "}
                      <span className="font-bold text-amber-700">{loan.loan_name}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isRevertingPayment}
                    onClick={() => setUnpayTarget(null)}
                    aria-label="Close modal"
                    className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#02361B] hover:text-amber-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(124,45,18,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50"
                  >
                    <X className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Grouped Summary & Confirmation Card */}
              <div className="px-4 sm:px-6 pb-5">
                <div className="bg-white rounded-[20px] border border-orange-100/90 shadow-[0_4px_20px_-6px_rgba(124,45,18,0.06)] divide-y divide-orange-100/60">
                  <div className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-[12px] bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
                        <RotateCcw className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-black text-[#02361B] text-xs sm:text-[13.5px] truncate">
                          EMI {unpayTarget.installment_number} – {formatDate(unpayTarget.due_date)}
                        </div>
                        <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                          Paid on {formatDate(unpayTarget.paid_date || unpayTarget.due_date)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm sm:text-base font-black text-[#02361B] tracking-tight tabular-nums block">
                        {formatCurrency(
                          Number(unpayTarget.paid_amount) > 0
                            ? unpayTarget.paid_amount
                            : unpayTarget.due_amount,
                          currency
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-amber-600 block">
                        Revert to Unpaid
                      </span>
                    </div>
                  </div>

                  <div className="px-4 py-3.5">
                    <p className="text-xs text-slate-500 leading-relaxed">
                      This will revert the recorded payment of{" "}
                      <strong className="text-[#02361B] font-bold">
                        {formatCurrency(
                          Number(unpayTarget.paid_amount) > 0
                            ? unpayTarget.paid_amount
                            : unpayTarget.due_amount,
                          currency
                        )}
                      </strong>{" "}
                      back to unpaid and restore it to your outstanding principal.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t border-orange-100/90 shrink-0">
                <button
                  type="button"
                  disabled={isRevertingPayment}
                  onClick={handleConfirmMarkUnpaid}
                  className="w-full h-12 min-h-[48px] rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-extrabold shadow-md shadow-amber-600/20 active:scale-[0.99] touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <RotateCcw className="w-4 h-4 stroke-[2.4]" />
                  <span>{isRevertingPayment ? "Updating..." : "Yes, Mark Unpaid"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* DELETE CONFIRMATION MODAL (Portaled to document.body outside animated transform container) */}
      {typeof document !== "undefined" &&
        isDeleteModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-loan-title"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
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
                <h3 id="delete-loan-title" className="text-base sm:text-lg font-black text-[#02361B]">
                  Delete Loan?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Are you sure you want to permanently delete <strong className="text-slate-900 font-bold">{loan.loan_name}</strong>? This will remove all {schedules.length} schedules, payment records, and calendar alerts. This action cannot be undone.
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
                  onClick={handleDeleteLoan}
                  className="min-h-[44px] flex-1 sm:flex-initial px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {isDeleting ? "Deleting..." : "Yes, Delete Loan"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MARK AS PAID MODAL — dynamic chunk loaded on demand */}
      {Boolean(payTarget) && (
        <MarkAsPaidModal
          isOpen
          onClose={() => setPayTarget(null)}
          emi={payTarget}
          familyMembers={loan?.family?.members}
          onSuccess={() => {
            setPayTarget(null);
            loadLoanDetails();
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
              window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
            }
          }}
        />
      )}

      {/* FORECLOSURE MODAL — dynamic chunk loaded on demand */}
      {isForecloseModalOpen && (
        <ForeclosureModal
          isOpen
          onClose={() => setIsForecloseModalOpen(false)}
          emi={loan}
          remainingInstalmentsCount={remainingCount}
          familyMembers={loan?.family?.members}
          onSuccess={() => {
            setIsForecloseModalOpen(false);
            loadLoanDetails();
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
              window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
            }
          }}
        />
      )}
      </div>
    </>
  );
}

export default function EmiDetailPage() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <Suspense fallback={<EmiDetailSkeleton />}>
        <EmiDetailContent />
      </Suspense>
    </DashboardLayout>
  );
}
