"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  Landmark,
  ShieldCheck,
  Zap,
  Building2,
  CreditCard,
  Coins,
} from "lucide-react";
import {
  Download,
  CheckCircle2,
  Search,
  X,
  Copy,
  Check,
  Printer,
  Receipt,
  SlidersHorizontal,
  Smartphone,
  Menu,
  ChevronRight,
  ArrowUpRight,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BackButton } from "@/components/common/BackButton";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { paymentHistoryService } from "@/services/paymentHistoryService";
import type {
  UnifiedPaymentHistoryResponse,
  UnifiedPaymentItem,
  UnifiedPaymentModule,
} from "@/types";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { getSubscriptionVisualTheme } from "@/lib/subscriptionBrands";
import { BankLogo } from "@/components/ui/BankLogo";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { PaymentHistoryTableSkeleton } from "@/components/account/PaymentHistorySkeleton";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

interface CachedHistoryPage {
  data: UnifiedPaymentItem[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  moduleCounts: Record<string, number>;
  availableModules: Array<{ key: string; label: string }>;
}

const paymentHistoryCache = new Map<string, CachedHistoryPage>();

const DEFAULT_AVAILABLE_MODULES: Array<{ key: string; label: string }> = [
  { key: "emi", label: "EMI" },
  { key: "subscription", label: "Subscriptions" },
];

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
 * 3D category artwork thumbnail matching EMIs, Shared Loans, and Reminders cards.
 */
function LoanCategoryThumb({
  category,
  loanName,
  animatePop = false,
  popDelayMs = 0,
}: {
  category: string;
  loanName?: string;
  animatePop?: boolean;
  popDelayMs?: number;
}) {
  const theme = getCategoryVisualTheme(category, loanName);
  return (
    <div
      style={{
        background: theme.heroGradient,
        animationDelay: animatePop ? `${popDelayMs}ms` : undefined,
      }}
      className={cn(
        "w-[54px] h-[46px] sm:w-[60px] sm:h-[50px] rounded-[14px] p-1 flex items-center justify-center overflow-hidden shrink-0 select-none",
        animatePop && "animate-emi-thumb-pop"
      )}
    >
      <Image
        src={theme.imageUrl}
        alt={category}
        width={60}
        height={50}
        unoptimized
        className={cn(
          "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
          theme.isPhoto && "mix-blend-multiply scale-105"
        )}
      />
    </div>
  );
}

function UnifiedPaymentThumb({
  item,
  animatePop = false,
  popDelayMs = 0,
}: {
  item: UnifiedPaymentItem;
  animatePop?: boolean;
  popDelayMs?: number;
}) {
  if (item.module === "subscription") {
    const merchant = item.entity?.merchant || item.provider_name || item.title;
    const categoryName = item.entity?.category_name || item.category || undefined;
    const subTheme = getSubscriptionVisualTheme({
      name: item.title,
      merchant,
      websiteUrl: item.entity?.website_url,
      categoryName,
    });

    return (
      <div
        style={{
          background: subTheme.heroGradient,
          animationDelay: animatePop ? `${popDelayMs}ms` : undefined,
        }}
        className={cn(
          "w-[54px] h-[46px] sm:w-[60px] sm:h-[50px] rounded-[14px] p-1 flex items-center justify-center overflow-hidden shrink-0 select-none border border-violet-100/70",
          animatePop && "animate-emi-thumb-pop"
        )}
      >
        <SubscriptionLogo
          name={item.title}
          merchant={merchant}
          logoUrl={item.entity?.logo_url}
          websiteUrl={item.entity?.website_url}
          categoryName={categoryName}
          size="sm"
        />
      </div>
    );
  }

  if (item.module === "emi") {
    return (
      <LoanCategoryThumb
        category={item.emi?.loan_category || item.category || "Personal Loan"}
        loanName={item.emi?.loan_name || item.title}
        animatePop={animatePop}
        popDelayMs={popDelayMs}
      />
    );
  }

  return (
    <div
      className={cn(
        "w-[54px] h-[46px] sm:w-[60px] sm:h-[50px] rounded-[14px] bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-600 shrink-0 select-none",
        animatePop && "animate-emi-thumb-pop"
      )}
    >
      <Receipt className="w-5 h-5" />
    </div>
  );
}

const paymentMethodFilterOptions = [
  { value: "All", label: "All Methods" },
  { value: "Auto Debit", label: "Auto Debit" },
  { value: "UPI", label: "UPI" },
  { value: "NetBanking", label: "NetBanking" },
  { value: "Credit Card", label: "Credit Card" },
  { value: "Cash / Cheque", label: "Cash / Cheque" },
];

const sortOptions = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "amount_desc", label: "Highest Amount" },
  { value: "amount_asc", label: "Lowest Amount" },
];

function arePaymentsEqual(a: UnifiedPaymentItem[], b: UnifiedPaymentItem[]): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {
    const itemA = a[i];
    const itemB = b[i];

    if (
      itemA.id !== itemB.id ||
      itemA.amount !== itemB.amount ||
      itemA.payment_date !== itemB.payment_date ||
      itemA.transaction_reference !== itemB.transaction_reference ||
      itemA.payment_method !== itemB.payment_method ||
      itemA.payment_status !== itemB.payment_status ||
      itemA.module !== itemB.module
    ) {
      return false;
    }
  }

  return true;
}

export default function PaymentHistoryPage({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const { user } = useAuth();
  const currency = user?.preferred_currency || "INR";
  const { families, isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const userId = user?.id ?? "guest";

  const [selectedModule, setSelectedModule] = useState<UnifiedPaymentModule>("all");
  const [selectedVault, setSelectedVault] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("All");
  const [selectedSort, setSelectedSort] = useState("newest");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const baseCacheKey = `${userId}:${selectedModule}:${selectedVault}:${selectedMethod}:${selectedSort}:${currentPage}`;
  const currentQueryKey = `${userId}:${selectedModule}:${selectedVault}:${selectedMethod}:${selectedSort}:${debouncedSearch}:${currentPage}`;
  const initialCache = paymentHistoryCache.get(baseCacheKey);

  const [fetchedKey, setFetchedKey] = useState<string>(() =>
    initialCache ? currentQueryKey : ""
  );
  const [fetchedPayments, setFetchedPayments] = useState<UnifiedPaymentItem[]>(
    () => initialCache?.data || []
  );
  const [isLoading, setIsLoading] = useState(() => !initialCache);
  const [fetchedTotalPages, setFetchedTotalPages] = useState(
    () => initialCache?.totalPages || 1
  );
  const [fetchedTotalCount, setFetchedTotalCount] = useState(
    () => initialCache?.totalCount || 0
  );
  const [fetchedModuleCounts, setFetchedModuleCounts] = useState<Record<string, number>>(
    () => initialCache?.moduleCounts || {}
  );
  const [fetchedAvailableModules, setFetchedAvailableModules] = useState<
    Array<{ key: string; label: string }>
  >(() => initialCache?.availableModules || DEFAULT_AVAILABLE_MODULES);

  const warmCache =
    !debouncedSearch && fetchedKey !== currentQueryKey
      ? paymentHistoryCache.get(baseCacheKey)
      : undefined;

  const payments = warmCache ? warmCache.data : fetchedPayments;
  const totalPages = warmCache ? warmCache.totalPages : fetchedTotalPages;
  const totalCount = warmCache ? warmCache.totalCount : fetchedTotalCount;
  const moduleCounts = warmCache ? warmCache.moduleCounts : fetchedModuleCounts;
  const availableModules = warmCache ? warmCache.availableModules : fetchedAvailableModules;

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const paymentsCountRef = useRef(payments.length);

  useEffect(() => {
    paymentsCountRef.current = payments.length;
  }, [payments.length]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const vaultFilterOptions = useMemo(() => {
    const opts = [
      { value: "all", label: "All Vaults" },
      { value: "personal", label: "Personal Vault" },
    ];
    for (const f of families) {
      opts.push({ value: String(f.id), label: f.name });
    }
    return opts;
  }, [families]);

  const activeFiltersCount =
    (selectedMethod !== "All" ? 1 : 0) +
    (selectedSort !== "newest" ? 1 : 0) +
    (selectedVault !== "all" ? 1 : 0);
  const hasActiveFilters = activeFiltersCount > 0;

  const resetAllFilters = () => {
    setSelectedModule("all");
    setSelectedVault("all");
    setSelectedMethod("All");
    setSelectedSort("newest");
    setSearchQuery("");
    setDebouncedSearch("");
    setCurrentPage(1);
  };

  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);
  const [receiptPayment, setReceiptPayment] = useState<UnifiedPaymentItem | null>(null);

  const { showToast } = useToast();
  const isInitialLoading = isLoading && payments.length === 0;

  const fetchHistoryPage = useCallback(
    (page = 1) =>
      paymentHistoryService.getUnifiedHistory({
        page,
        per_page: 50,
        module: selectedModule,
        family_id: selectedVault === "all" ? undefined : selectedVault,
        payment_method: selectedMethod === "All" ? undefined : selectedMethod,
        search: debouncedSearch || undefined,
        sort: selectedSort,
      }),
    [selectedModule, selectedVault, selectedMethod, selectedSort, debouncedSearch]
  );

  const applyHistoryResponse = useCallback(
    (
      response: UnifiedPaymentHistoryResponse | null | undefined,
      requestedPage: number,
      isSilent: boolean
    ) => {
      try {
        if (response && Array.isArray(response.data)) {
          const resolvedPage = response.current_page || 1;
          const resolvedLastPage = response.last_page || 1;
          const resolvedTotal = response.total ?? response.data.length;
          const resolvedCounts = response.module_counts || {};
          const resolvedModules =
            response.available_modules && response.available_modules.length > 0
              ? response.available_modules.map((m) =>
                  m.key === "subscription" ? { ...m, label: "Subscriptions" } : m
                )
              : DEFAULT_AVAILABLE_MODULES;

          if (!debouncedSearch) {
            const cacheKey = `${userId}:${selectedModule}:${selectedVault}:${selectedMethod}:${selectedSort}:${resolvedPage}`;
            paymentHistoryCache.set(cacheKey, {
              data: response.data,
              currentPage: resolvedPage,
              totalPages: resolvedLastPage,
              totalCount: resolvedTotal,
              moduleCounts: resolvedCounts,
              availableModules: resolvedModules,
            });
          }

          setFetchedKey(
            `${userId}:${selectedModule}:${selectedVault}:${selectedMethod}:${selectedSort}:${debouncedSearch}:${resolvedPage}`
          );
          setFetchedPayments((prev) =>
            arePaymentsEqual(prev, response.data) ? prev : response.data
          );
          if (resolvedPage !== requestedPage) {
            setCurrentPage(resolvedPage);
          }
          setFetchedTotalPages(resolvedLastPage);
          setFetchedTotalCount(resolvedTotal);
          setFetchedModuleCounts(resolvedCounts);
          setFetchedAvailableModules(resolvedModules);
        }
      } finally {
        if (!isSilent || paymentsCountRef.current === 0) {
          setIsLoading(false);
        }
      }
    },
    [selectedModule, selectedVault, selectedMethod, selectedSort, debouncedSearch, userId]
  );

  useEffect(() => {
    let cancelled = false;
    const hasWarmCache = !debouncedSearch && paymentHistoryCache.has(baseCacheKey);

    void fetchHistoryPage(currentPage)
      .then((response) => {
        if (!cancelled) {
          applyHistoryResponse(response, currentPage, hasWarmCache);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch payment history:", err);
        if (!cancelled && (!hasWarmCache || paymentsCountRef.current === 0)) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchHistoryPage, applyHistoryResponse, currentPage, baseCacheKey, debouncedSearch]);

  useEffect(() => {
    let lastRefreshAt = 0;
    let inFlight = false;
    const handleRefresh = (isFocus = false) => {
      if (document.hidden || inFlight) return;
      const now = Date.now();
      if (isFocus && now - lastRefreshAt < 20_000) return;
      if (!isFocus && now - lastRefreshAt < 350) return;
      lastRefreshAt = now;
      inFlight = true;
      paymentHistoryCache.clear();
      void fetchHistoryPage(currentPage)
        .then((response) => applyHistoryResponse(response, currentPage, true))
        .catch((err) => console.error("Failed to fetch payment history:", err))
        .finally(() => {
          inFlight = false;
        });
    };
    const onPaymentEvent = () => handleRefresh(false);
    const onFocus = () => handleRefresh(true);
    window.addEventListener("myvello:refresh_payments", onPaymentEvent);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("myvello:refresh_payments", onPaymentEvent);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchHistoryPage, applyHistoryResponse, currentPage]);

  const handleCopyUtr = (e: React.MouseEvent, utr: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(utr);
    setCopiedUtr(utr);
    const preview = utr.length > 24 ? `${utr.slice(0, 22)}...` : utr;
    showToast(`Copied UTR: ${preview}`);
    setTimeout(() => setCopiedUtr(null), 2000);
  };

  // Immediate local filter while user types before the 250ms server search completes
  const filteredHistory = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim() === debouncedSearch) {
      return payments;
    }
    const q = searchQuery.toLowerCase().trim();
    return payments.filter((item) => {
      const title = (item.title || "").toLowerCase();
      const provider = (item.provider_name || item.emi?.lender_name || "").toLowerCase();
      const category = (item.category || "").toLowerCase();
      const ref = (item.transaction_reference || "").toLowerCase();
      const method = (item.payment_method || "").toLowerCase();
      const moduleLabel = (item.module_label || "").toLowerCase();

      return (
        title.includes(q) ||
        provider.includes(q) ||
        category.includes(q) ||
        ref.includes(q) ||
        method.includes(q) ||
        moduleLabel.includes(q)
      );
    });
  }, [payments, searchQuery, debouncedSearch]);

  const mobileYearGroups = useMemo(() => {
    if (selectedSort !== "newest" && selectedSort !== "oldest") {
      return [["", filteredHistory] as [string, UnifiedPaymentItem[]]];
    }
    return groupByYear(filteredHistory, (p) => {
      const match = (p.payment_date || p.created_at || "").match(/^(\d{4})/);
      return match ? match[1] : String(new Date().getFullYear());
    });
  }, [filteredHistory, selectedSort]);

  const handleExportCSV = () => {
    if (!filteredHistory.length) {
      showToast("No payment records to export");
      return;
    }

    const headers = [
      "Transaction Reference / UTR",
      "Module",
      "Title / Account",
      "Provider / Bank",
      "Category",
      "Cycle / Instalment",
      "Payment Date",
      "Currency",
      "Amount",
      "Payment Method",
      "Status",
    ];

    const rows = filteredHistory.map((p) => [
      p.transaction_reference || "N/A",
      p.module_label || p.module.toUpperCase(),
      p.title || "Payment",
      p.provider_name || p.emi?.lender_name || "Service",
      p.category || "General",
      p.cycle_label || `#${p.schedule?.installment_number || 1}`,
      formatDate(p.payment_date),
      p.currency || currency,
      Number(p.amount ?? p.paid_amount ?? 0).toFixed(2),
      p.payment_method || "Auto Debit",
      p.payment_status === "failed"
        ? "Failed"
        : p.payment_status === "refunded"
        ? "Refunded"
        : p.payment_status === "pending"
        ? "Pending"
        : "Verified",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        headers.join(","),
        ...rows.map((e) =>
          e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute(
      "download",
      `myvello-payment-statement-${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Statement exported as CSV");
  };

  const getMethodBadge = (method: string) => {
    const m = (method || "").toLowerCase();
    if (m.includes("auto") || m.includes("mandate") || m.includes("nach")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E9F9EF] text-[#0E6A39] border border-[#CBEFE0]">
          <Zap className="w-2.5 h-2.5" />
          <span>Auto Debit</span>
        </span>
      );
    }
    if (m.includes("upi")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200/80">
          <Smartphone className="w-2.5 h-2.5" />
          <span>UPI</span>
        </span>
      );
    }
    if (m.includes("net") || m.includes("internet") || m.includes("online")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200/80">
          <Landmark className="w-2.5 h-2.5" />
          <span>NetBanking</span>
        </span>
      );
    }
    if (m.includes("card")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200/80">
          <CreditCard className="w-2.5 h-2.5" />
          <span>Credit Card</span>
        </span>
      );
    }
    if (m.includes("cash") || m.includes("cheque")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
          <Coins className="w-2.5 h-2.5" />
          <span>{method}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200/80">
        <Building2 className="w-2.5 h-2.5" />
        <span>{method || "Bank"}</span>
      </span>
    );
  };

  const pageBody = (
    <div
      className={cn(
        "w-full max-w-full min-w-0 select-none",
        !embedded &&
          "relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip min-h-dvh"
      )}
    >
      <div
        className={cn(
          "w-full max-w-[1360px] mx-auto space-y-4 sm:space-y-5 min-w-0",
          !embedded && "relative z-10"
        )}
      >
        {/* Standalone Route Top Bar (Omitted when embedded inside Account hub) */}
        {!embedded && (
          <>
            <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <BackButton fallback={isDashboardTheme ? "/dashboard" : isVehicleTheme ? "/vehicles" : isDocumentTheme ? "/documents" : isSubscriptionTheme ? "/subscriptions" : "/emis"} />
                <h1
                  className={cn(
                    "text-[15px] sm:text-lg font-black tracking-tight truncate",
                    isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  Payment History
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  aria-label="Export CSV"
                  title="Export CSV"
                  className={cn(
                    "hidden sm:flex w-10 h-10 rounded-[14px] border items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                    isDashboardTheme ? "bg-[#F4F1EB] hover:bg-[#EAE5DC] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] hover:bg-[#F7DCE2] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] hover:bg-[#FFE5D4] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] border-[#DDD6FE] text-[#5B21B6]" : "bg-[#E9F9EF] hover:bg-[#D8F4E3] border-[#CBEFE0] text-[#0E6A39]"
                  )}
                >
                  <Download className="w-4 h-4 stroke-[2.2]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("myvello:open_mobile_menu"));
                    }
                  }}
                  aria-label="Open navigation menu"
                  title="Menu"
                  className={cn(
                    "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                    isDocumentTheme ? "shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] text-[#451A03]" : isSubscriptionTheme ? "shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)] text-[#1E1042]" : "shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] text-[#02361B]"
                  )}
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-1">
              <h1
                className={cn(
                  "text-3xl font-black tracking-tight leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Payment History
              </h1>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className={cn(
                    "h-10 px-4 rounded-full border border-slate-200/90 bg-white font-bold text-xs shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95",
                    isDashboardTheme ? "hover:border-[#DFD8C8] hover:bg-[#FAF8F4] text-[#141210]" : isVehicleTheme ? "hover:border-[#ECCBD4] hover:bg-[#FDF6F7] text-[#4A0D1D]" : isDocumentTheme ? "hover:border-orange-300 hover:bg-[#FFFBF5] text-[#451A03]" : isSubscriptionTheme ? "hover:border-violet-300 hover:bg-[#FAF8FE] text-[#1E1042]" : "hover:border-emerald-300 hover:bg-[#F8FCFA] text-[#02361B]"
                  )}
                >
                  <Download
                    className={cn(
                      "w-3.5 h-3.5",
                      isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0E6A39]"
                    )}
                  />
                  <span>Export CSV</span>
                </button>

                <Link href={isDashboardTheme ? "/dashboard" : isVehicleTheme ? "/vehicles" : isDocumentTheme ? "/documents" : isSubscriptionTheme ? "/subscriptions" : "/emis"}>
                  <button
                    type="button"
                    className={cn(
                      "h-10 px-4 rounded-full text-white font-bold text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95",
                      isDashboardTheme ? "btn-gradient-obsidian shadow-amber-700/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/20" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/20" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/20" : "btn-gradient-glow shadow-emerald-600/20"
                    )}
                  >
                    <span>
                      {isDashboardTheme ? "Go to Dashboard" : isVehicleTheme ? "Manage Garage" : isDocumentTheme ? "Manage Documents" : isSubscriptionTheme ? "Manage Subscriptions" : "Manage EMIs"}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </Link>
              </div>
            </div>
          </>
        )}

        {/* Unified Pure-White Ledger Card (Omits outer frame when nested inside Account tabbed card) */}
        <div
          className={cn(
            "w-full max-w-full min-w-0 overflow-hidden relative",
            embedded
              ? "rounded-b-[22px]"
              : cn(
                  "animate-emi-calendar-in bg-white rounded-[22px] border border-slate-200/75",
                  isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
                )
          )}
        >
          {/* Mobile Unified Transactions Header + Expandable Search Bar (Always mounted outside loading) */}
          {!isInitialLoading && (
            <div className="sm:hidden px-4 py-3 border-b border-slate-100 bg-white">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    className={cn(
                      "text-sm font-black tracking-tight leading-tight",
                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  >
                    Transactions
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5 tabular-nums">
                    {filteredHistory.length}{" "}
                    {filteredHistory.length === 1 ? "payment" : "payments"} recorded
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileSearchOpen((prev) => {
                        const next = !prev;
                        if (next) {
                          requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
                        }
                        return next;
                      });
                    }}
                    aria-label={isMobileSearchOpen ? "Close search" : "Search payments"}
                    aria-expanded={isMobileSearchOpen}
                    title="Search"
                    className={cn(
                      "relative w-9.5 h-9.5 rounded-full border flex items-center justify-center transition-all cursor-pointer touch-manipulation active:scale-95",
                      isMobileSearchOpen || searchQuery.trim().length > 0
                        ? isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#ECCBD4] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]" : "bg-[#E9F9EF] border-[#9ADBB8] text-[#0E6A39]"
                        : isDashboardTheme ? "bg-[#FAF9F7] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isVehicleTheme ? "bg-[#FDF6F7] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isDocumentTheme ? "bg-[#FFFBF5] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isSubscriptionTheme ? "bg-[#FAF8FE] hover:bg-slate-50 border-slate-200/90 text-slate-600" : "bg-[#F8FCFA] hover:bg-slate-50 border-slate-200/90 text-slate-600"
                    )}
                  >
                    <Search className="w-4 h-4 stroke-[2.1]" />
                    {!isMobileSearchOpen && searchQuery.trim().length > 0 && (
                      <span
                        className={cn(
                          "absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white",
                          isDashboardTheme ? "bg-[#B45309]" : isVehicleTheme ? "bg-[#881337]" : isDocumentTheme ? "bg-[#EA580C]" : isSubscriptionTheme ? "bg-[#6D28D9]" : "bg-[#0B8F3B]"
                        )}
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMobileFilterOpen(true)}
                    aria-label="Filter payments"
                    title="Filter"
                    className={cn(
                      "relative w-9.5 h-9.5 rounded-full border flex items-center justify-center transition-all cursor-pointer touch-manipulation active:scale-95",
                      hasActiveFilters
                        ? isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#ECCBD4] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]" : "bg-[#E9F9EF] border-[#9ADBB8] text-[#0E6A39]"
                        : isDashboardTheme ? "bg-[#FAF9F7] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isVehicleTheme ? "bg-[#FDF6F7] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isDocumentTheme ? "bg-[#FFFBF5] hover:bg-slate-50 border-slate-200/90 text-slate-600" : isSubscriptionTheme ? "bg-[#FAF8FE] hover:bg-slate-50 border-slate-200/90 text-slate-600" : "bg-[#F8FCFA] hover:bg-slate-50 border-slate-200/90 text-slate-600"
                    )}
                  >
                    <SlidersHorizontal className="w-4 h-4 stroke-[2.1]" />
                    {activeFiltersCount > 0 && (
                      <span
                        className={cn(
                          "absolute -top-1 -right-1 w-4 h-4 rounded-full text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white",
                          isDashboardTheme ? "bg-[#B45309]" : isVehicleTheme ? "bg-[#881337]" : isDocumentTheme ? "bg-[#EA580C]" : isSubscriptionTheme ? "bg-[#6D28D9]" : "bg-[#0B8F3B]"
                        )}
                      >
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCSV}
                    aria-label="Export CSV"
                    title="Export CSV"
                    className={cn(
                      "w-9.5 h-9.5 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                      isDashboardTheme ? "bg-[#F4F1EB] hover:bg-[#EAE5DC] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] hover:bg-[#F7DCE2] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] hover:bg-[#FFE5D4] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] border-[#DDD6FE] text-[#5B21B6]" : "bg-[#E9F9EF] hover:bg-[#D8F4E3] border-[#CBEFE0] text-[#0E6A39]"
                    )}
                  >
                    <Download className="w-4 h-4 stroke-[2.1]" />
                  </button>
                </div>
              </div>

              {/* Expandable Search Bar triggered by Search Icon */}
              {isMobileSearchOpen && (
                <div className="pt-2.5 animate-emi-loan-in">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={mobileSearchInputRef}
                      type="text"
                      inputMode="search"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Search payment, merchant, lender, or UTR..."
                      className={cn(
                        "w-full h-10 pl-9.5 pr-9 text-[15px] font-medium focus:bg-white border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 transition-all placeholder:text-slate-400",
                        isDashboardTheme ? "text-[#141210] bg-[#FAF9F7] focus:border-[#B45309] focus:ring-amber-500/15" : isDocumentTheme ? "text-[#451A03] bg-[#FFFBF5] focus:border-[#EA580C] focus:ring-orange-500/15" : isSubscriptionTheme ? "text-[#1E1042] bg-[#FAF8FE] focus:border-[#6D28D9] focus:ring-violet-500/15" : "text-[#02361B] bg-[#F8FCFA] focus:border-[#0B8F3B] focus:ring-emerald-500/15"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (searchQuery) {
                          setSearchQuery("");
                          mobileSearchInputRef.current?.focus();
                        } else {
                          setIsMobileSearchOpen(false);
                        }
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 w-7 h-7 flex items-center justify-center rounded-full cursor-pointer touch-manipulation"
                      aria-label={searchQuery ? "Clear search" : "Close search"}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Active Filter Chips */}
              {hasActiveFilters && (
                <div className="flex items-center justify-between pt-2.5 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {selectedMethod !== "All" && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border",
                          isDashboardTheme ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#451A03] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]"
                        )}
                      >
                        <span>{selectedMethod}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedMethod("All")}
                          className="p-0.5 cursor-pointer"
                          aria-label="Remove method filter"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    )}
                    {selectedSort !== "newest" && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border",
                          isDashboardTheme ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#451A03] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]"
                        )}
                      >
                        <span>{sortOptions.find((o) => o.value === selectedSort)?.label}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedSort("newest")}
                          className="p-0.5 cursor-pointer"
                          aria-label="Reset sort"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-[11px] font-bold text-rose-600 hover:text-rose-700 shrink-0 ml-2 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Unified Module Filter Strip (All | EMI | Subscriptions + Future Modules) */}
          <ScrollFadeRow
            className="border-b border-slate-100 bg-white"
            scrollClassName="px-4 sm:px-5 pt-3 pb-2.5 flex items-center gap-1.5"
          >
            {[
              { key: "all", label: "All Payments" },
              ...availableModules,
            ].map((mod) => {
              const isActive = selectedModule === mod.key;
              const modCount = moduleCounts[mod.key];
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => {
                    setSelectedModule(mod.key);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    "shrink-0 px-3 py-1.5 rounded-full text-[11.5px] sm:text-xs whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                    isActive
                      ? isDashboardTheme ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4] font-bold shadow-2xs" : isVehicleTheme ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-bold shadow-2xs" : isDocumentTheme ? "bg-[#FFF3EB] text-[#451A03] border-[#FDBA74] font-bold shadow-2xs" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#1E1042] border-[#C4B5FD] font-bold shadow-2xs" : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs"
                      : cn(
                          "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                          isDashboardTheme ? "hover:text-[#141210]" : isVehicleTheme ? "hover:text-[#4A0D1D]" : isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : "hover:text-[#02361B]"
                        )
                  )}
                >
                  <span>{mod.label}</span>
                  {typeof modCount === "number" && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center",
                        isActive
                          ? isDashboardTheme ? "bg-[#1C1917] text-amber-300" : isVehicleTheme ? "bg-[#881337] text-white" : isDocumentTheme ? "bg-[#EA580C] text-white" : isSubscriptionTheme ? "bg-[#6D28D9] text-white" : "bg-[#0B8F3B] text-white"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {modCount}
                    </span>
                  )}
                </button>
              );
            })}
          </ScrollFadeRow>

          {/* Desktop Unified Toolbar */}
          <div className="hidden sm:flex px-5 py-3.5 border-b border-slate-100 flex-wrap items-center justify-between gap-3 bg-white">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="search"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search payment, merchant, lender, or UTR..."
                className={cn(
                  "w-full h-9.5 pl-9.5 pr-8 text-xs font-medium focus:bg-white border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 transition-all placeholder:text-slate-400",
                  isDashboardTheme ? "text-[#141210] bg-[#FAF9F7] hover:bg-slate-50 focus:border-[#B45309] focus:ring-amber-500/15" : isDocumentTheme ? "text-[#451A03] bg-[#FFFBF5] hover:bg-slate-50 focus:border-[#EA580C] focus:ring-orange-500/15" : isSubscriptionTheme ? "text-[#1E1042] bg-[#FAF8FE] hover:bg-slate-50 focus:border-[#6D28D9] focus:ring-violet-500/15" : "text-[#02361B] bg-[#F8FCFA] hover:bg-slate-50 focus:border-[#0B8F3B] focus:ring-emerald-500/15"
                )}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDebouncedSearch("");
                    setCurrentPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 w-7 h-7 flex items-center justify-center rounded-full cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {families.length > 0 && (
                <CustomDropdown
                  value={selectedVault}
                  onChange={(val) => {
                    setSelectedVault(val);
                    setCurrentPage(1);
                  }}
                  options={vaultFilterOptions}
                  triggerClassName={cn(
                    "rounded-full border-slate-200/80 hover:bg-slate-50 text-xs h-9.5 font-semibold",
                    isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                  )}
                />
              )}

              <CustomDropdown
                value={selectedMethod}
                onChange={(val) => {
                  setSelectedMethod(val);
                  setCurrentPage(1);
                }}
                options={paymentMethodFilterOptions}
                triggerClassName={cn(
                  "rounded-full border-slate-200/80 hover:bg-slate-50 text-xs h-9.5 font-semibold",
                  isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                )}
              />

              <CustomDropdown
                value={selectedSort}
                onChange={(val) => {
                  setSelectedSort(val);
                  setCurrentPage(1);
                }}
                options={sortOptions}
                triggerClassName={cn(
                  "rounded-full border-slate-200/80 hover:bg-slate-50 text-xs h-9.5 font-semibold",
                  isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                )}
              />

              {embedded && (
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className={cn(
                    "h-9.5 px-3.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap",
                    isDashboardTheme ? "bg-[#F4F1EB] hover:bg-[#EAE5DC] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] hover:bg-[#F7DCE2] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] hover:bg-[#FFE5D4] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] border-[#DDD6FE] text-[#5B21B6]" : "bg-[#E9F9EF] hover:bg-[#DDF5E6] border-[#CBEFE0] text-[#0E6A39]"
                  )}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
          </div>

          {/* Records / Skeleton / Empty State */}
          {isInitialLoading ? (
            <PaymentHistoryTableSkeleton />
          ) : filteredHistory.length > 0 ? (
            <>
              {/* Desktop Transactions Header (Mobile version sits unified at card top) */}
              <div className="hidden sm:flex px-6 pt-3.5 pb-2 items-center justify-between gap-2">
                <h2
                  className={cn(
                    "text-base font-black tracking-tight",
                    isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  Transactions
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  {totalCount || filteredHistory.length}{" "}
                  {(totalCount || filteredHistory.length) === 1 ? "payment" : "payments"} recorded
                </span>
              </div>

              {/* Mobile View (Year-Grouped Clean Rows matching Loan Details History + 3D Thumbnails) */}
              <div className="block md:hidden pb-2">
                {mobileYearGroups.map(([year, yearPayments], groupIdx) => (
                  <div key={year || "all"}>
                    {year && (
                      <div className="flex items-center gap-2.5 px-4 pt-2 pb-1">
                        <span className="text-xs font-bold text-slate-400 tabular-nums">
                          {year}
                        </span>
                        <div className="h-px flex-1 bg-slate-100" />
                      </div>
                    )}

                    <div className="divide-y divide-slate-100/90">
                      {yearPayments.map((item, idx) => {
                        const globalIdx = groupIdx === 0 ? idx : 99;
                        const isSub = item.module === "subscription";
                        const isEmi = item.module === "emi";
                        const titleText = item.title || item.emi?.loan_name || "Payment";
                        const providerName =
                          item.provider_name || item.emi?.lender_name || "Service";
                        const categoryName =
                          item.category || item.emi?.loan_category || "General";
                        const amount = Number(item.amount ?? item.paid_amount ?? 0);
                        const itemCurrency = item.currency || item.emi?.currency || currency;
                        const cycleLabel =
                          item.cycle_label ||
                          (isEmi
                            ? `EMI #${item.schedule?.installment_number || 1}`
                            : "Recurring");
                        const utr = item.transaction_reference;
                        const modeLabel = item.payment_method || "Auto Debit";

                        return (
                          <div
                            key={item.id}
                            onClick={() => setReceiptPayment(item)}
                            style={
                              globalIdx < 6
                                ? { animationDelay: `${globalIdx * 40}ms` }
                                : undefined
                            }
                            className={cn(
                              "px-4 py-3 space-y-2 active:bg-slate-50 transition-colors cursor-pointer select-none touch-manipulation",
                              isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]",
                              globalIdx < 6 && "animate-emi-loan-in"
                            )}
                          >
                            {/* Top Row: Thumbnail + Title/Amount + Module/Cycle & Provider */}
                            <div className="flex items-center gap-3">
                              <div className="shrink-0">
                                <UnifiedPaymentThumb
                                  item={item}
                                  animatePop={globalIdx < 6}
                                  popDelayMs={globalIdx * 40 + 60}
                                />
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                {/* Line 1: Title + Amount */}
                                <div className="flex items-start justify-between gap-2">
                                  <span
                                    className={cn(
                                      "text-[13px] font-bold truncate leading-snug",
                                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                                    )}
                                  >
                                    {titleText}
                                  </span>
                                  <span
                                    className={cn(
                                      "text-[13.5px] font-black tabular-nums shrink-0 leading-snug",
                                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                                    )}
                                  >
                                    {formatCurrency(amount, itemCurrency)}
                                  </span>
                                </div>

                                {/* Line 2: Module Pill + Cycle/# + Provider */}
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium min-w-0">
                                  <span
                                    className={cn(
                                      "px-1.5 py-[1px] rounded-full text-[9.5px] font-bold border shrink-0 leading-none",
                                      isSub
                                        ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]"
                                        : isEmi
                                        ? "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                                        : "bg-slate-100 text-slate-600 border-slate-200"
                                    )}
                                  >
                                    {isSub ? "Sub" : item.module_label || "EMI"}
                                  </span>
                                  <span className="font-bold text-slate-600 shrink-0">
                                    {isEmi ? `EMI ${cycleLabel}` : cycleLabel}
                                  </span>
                                  <span className="text-slate-300 shrink-0">&bull;</span>
                                  {isEmi && <BankLogo bankName={providerName} size="xs" />}
                                  <span className="truncate">
                                    {providerName}
                                    {!isEmi && categoryName && categoryName !== providerName
                                      ? ` • ${categoryName}`
                                      : ""}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Bottom Section (Full-Width from left edge under thumbnail to right edge) */}
                            <div className="space-y-1.5">
                              {/* Metadata Strip: Paid Date, Mode, TXN */}
                              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-400 font-medium leading-relaxed">
                                <span className="whitespace-nowrap">
                                  Paid Date : {formatDate(item.payment_date)}
                                  {" • "}
                                  Mode : {modeLabel}
                                </span>

                                {utr && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleCopyUtr(e, utr)}
                                    className={cn(
                                      "inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-slate-500 active:scale-95 cursor-pointer max-w-[195px] min-w-0",
                                      isDashboardTheme ? "hover:text-[#92400E]" : isDocumentTheme ? "hover:text-[#9A3412]" : isSubscriptionTheme ? "hover:text-[#5B21B6]" : "hover:text-[#0E6A39]"
                                    )}
                                    title={`Tap to copy TXN: ${utr}`}
                                  >
                                    <span className="truncate min-w-0">TXN : {utr}</span>
                                    {copiedUtr === utr ? (
                                      <Check
                                        className={cn(
                                          "w-2.5 h-2.5 shrink-0",
                                          isDashboardTheme ? "text-[#B45309]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0B8F3B]"
                                        )}
                                      />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {/* Footer Row: Paid By Pill + Receipt Link */}
                              <div className="flex items-center justify-between gap-2">
                                {item.user && (
                                  <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-600 border border-slate-200/80 min-w-0 max-w-[230px] shadow-2xs">
                                    <span
                                      className={cn(
                                        "relative w-3.5 h-3.5 rounded-full font-black text-[8px] flex items-center justify-center shrink-0 overflow-hidden",
                                        isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337]" : isDocumentTheme ? "bg-amber-200 text-orange-800" : isSubscriptionTheme ? "bg-violet-200 text-violet-800" : "bg-emerald-200 text-emerald-800"
                                      )}
                                    >
                                      {item.user.profile_photo ? (
                                        <Image
                                          src={item.user.profile_photo}
                                          alt={item.user.name}
                                          fill
                                          unoptimized
                                          sizes="14px"
                                          className="object-cover"
                                        />
                                      ) : (
                                        <span>{item.user.name.charAt(0).toUpperCase()}</span>
                                      )}
                                    </span>
                                    <span className="truncate">
                                      Paid by {item.user.name}
                                      {item.user.id === user?.id ? " (You)" : ""}
                                    </span>
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReceiptPayment(item);
                                  }}
                                  className={cn(
                                    "ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold shrink-0 cursor-pointer active:scale-95",
                                    isDocumentTheme ? "text-[#9A3412] hover:text-[#451A03]" : isSubscriptionTheme ? "text-[#5B21B6] hover:text-[#1E1042]" : "text-[#0E6A39] hover:text-[#02361B]"
                                  )}
                                >
                                  <span>Receipt</span>
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className={cn(
                        "border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider",
                        isDashboardTheme ? "bg-[#FAF8F4]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#FAFCFB]"
                      )}
                    >
                      <th className="py-3.5 px-5">Payment &amp; Provider</th>
                      <th className="py-3.5 px-4">Cycle / #</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Amount Paid</th>
                      <th className="py-3.5 px-4">Method</th>
                      <th className="py-3.5 px-4">Ref / UTR</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/90">
                    {filteredHistory.map((item, idx) => {
                      const isSub = item.module === "subscription";
                      const isEmi = item.module === "emi";
                      const titleText = item.title || item.emi?.loan_name || "Payment";
                      const providerName =
                        item.provider_name || item.emi?.lender_name || "Service";
                      const categoryName =
                        item.category || item.emi?.loan_category || "General";
                      const amount = Number(item.amount ?? item.paid_amount ?? 0);
                      const itemCurrency = item.currency || item.emi?.currency || currency;
                      const cycleLabel =
                        item.cycle_label ||
                        (isEmi ? `#${item.schedule?.installment_number || 1}` : "Recurring");
                      const utr = item.transaction_reference;
                      const statusLower = (item.payment_status || "paid").toLowerCase();

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setReceiptPayment(item)}
                          style={
                            idx < 6
                              ? { animationDelay: `${idx * 35}ms` }
                              : undefined
                          }
                          className={cn(
                            "transition-colors cursor-pointer group",
                            isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]",
                            idx < 6 && "animate-emi-loan-in"
                          )}
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <UnifiedPaymentThumb
                                item={item}
                                animatePop={idx < 6}
                                popDelayMs={idx * 35 + 50}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={cn(
                                      "font-black transition-colors truncate max-w-[200px]",
                                      isDashboardTheme ? "text-[#141210] group-hover:text-[#B45309]" : isDocumentTheme ? "text-[#451A03] group-hover:text-[#EA580C]" : isSubscriptionTheme ? "text-[#1E1042] group-hover:text-[#6D28D9]" : "text-[#02361B] group-hover:text-[#0B8F3B]"
                                    )}
                                  >
                                    {titleText}
                                  </span>
                                  <span
                                    className={cn(
                                      "px-1.5 py-[1px] rounded-full text-[9.5px] font-bold border shrink-0 leading-tight",
                                      isSub
                                        ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]"
                                        : isEmi
                                        ? "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                                        : "bg-slate-100 text-slate-600 border-slate-200"
                                    )}
                                  >
                                    {isSub ? "Sub" : item.module_label || "EMI"}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 font-medium truncate flex items-center gap-1.5 flex-wrap">
                                  {isEmi && <BankLogo bankName={providerName} size="xs" />}
                                  <span className="font-semibold text-slate-600">{providerName}</span>
                                  <span>•</span>
                                  <span className="capitalize text-slate-500">
                                    {categoryName}
                                  </span>
                                  {item.user && (
                                    <>
                                      <span>•</span>
                                      <span
                                        className={cn(
                                          "inline-flex items-center gap-1.5 font-bold",
                                          isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#9A3412]" : isSubscriptionTheme ? "text-[#5B21B6]" : "text-[#0E6A39]"
                                        )}
                                      >
                                        <span
                                          className={cn(
                                            "relative w-4 h-4 rounded-full font-black text-[9px] inline-flex items-center justify-center shrink-0 overflow-hidden ring-1",
                                            isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] ring-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] ring-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] ring-amber-200" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] ring-violet-200" : "bg-[#E9F9EF] text-[#0E6A39] ring-emerald-200"
                                          )}
                                        >
                                          {item.user.profile_photo ? (
                                            <Image
                                              src={item.user.profile_photo}
                                              alt={item.user.name}
                                              fill
                                              unoptimized
                                              sizes="16px"
                                              className="object-cover"
                                            />
                                          ) : (
                                            <span>{item.user.name.charAt(0).toUpperCase()}</span>
                                          )}
                                        </span>
                                        <span>{item.user.name}</span>
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                                isSub
                                  ? "bg-violet-50 text-[#5B21B6] border-violet-200/70"
                                  : "bg-slate-100 text-slate-700 border-slate-200/60"
                              )}
                            >
                              {cycleLabel}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
                            {formatDate(item.payment_date)}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={cn(
                                "text-sm font-black tabular-nums",
                                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                              )}
                            >
                              {formatCurrency(amount, itemCurrency)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {getMethodBadge(item.payment_method)}
                          </td>

                          <td className="py-3.5 px-4 max-w-[180px]">
                            {utr ? (
                              <button
                                type="button"
                                onClick={(e) => handleCopyUtr(e, utr)}
                                className={cn(
                                  "group/utr inline-flex items-center gap-1.5 max-w-[156px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] font-mono text-slate-600 transition-all cursor-pointer active:scale-95",
                                  isDashboardTheme ? "hover:bg-[#F4F1EB] hover:text-[#141210]" : isVehicleTheme ? "hover:bg-[#FCEEF1] hover:text-[#4A0D1D]" : isDocumentTheme ? "hover:bg-[#FFF3EB] hover:text-[#451A03]" : isSubscriptionTheme ? "hover:bg-[#EFE7FE] hover:text-[#1E1042]" : "hover:bg-[#E9F9EF] hover:text-[#02361B]"
                                )}
                                title={`Copy UTR: ${utr}`}
                              >
                                <span className="truncate min-w-0">{utr}</span>
                                {copiedUtr === utr ? (
                                  <Check
                                    className={cn(
                                      "w-3 h-3 shrink-0",
                                      isDashboardTheme ? "text-[#B45309]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0B8F3B]"
                                    )}
                                  />
                                ) : (
                                  <Copy
                                    className={cn(
                                      "w-3 h-3 text-slate-400 shrink-0",
                                      isDashboardTheme ? "group-hover/utr:text-[#92400E]" : isVehicleTheme ? "group-hover/utr:text-[#881337]" : isDocumentTheme ? "group-hover/utr:text-[#9A3412]" : isSubscriptionTheme ? "group-hover/utr:text-[#5B21B6]" : "group-hover/utr:text-[#0E6A39]"
                                    )}
                                  />
                                )}
                              </button>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border capitalize",
                                statusLower === "failed"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : statusLower === "refunded"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : statusLower === "pending"
                                  ? "bg-slate-100 text-slate-600 border-slate-200"
                                  : isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                              )}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {statusLower === "paid" ? "Verified" : statusLower}
                            </span>
                          </td>

                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReceiptPayment(item);
                              }}
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95",
                                isDashboardTheme ? "text-[#92400E] bg-[#F4F1EB] hover:bg-[#EAE5DC] border-[#D8D1C4]" : isDocumentTheme ? "text-[#9A3412] bg-[#FFF3EB] hover:bg-[#FFE5D4] border-[#FED7AA]" : isSubscriptionTheme ? "text-[#5B21B6] bg-[#EFE7FE] hover:bg-[#E4D5FD] border-[#DDD6FE]" : "text-[#0E6A39] bg-[#E7F8EE] hover:bg-[#D4F3E2] border-[#CBEFE0]"
                              )}
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div
                  className={cn(
                    "px-4 sm:px-6 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 text-xs text-slate-500 font-medium",
                    isDashboardTheme ? "bg-[#FAF8F4]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#FAFCFB]"
                  )}
                >
                  <div>
                    Page{" "}
                    <span
                      className={cn(
                        "font-bold",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      {currentPage}
                    </span>{" "}
                    of{" "}
                    <span
                      className={cn(
                        "font-bold",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      {totalPages}
                    </span>{" "}
                    ({totalCount})
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="h-9 sm:h-8 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-700 transition-all cursor-pointer active:scale-95"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="h-9 sm:h-8 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-700 transition-all cursor-pointer active:scale-95"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Minimal Empty State */
            <div className="p-8 sm:p-12 text-center animate-emi-loan-in">
              <div
                className={cn(
                  "w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-3.5 animate-emi-thumb-pop",
                  isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] text-[#5B21B6]" : "bg-[#E9F9EF] border-[#CBEFE0] text-[#0E6A39]"
                )}
              >
                <Clock className="w-6.5 h-6.5 stroke-[2.2]" />
              </div>
              <h3
                className={cn(
                  "text-base font-black",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                No Payments Yet
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5 leading-relaxed font-medium">
                {searchQuery || hasActiveFilters || selectedModule !== "all"
                  ? "No transactions match your search or selected filters."
                  : "Recorded EMI, subscription, and recurring payments will appear here with receipts and UTRs."}
              </p>

              {searchQuery || hasActiveFilters || selectedModule !== "all" ? (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-10 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-full transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center"
                >
                  Reset Filters
                </button>
              ) : (
                <Link
                  href={isDashboardTheme ? "/dashboard" : isVehicleTheme ? "/vehicles" : isDocumentTheme ? "/documents" : isSubscriptionTheme ? "/subscriptions" : "/emis"}
                  className={cn(
                    "h-10 px-6 rounded-full text-white text-xs sm:text-sm font-bold shadow-md cursor-pointer active:scale-95 inline-flex items-center justify-center gap-2",
                    isDashboardTheme ? "btn-gradient-obsidian shadow-amber-700/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/20" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/20" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/20" : "btn-gradient-glow shadow-emerald-600/20"
                  )}
                >
                  {isDashboardTheme ? "Back to Dashboard" : isVehicleTheme ? "Open Garage Management" : isDocumentTheme ? "Open Documents" : isSubscriptionTheme ? "Open Subscriptions" : "Open EMI Management"}
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Mobile Bottom Sheet Filters (Portaled to document.body to avoid transform clipping) */}
        {isMobileFilterOpen &&
          mounted &&
          createPortal(
            <div
              onClick={() => setIsMobileFilterOpen(false)}
              className="fixed inset-0 z-[100] flex items-end sm:hidden bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "rounded-t-[28px] border-t shadow-2xl w-full p-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 animate-sheet-up max-h-[85vh] overflow-y-auto",
                  isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-1 rounded-full mx-auto",
                    isDashboardTheme ? "bg-[#141210]/15" : isVehicleTheme ? "bg-[#4A0D1D]/15" : isDocumentTheme ? "bg-amber-950/15" : isSubscriptionTheme ? "bg-violet-950/15" : "bg-emerald-950/15"
                  )}
                />

                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal
                      className={cn(
                        "w-4 h-4",
                        isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#9A3412]" : isSubscriptionTheme ? "text-[#5B21B6]" : "text-[#0E6A39]"
                      )}
                    />
                    <h3
                      className={cn(
                        "text-[15px] font-black",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      Filter Payments
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileFilterOpen(false)}
                    className="w-8 h-8 rounded-full bg-white border border-slate-200/80 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                    aria-label="Close filters"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div
                  className={cn(
                    "bg-white rounded-[20px] border p-4 space-y-3.5",
                    isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/85" : isSubscriptionTheme ? "border-violet-100/85" : "border-emerald-100/85"
                  )}
                >
                  {families.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Vault Scope
                      </label>
                      <CustomDropdown
                        value={selectedVault}
                        onChange={(val) => {
                          setSelectedVault(val);
                          setCurrentPage(1);
                        }}
                        options={vaultFilterOptions}
                        className="w-full"
                        triggerClassName={cn(
                          "rounded-[12px] h-10",
                          isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                        )}
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Payment Method
                    </label>
                    <CustomDropdown
                      value={selectedMethod}
                      onChange={(val) => {
                        setSelectedMethod(val);
                        setCurrentPage(1);
                      }}
                      options={paymentMethodFilterOptions}
                      className="w-full"
                      triggerClassName={cn(
                        "rounded-[12px] h-10",
                        isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Sort By
                    </label>
                    <CustomDropdown
                      value={selectedSort}
                      onChange={(val) => {
                        setSelectedSort(val);
                        setCurrentPage(1);
                      }}
                      options={sortOptions}
                      className="w-full"
                      triggerClassName={cn(
                        "rounded-[12px] h-10",
                        isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                      )}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        resetAllFilters();
                        setIsMobileFilterOpen(false);
                      }}
                      className="flex-1 h-11 rounded-full border border-slate-200 bg-white text-slate-700 text-xs font-bold active:scale-95 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsMobileFilterOpen(false)}
                    className={cn(
                      "flex-1 h-11 rounded-full text-white text-xs font-bold active:scale-95 shadow-sm cursor-pointer",
                      isDashboardTheme ? "btn-gradient-obsidian" : isVehicleTheme ? "btn-gradient-maroon" : isDocumentTheme ? "btn-gradient-amber" : isSubscriptionTheme ? "btn-gradient-violet" : "btn-gradient-glow"
                    )}
                  >
                    Apply{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Receipt Bottom Sheet / Modal (Matches #EDF8F2 Myvello Sheet Standard) */}
        {receiptPayment &&
          mounted &&
          createPortal(
            <div
              onClick={() => setReceiptPayment(null)}
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
              role="dialog"
              aria-modal="true"
              aria-labelledby="receipt-sheet-title"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "relative w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter",
                  isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
                )}
              >
                {/* Sheet Top Header */}
                <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
                  <div
                    className={cn(
                      "w-10 h-1 rounded-full mx-auto mb-3 sm:hidden",
                      isDashboardTheme ? "bg-[#141210]/15" : isVehicleTheme ? "bg-[#4A0D1D]/15" : isDocumentTheme ? "bg-amber-950/15" : isSubscriptionTheme ? "bg-violet-950/15" : "bg-emerald-950/15"
                    )}
                  />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UnifiedPaymentThumb item={receiptPayment} />
                      <div className="min-w-0">
                        <h3
                          id="receipt-sheet-title"
                          className={cn(
                            "text-[17px] sm:text-lg font-black tracking-tight leading-tight truncate",
                            isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                          )}
                        >
                          {receiptPayment.title ||
                            receiptPayment.emi?.loan_name ||
                            "Payment Receipt"}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 flex items-center gap-1.5 truncate">
                          {receiptPayment.module === "emi" &&
                            (receiptPayment.provider_name || receiptPayment.emi?.lender_name) && (
                              <BankLogo
                                bankName={
                                  receiptPayment.provider_name ||
                                  receiptPayment.emi?.lender_name ||
                                  "Bank"
                                }
                                size="xs"
                              />
                            )}
                          <span className="truncate">
                            {receiptPayment.subtitle ||
                              `${receiptPayment.provider_name || "Verified"} • ${
                                receiptPayment.category || receiptPayment.module_label
                              }`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReceiptPayment(null)}
                      aria-label="Close receipt"
                      className={cn(
                        "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                        isDashboardTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
                      )}
                    >
                      <X className="w-4.5 h-4.5 stroke-[2.2]" />
                    </button>
                  </div>
                </div>

                {/* Scrollable White Card Stack */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-3 space-y-3">
                  {/* Amount Summary Card */}
                  <div
                    className={cn(
                      "bg-white rounded-[22px] border p-4 sm:p-5 text-center space-y-2 animate-emi-loan-in",
                      isDashboardTheme ? "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "border-amber-100/85 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "border-violet-100/85 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "border-emerald-100/85 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
                    )}
                  >
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Amount Paid
                    </span>
                    <div
                      className={cn(
                        "text-2xl sm:text-3xl font-black tracking-tight tabular-nums",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      {formatCurrency(
                        receiptPayment.amount ?? receiptPayment.paid_amount ?? 0,
                        receiptPayment.currency || receiptPayment.emi?.currency || currency
                      )}
                    </div>
                    <div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border capitalize",
                          receiptPayment.payment_status === "failed"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : receiptPayment.payment_status === "refunded"
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#DFD8C8]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#ECCBD4]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#9ADBB8]"
                        )}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {receiptPayment.payment_status === "failed"
                            ? "Payment Failed"
                            : receiptPayment.payment_status === "refunded"
                            ? "Refunded"
                            : receiptPayment.payment_status === "pending"
                            ? "Pending Settlement"
                            : "Settled & Reconciled"}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Metadata Details Card */}
                  <div
                    style={{ animationDelay: "45ms" }}
                    className={cn(
                      "bg-white rounded-[22px] border divide-y divide-slate-100 px-4 sm:px-5 text-xs animate-emi-loan-in",
                      isDashboardTheme ? "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "border-amber-100/85 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "border-violet-100/85 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "border-emerald-100/85 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
                    )}
                  >
                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">Module</span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border",
                          receiptPayment.module === "subscription"
                            ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]"
                            : receiptPayment.module === "emi"
                            ? "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        )}
                      >
                        {receiptPayment.module_label || "Payment"}
                      </span>
                    </div>

                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium shrink-0">Reference / UTR</span>
                      <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                        <span
                          title={receiptPayment.transaction_reference || undefined}
                          className={cn(
                            "font-mono font-bold text-right break-all line-clamp-2 min-w-0",
                            isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                          )}
                        >
                          {receiptPayment.transaction_reference || "TXN-VERIFIED"}
                        </span>
                        {receiptPayment.transaction_reference && (
                          <button
                            type="button"
                            onClick={(e) =>
                              handleCopyUtr(e, receiptPayment.transaction_reference!)
                            }
                            className={cn(
                              "p-1 rounded-full active:scale-95 cursor-pointer shrink-0",
                              isDashboardTheme ? "text-[#92400E] hover:bg-[#F4F1EB]" : isDocumentTheme ? "text-[#9A3412] hover:bg-[#FFF3EB]" : isSubscriptionTheme ? "text-[#5B21B6] hover:bg-[#EFE7FE]" : "text-[#0E6A39] hover:bg-[#E9F9EF]"
                            )}
                            title="Copy Reference"
                          >
                            {copiedUtr === receiptPayment.transaction_reference ? (
                              <Check
                                className={cn(
                                  "w-3.5 h-3.5",
                                  isDashboardTheme ? "text-[#B45309]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0B8F3B]"
                                )}
                              />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">
                        {receiptPayment.module === "emi" ? "Instalment" : "Billing Cycle"}
                      </span>
                      <span
                        className={cn(
                          "font-bold",
                          isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                        )}
                      >
                        {receiptPayment.module === "emi"
                          ? `Instalment ${
                              receiptPayment.cycle_label ||
                              `#${receiptPayment.schedule?.installment_number || 1}`
                            }`
                          : receiptPayment.cycle_label || "Recurring"}
                      </span>
                    </div>

                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">Payment Date</span>
                      <span
                        className={cn(
                          "font-bold",
                          isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                        )}
                      >
                        {formatDate(receiptPayment.payment_date)}
                      </span>
                    </div>

                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">Method</span>
                      <span>{getMethodBadge(receiptPayment.payment_method)}</span>
                    </div>

                    {receiptPayment.user && (
                      <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium">Paid By</span>
                        <span
                          className={cn(
                            "font-bold flex items-center gap-1.5",
                            isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                          )}
                        >
                          <span
                            className={cn(
                              "relative w-4.5 h-4.5 rounded-full font-black text-[9px] inline-flex items-center justify-center shrink-0 overflow-hidden ring-1",
                              isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] ring-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] ring-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] ring-amber-200" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] ring-violet-200" : "bg-[#E9F9EF] text-[#0E6A39] ring-emerald-200"
                            )}
                          >
                            {receiptPayment.user.profile_photo ? (
                              <Image
                                src={receiptPayment.user.profile_photo}
                                alt={receiptPayment.user.name}
                                fill
                                unoptimized
                                sizes="18px"
                                className="object-cover"
                              />
                            ) : (
                              <span>{receiptPayment.user.name.charAt(0).toUpperCase()}</span>
                            )}
                          </span>
                          <span>{receiptPayment.user.name}</span>
                        </span>
                      </div>
                    )}

                    <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">Audit</span>
                      <span
                        className={cn(
                          "font-semibold flex items-center gap-1",
                          isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#9A3412]" : isSubscriptionTheme ? "text-[#5B21B6]" : "text-[#0E6A39]"
                        )}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Immutable Log
                      </span>
                    </div>

                    {receiptPayment.entity?.url && (
                      <div className="min-h-[46px] py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium">Source Record</span>
                        <Link
                          href={receiptPayment.entity.url}
                          onClick={() => setReceiptPayment(null)}
                          className={cn(
                            "font-bold inline-flex items-center gap-1 hover:underline",
                            isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0E6A39]"
                          )}
                        >
                          <span>
                            {receiptPayment.module === "subscription"
                              ? "View Subscription"
                              : "View Loan"}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Single Full-Width Primary Footer CTA (No redundant Close button) */}
                <div className="px-4 sm:px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className={cn(
                      "w-full min-h-[46px] h-11.5 rounded-full text-white text-xs sm:text-sm font-bold shadow-lg active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2 touch-manipulation",
                      isDashboardTheme ? "btn-gradient-obsidian shadow-amber-700/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/20" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/20" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/20" : "btn-gradient-glow shadow-emerald-600/20"
                    )}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Receipt</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );

  if (embedded) {
    return pageBody;
  }

  return <DashboardLayout>{pageBody}</DashboardLayout>;
}
