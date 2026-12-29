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
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Layers,
  Layers as LucideLayers,
  AlertCircle,
  Clock,
  LayoutGrid,
  Sparkles,
} from "lucide-react";
import {
  Plus,
  LayoutList,
  MoreHorizontal,
  Eye,
  Check,
  Search,
  X,
  Calendar,
  ArrowUpRight,
  RotateCcw,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  ChevronDown,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NavEmiIcon } from "@/components/icons/NavIcons";
import { StatCardRow } from "@/components/dashboard/StatCardRow";
import { EmiHeroCarousel3D } from "@/components/dashboard/EmiHeroCarousel3D";
import { EmiLoansSkeleton } from "@/components/dashboard/EmiLoansSkeleton";
import { MiniCalendar } from "@/components/dashboard/MiniCalendar";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import type { MarkAsPaidTarget } from "@/components/common/MarkAsPaidModal";

const MarkAsPaidModal = dynamic(
  () => import("@/components/common/MarkAsPaidModal").then((mod) => mod.MarkAsPaidModal),
  { ssr: false }
);
import { emiService, EmiIndexResponse, EmiListItem, NextEmiHeroData } from "@/services/emiService";
import { detectedEventService, type DetectedEventRecord } from "@/services/detectedEventService";
import { buildDraftFromExtractedEvent, saveScannedEmiDraft } from "@/lib/omniParser";
import {
  SmartDiscoveriesSheet,
  SmartDiscoveriesQueryTrigger,
} from "@/components/capture/SmartDiscoveriesSheet";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { useWorkspace } from "@/context/WorkspaceContext";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { QuotaRemainingBadge } from "@/components/common/QuotaRemainingBadge";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { BankLogo } from "@/components/ui/BankLogo";
import {
  LOAN_CATEGORY_OPTIONS,
  getCategoryIcon,
  getCategoryVisualTheme,
} from "@/lib/categoryConfig";

const emptySubscribe = () => () => {};

function EmptyEmiState({
  isFiltered,
  onResetFilters,
}: {
  isFiltered?: boolean;
  onResetFilters?: () => void;
}) {
  return (
    <div className="bg-white rounded-[24px] border border-emerald-100/90 shadow-[0_4px_24px_-6px_rgba(2,54,27,0.08)] p-8 sm:p-12 text-center space-y-4 animate-emi-loan-in select-none">
      <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center mx-auto">
        {isFiltered ? (
          <Search className="w-8 h-8 text-emerald-600" />
        ) : (
          <NavEmiIcon.Outline className="w-8 h-8 text-emerald-700" />
        )}
      </div>

      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-lg font-black text-[#02361B]">
          {isFiltered ? "No Matching EMI Records" : "No EMI Records Found"}
        </h3>

        <p className="text-xs sm:text-sm font-medium text-emerald-900/60">
          {isFiltered
            ? "No loan commitments match your search criteria or selected filters. Try searching with a different keyword or resetting your filters."
            : "You haven't added any loan or EMI commitments yet. Add your first EMI to automatically generate your amortization schedule and payment reminders."}
        </p>
      </div>

      {isFiltered ? (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-extrabold cursor-pointer hover:bg-emerald-100/70 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      ) : (
        <Link
          href="/emis/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-glow text-white text-sm font-extrabold shadow-[0_8px_22px_-4px_rgba(16,185,129,0.45)] hover:opacity-95 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
          <span>Add Your First EMI</span>
        </Link>
      )}
    </div>
  );
}

function areEmiResponsesEqual(
  a: EmiIndexResponse | null,
  b: EmiIndexResponse | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.emis.length !== b.emis.length) return false;
  if (a.summary.active_emis !== b.summary.active_emis) return false;
  if (a.summary.monthly_emi !== b.summary.monthly_emi) return false;
  if (a.summary.outstanding !== b.summary.outstanding) return false;
  if (a.summary.paid_emis !== b.summary.paid_emis) return false;
  if (a.summary.completed_emis !== b.summary.completed_emis) return false;
  if (a.summary.archived_emis !== b.summary.archived_emis) return false;
  if (a.next_emi_hero?.schedule_id !== b.next_emi_hero?.schedule_id) return false;
  if ((a.upcoming_month_emis?.length ?? 0) !== (b.upcoming_month_emis?.length ?? 0)) return false;

  for (let i = 0; i < a.emis.length; i++) {
    const x = a.emis[i];
    const y = b.emis[i];
    if (
      x.id !== y.id ||
      x.status !== y.status ||
      x.paid_emis !== y.paid_emis ||
      x.emi_amount !== y.emi_amount ||
      x.next_schedule_id !== y.next_schedule_id ||
      x.next_due_date !== y.next_due_date ||
      x.next_due_status !== y.next_due_status ||
      x.loan_name !== y.loan_name ||
      x.ownership_type !== y.ownership_type
    ) {
      return false;
    }
  }

  return true;
}

// Per-user, per-workspace in-memory cache so workspace switching & back navigation render in 0ms
const emiWorkspaceCache = new Map<string, EmiIndexResponse>();

/**
 * Renders the category 3D image / isometric SVG inside the borderless banner-shade thumbnail tile.
 */
function CategoryLoanThumb({
  category,
  loanName,
  size = "md",
  animatePop = false,
  popDelayMs = 0,
}: {
  category: string;
  loanName?: string;
  size?: "sm" | "md" | "lg";
  animatePop?: boolean;
  popDelayMs?: number;
}) {
  const theme = getCategoryVisualTheme(category, loanName);
  const sizeClasses =
    size === "sm"
      ? "w-[74px] h-[54px] rounded-[12px] p-1"
      : size === "lg"
      ? "w-[96px] h-[72px] rounded-[14px] p-1.5"
      : "w-[82px] h-[58px] sm:w-[96px] sm:h-[72px] rounded-[14px] p-1.5";

  return (
    <div
      style={{ background: theme.heroGradient }}
      className={cn(
        "relative shrink-0 overflow-hidden flex items-center justify-center group-hover:scale-[1.03] transition-transform duration-200 select-none",
        sizeClasses
      )}
    >
      <img
        src={theme.imageUrl}
        alt={category}
        style={animatePop ? { animationDelay: `${popDelayMs}ms` } : undefined}
        className={cn(
          "max-h-full max-w-full object-contain select-none pointer-events-none",
          theme.isPhoto && "mix-blend-multiply scale-105",
          animatePop && "animate-emi-thumb-pop"
        )}
        loading="lazy"
      />
    </div>
  );
}

/**
 * Shared dropdown action popover for each EMI loan card/row.
 */
function LoanActionMenu({
  loan,
  isCompleted,
  isArchived,
  isLastRow,
  onClose,
  onMarkPaid,
  onToggleArchive,
  onDelete,
}: {
  loan: EmiListItem;
  isCompleted: boolean;
  isArchived: boolean;
  isLastRow: boolean;
  onClose: () => void;
  onMarkPaid: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "absolute right-0 z-50 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 text-left space-y-0.5 animate-fade-in",
        isLastRow ? "bottom-full mb-1.5" : "top-full mt-1.5"
      )}
    >
      <Link
        href={`/emis/${loan.id}`}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors touch-manipulation"
      >
        <Eye className="w-4 h-4 text-slate-400" />
        <span>View EMI Account</span>
      </Link>

      {!isCompleted && !isArchived && (
        <button
          type="button"
          onClick={() => {
            onMarkPaid();
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-black text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <Check className="w-4 h-4 text-emerald-700" />
          <span>Mark as Paid</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          onClose();
          onToggleArchive();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left touch-manipulation"
      >
        {isArchived ? (
          <>
            <ArchiveRestore className="w-4 h-4 text-emerald-700" />
            <span>Reactivate Account</span>
          </>
        ) : (
          <>
            <Archive className="w-4 h-4 text-slate-400" />
            <span>Archive Account</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          onClose();
          onDelete();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left touch-manipulation"
      >
        <Trash2 className="w-4 h-4 text-rose-500" />
        <span>Delete Commitment</span>
      </button>
    </div>
  );
}

export default function EmiManagementPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { activeWorkspace, isWorkspaceReady } = useWorkspace();
  const [activeTab, setActiveTab] = useState<"active" | "completed" | "archived">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [bankFilter, setBankFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [openFilterSection, setOpenFilterSection] = useState<
    "category" | "bank" | "status" | null
  >(null);
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const closeMobileFilters = useCallback(() => {
    setIsMobileFilterOpen(false);
    setOpenFilterSection(null);
  }, []);

  useEffect(() => {
    if (!isMobileCalendarOpen && !isMobileFilterOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileCalendarOpen(false);
        closeMobileFilters();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileCalendarOpen, isMobileFilterOpen, closeMobileFilters]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isDesktopFilterOpen, setIsDesktopFilterOpen] = useState(false);
  const [selectedEmiForPay, setSelectedEmiForPay] = useState<MarkAsPaidTarget | null>(null);
  const [activeActionMenuId, setActiveActionMenuId] = useState<number | null>(null);

  // Mobile Tab Dropdown Popover (3-dot menu beside Active Loans title)
  const [isTabMenuOpen, setIsTabMenuOpen] = useState(false);
  const tabMenuRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const scrollToolbarToTopOnMobile = () => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return;
    requestAnimationFrame(() => {
      toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (tabMenuRef.current && !tabMenuRef.current.contains(event.target as Node)) {
        setIsTabMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsTabMenuOpen(false);
      }
    }

    if (isTabMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTabMenuOpen]);

  // Deletion modal state
  const [loanToDelete, setLoanToDelete] = useState<EmiListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const workspaceCacheKey = `${user?.id ?? "anon"}:${activeWorkspace.id}`;
  const initialCachedData = emiWorkspaceCache.get(workspaceCacheKey) ?? null;

  // Live API State (initialized from cache when available for instant 0ms back-navigation)
  const [apiData, setApiData] = useState<EmiIndexResponse | null>(initialCachedData);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState<string | number | null>(
    initialCachedData ? activeWorkspace.id : null
  );
  const [isLoading, setIsLoading] = useState(!initialCachedData);
  const [emiDiscoveries, setEmiDiscoveries] = useState<DetectedEventRecord[]>([]);
  const [isDiscoveriesOpen, setIsDiscoveriesOpen] = useState(false);
  const [barsFilled, setBarsFilled] = useState(false);
  const [introFinished, setIntroFinished] = useState(false);
  const prevCacheKeyRef = useRef(workspaceCacheKey);
  const latestFetchSeqRef = useRef(0);
  const lastFetchAtRef = useRef<number>(0);
  const inFlightLoadRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  const isWorkspaceTransitioning =
    loadedWorkspaceId !== null && loadedWorkspaceId !== activeWorkspace.id;
  const safeApiData = isWorkspaceTransitioning ? null : apiData;

  // Replay entrance animations cleanly whenever user or Workspace / Group changes; use cache if already visited
  useEffect(() => {
    if (prevCacheKeyRef.current !== workspaceCacheKey) {
      prevCacheKeyRef.current = workspaceCacheKey;
      const cached = emiWorkspaceCache.get(workspaceCacheKey) ?? null;
      setIntroFinished(false);
      setBarsFilled(false);
      setApiData(cached);
      setLoadedWorkspaceId(cached ? activeWorkspace.id : null);
      setIsLoading(!cached);
    }
  }, [workspaceCacheKey, activeWorkspace.id]);

  // Trigger progress bar fill & intro completion safely without ref-lockouts across StrictMode / async updates
  useEffect(() => {
    if ((isLoading && !safeApiData) || !safeApiData || isWorkspaceTransitioning || barsFilled) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setBarsFilled(true);
      setIntroFinished(true);
      return;
    }

    const barTimer = setTimeout(() => setBarsFilled(true), 140);
    return () => clearTimeout(barTimer);
  }, [isLoading, safeApiData, isWorkspaceTransitioning, barsFilled]);

  useEffect(() => {
    if (!barsFilled || introFinished) return;
    const doneTimer = setTimeout(() => setIntroFinished(true), 820);
    return () => clearTimeout(doneTimer);
  }, [barsFilled, introFinished]);

  const loadEmis = useCallback(
    async (isSilent = false) => {
      if (!isWorkspaceReady) return;

      const targetWorkspaceId = activeWorkspace.id;
      const cacheKey = `${user?.id ?? "anon"}:${targetWorkspaceId}`;

      if (!isSilent && inFlightLoadRef.current?.key === cacheKey) {
        return inFlightLoadRef.current.promise;
      }

      const fetchSeq = ++latestFetchSeqRef.current;
      const hasCached = emiWorkspaceCache.has(cacheKey);
      if (!isSilent && !hasCached) {
        setIsLoading(true);
      }

      const promise = (async () => {
        try {
          const familyFilter =
            targetWorkspaceId === "all" ? undefined : targetWorkspaceId;

          // Fetch pending EMI discoveries in background without blocking main EMI payload
          void detectedEventService
            .getEvents({ status: "pending_review", suggested_module: "emi" })
            .then((eventsRes) => {
              if (fetchSeq === latestFetchSeqRef.current && eventsRes) {
                setEmiDiscoveries(eventsRes.events || []);
              }
            })
            .catch(() => null);

          const data = await emiService.getEmis({
            status: "all",
            family_id: familyFilter,
          });

          // Discard stale responses if user switched workspace while request was in flight
          if (fetchSeq !== latestFetchSeqRef.current) return;

          lastFetchAtRef.current = Date.now();
          emiWorkspaceCache.set(cacheKey, data);
          setLoadedWorkspaceId(targetWorkspaceId);
          setApiData((prev) => (areEmiResponsesEqual(prev, data) ? prev : data));
        } catch (err) {
          if (fetchSeq !== latestFetchSeqRef.current) return;
          if (isSilent) {
            console.warn("Failed to refresh EMIs:", err);
          } else {
            console.error("Failed to fetch EMIs:", err);
          }
        } finally {
          if (inFlightLoadRef.current?.key === cacheKey) {
            inFlightLoadRef.current = null;
          }
          if (fetchSeq === latestFetchSeqRef.current) {
            setIsLoading(false);
          }
        }
      })();

      inFlightLoadRef.current = { key: cacheKey, promise };
      return promise;
    },
    [isWorkspaceReady, activeWorkspace.id, user?.id]
  );

  useEffect(() => {
    if (!isWorkspaceReady) return;
    loadEmis();
  }, [isWorkspaceReady, loadEmis]);

  // Event-driven real-time background sync (coalesced + 20s throttle on window focus)
  useEffect(() => {
    const handleRefresh = () => {
      if (Date.now() - lastFetchAtRef.current < 350) return;
      loadEmis(true);
    };
    const handleFocusRefresh = () => {
      if (document.hidden) return;
      if (Date.now() - lastFetchAtRef.current >= 20_000) {
        loadEmis(true);
      }
    };

    window.addEventListener("myvello:refresh_emis", handleRefresh);
    window.addEventListener("myvello:smart-discoveries-updated", handleRefresh);
    window.addEventListener("focus", handleFocusRefresh);

    return () => {
      window.removeEventListener("myvello:refresh_emis", handleRefresh);
      window.removeEventListener("myvello:smart-discoveries-updated", handleRefresh);
      window.removeEventListener("focus", handleFocusRefresh);
    };
  }, [loadEmis]);

  // Close 3-dot menu on outside click
  useEffect(() => {
    const handleClickOutside = () => setActiveActionMenuId(null);
    if (activeActionMenuId !== null) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [activeActionMenuId]);

  const rawRealLoans = useMemo(() => safeApiData?.emis ?? [], [safeApiData]);

  // Stacked deck cards for "Next EMI Payment" showing all active loans
  const upcomingMonthCards: NextEmiHeroData[] = useMemo(() => {
    if (safeApiData?.upcoming_month_emis && safeApiData.upcoming_month_emis.length > 0) {
      return safeApiData.upcoming_month_emis;
    }

    if (!rawRealLoans || rawRealLoans.length === 0) {
      return safeApiData?.next_emi_hero ? [safeApiData.next_emi_hero] : [];
    }

    const activeLoans = rawRealLoans.filter((l) => l.status === "active");

    if (activeLoans.length === 0) {
      return safeApiData?.next_emi_hero ? [safeApiData.next_emi_hero] : [];
    }

    const now = new Date();

    // Sort ascending by days remaining / due date across all active loans
    const sorted = [...activeLoans].sort((a, b) => {
      const aTime = a.next_due_date ? new Date(a.next_due_date).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.next_due_date ? new Date(b.next_due_date).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

    return sorted.map((l) => {
      const hasDue = Boolean(l.next_due_date);
      const d = hasDue ? new Date(l.next_due_date!) : now;
      const diffDays = !hasDue
        ? 999
        : l.days_remaining !== undefined && l.days_remaining !== null
        ? l.days_remaining
        : Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      const formattedDate = d.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      return {
        schedule_id: l.next_schedule_id || 0,
        emi_id: l.id,
        loan_name: l.loan_name,
        loan_category: l.loan_category,
        lender_name: l.lender_name,
        amount: l.next_due_amount || l.emi_amount,
        due_date: formattedDate,
        due_date_iso: l.next_due_date || now.toISOString().slice(0, 10),
        days_remaining: diffDays,
        status: (hasDue ? l.next_due_status || "upcoming" : "paid") as
          | "upcoming"
          | "due_soon"
          | "overdue",
      };
    });
  }, [safeApiData, rawRealLoans]);

  // Dynamic category filter options: only show categories present in user's loans (+ All Categories)
  const categoryFilterOptions = useMemo(() => {
    const existingCategories = Array.from(
      new Set(
        rawRealLoans
          .map((l) => l.loan_category?.trim())
          .filter(Boolean) as string[]
      )
    );

    // Keep consistent order based on standard category configuration
    const orderedCategories = LOAN_CATEGORY_OPTIONS
      .map((opt) => opt.value)
      .filter((cat) =>
        existingCategories.some((ec) => ec.toLowerCase() === cat.toLowerCase())
      );

    const otherCategories = existingCategories.filter(
      (ec) => !LOAN_CATEGORY_OPTIONS.some((opt) => opt.value.toLowerCase() === ec.toLowerCase())
    );

    const activeCategoryNames = [...orderedCategories, ...otherCategories];

    const categoryOptions = activeCategoryNames.map((catName) => {
      const match = LOAN_CATEGORY_OPTIONS.find(
        (opt) => opt.value.toLowerCase() === catName.toLowerCase()
      );
      return {
        value: match ? match.value : catName,
        label: match ? match.value : catName,
        icon: match ? match.icon : getCategoryIcon(catName),
      };
    });

    return [
      {
        value: "All",
        label: "All Categories",
        icon: (
          <div className="w-4 h-4 rounded-[5px] bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
            <LucideLayers className="w-2.5 h-2.5" strokeWidth={2.2} />
          </div>
        ),
      },
      ...categoryOptions,
    ];
  }, [rawRealLoans]);

  // If the currently selected category is removed or not present in loans, reset filter to 'All'
  useEffect(() => {
    if (categoryFilter !== "All" && rawRealLoans.length > 0) {
      const exists = rawRealLoans.some(
        (l) => (l.loan_category || "").trim().toLowerCase() === categoryFilter.toLowerCase()
      );
      if (!exists) {
        setCategoryFilter("All");
      }
    }
  }, [rawRealLoans, categoryFilter]);

  // Dynamic bank filter options: only show banks present in user's loans (+ All Banks)
  const bankFilterOptions = useMemo(() => {
    const loanBanks = Array.from(
      new Set(
        rawRealLoans
          .map((l) => l.lender_name?.trim())
          .filter(Boolean) as string[]
      )
    ).sort((a, b) => a.localeCompare(b));

    return [
      { value: "All", label: "All Banks" },
      ...loanBanks.map((name) => ({
        value: name,
        label: name,
        icon: <BankLogo bankName={name} size="xs" />,
      })),
    ];
  }, [rawRealLoans]);

  // If the currently selected bank is removed or not present in loans, reset filter to 'All'
  useEffect(() => {
    if (bankFilter !== "All" && rawRealLoans.length > 0) {
      const exists = rawRealLoans.some(
        (l) => (l.lender_name || "").trim().toLowerCase() === bankFilter.toLowerCase()
      );
      if (!exists) {
        setBankFilter("All");
      }
    }
  }, [rawRealLoans, bankFilter]);

  // Dynamic status filter options: only show payment statuses present in user's loans (+ All Status)
  const statusFilterOptions = useMemo(() => {
    const presentStatuses = new Set<string>();

    rawRealLoans.forEach((loan) => {
      if (loan.status === "completed") {
        presentStatuses.add("Paid");
      } else {
        const isOverdue =
          loan.next_due_status === "overdue" ||
          (loan.days_remaining !== null &&
            loan.days_remaining !== undefined &&
            loan.days_remaining < 0);

        const isDueSoon =
          !isOverdue &&
          (loan.next_due_status === "due_soon" ||
            (loan.days_remaining !== null &&
              loan.days_remaining !== undefined &&
              loan.days_remaining <= 3 &&
              loan.days_remaining >= 0));

        if (isOverdue) {
          presentStatuses.add("Overdue");
        } else if (isDueSoon) {
          presentStatuses.add("Due Soon");
        } else {
          presentStatuses.add("Upcoming");
        }
      }
    });

    const standardStatusOptions = [
      {
        value: "Upcoming",
        label: "Upcoming",
        icon: <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block ring-2 ring-emerald-500/20" />,
      },
      {
        value: "Due Soon",
        label: "Due Soon",
        icon: <span className="w-2 h-2 rounded-full bg-amber-500 inline-block ring-2 ring-amber-500/20" />,
      },
      {
        value: "Overdue",
        label: "Overdue",
        icon: <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ring-2 ring-rose-500/20" />,
      },
      {
        value: "Paid",
        label: "Paid / Completed",
        icon: <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ring-2 ring-emerald-500/20" />,
      },
    ];

    const activeStatusOptions = standardStatusOptions.filter((opt) =>
      presentStatuses.has(opt.value)
    );

    return [
      {
        value: "All",
        label: "All Status",
        icon: <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />,
      },
      ...activeStatusOptions,
    ];
  }, [rawRealLoans]);

  // If the currently selected status is removed or not present in loans, reset filter to 'All'
  useEffect(() => {
    if (statusFilter !== "All" && rawRealLoans.length > 0) {
      const exists = statusFilterOptions.some((opt) => opt.value === statusFilter);
      if (!exists) {
        setStatusFilter("All");
      }
    }
  }, [rawRealLoans, statusFilter, statusFilterOptions]);

  // Filter live loans with 0ms in-memory instant tab switches, search and dropdowns
  const filteredRealLoans = useMemo(() => {
    return rawRealLoans.filter((loan) => {
      // 1. Tab Status Filter (0ms instant switch)
      if (activeTab === "active" && loan.status !== "active") return false;
      if (activeTab === "completed" && loan.status !== "completed") return false;
      if (activeTab === "archived" && loan.status !== "closed") return false;

      // 2. Category Filter (0ms instant switch)
      if (
        categoryFilter !== "All" &&
        loan.loan_category?.trim().toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }

      // 3. Bank Filter (0ms instant switch)
      if (
        bankFilter !== "All" &&
        loan.lender_name?.trim().toLowerCase() !== bankFilter.toLowerCase()
      ) {
        return false;
      }

      // 4. Search Query filter (0ms instant search)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = loan.loan_name.toLowerCase().includes(query);
        const matchesBank = loan.lender_name.toLowerCase().includes(query);
        const matchesCategory = loan.loan_category.toLowerCase().includes(query);
        const matchesRef = loan.loan_reference?.toLowerCase().includes(query);
        const matchesDebitBank = loan.debit_bank_name?.toLowerCase().includes(query);
        const matchesDebitAcc = loan.debit_account_number?.toLowerCase().includes(query);
        if (!matchesName && !matchesBank && !matchesCategory && !matchesRef && !matchesDebitBank && !matchesDebitAcc) {
          return false;
        }
      }

      // 5. Status dropdown filter
      if (statusFilter !== "All") {
        const isOverdue =
          loan.next_due_status === "overdue" ||
          (loan.days_remaining !== null && loan.days_remaining !== undefined && loan.days_remaining < 0);
        const isDueSoon =
          !isOverdue &&
          (loan.next_due_status === "due_soon" ||
            (loan.days_remaining !== null &&
              loan.days_remaining !== undefined &&
              loan.days_remaining <= 3 &&
              loan.days_remaining >= 0));

        if (statusFilter === "Overdue") {
          if (!isOverdue) return false;
        } else if (statusFilter === "Due Soon") {
          if (!isDueSoon) return false;
        } else if (statusFilter === "Upcoming") {
          if (loan.next_due_status !== "upcoming" || isOverdue || isDueSoon) return false;
        } else if (statusFilter === "Paid") {
          if (loan.status !== "completed") return false;
        }
      }

      return true;
    });
  }, [rawRealLoans, activeTab, categoryFilter, bankFilter, searchQuery, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "All" ||
    bankFilter !== "All" ||
    statusFilter !== "All";

  const activeFiltersCount =
    (categoryFilter !== "All" ? 1 : 0) +
    (bankFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery("");
    setCategoryFilter("All");
    setBankFilter("All");
    setStatusFilter("All");
  };

  const refreshAfterMutation = useCallback(() => {
    loadEmis(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:refresh_calendar"));
    }
  }, [loadEmis]);

  // Archive / Reactivate
  const handleToggleArchive = async (loan: EmiListItem) => {
    try {
      await emiService.archiveEmi(loan.id);
      refreshAfterMutation();
    } catch (err) {
      console.error("Failed to archive/unarchive loan:", err);
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!loanToDelete) return;
    setIsDeleting(true);
    try {
      await emiService.deleteEmi(loanToDelete.id);
      setLoanToDelete(null);
      refreshAfterMutation();
    } catch (err) {
      console.error("Failed to delete loan commitment:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const activeLoansCount = safeApiData?.summary.active_emis ?? 0;
  const completedLoansCount = safeApiData?.summary.completed_emis ?? 0;
  const archivedLoansCount = safeApiData?.summary.archived_emis ?? 0;
  const isInitialLoading = (isLoading && !safeApiData) || isWorkspaceTransitioning;

  // Reveal Desktop Sidebar, KPI strip, Active Loans, Hero Carousel, and MiniCalendar in unison
  useEffect(() => {
    if (isInitialLoading || typeof window === "undefined") return;
    (window as Window & { __myvelloEmiReady?: boolean }).__myvelloEmiReady = true;
    window.dispatchEvent(new CustomEvent("myvello:emi_page_ready"));
  }, [isInitialLoading]);

  const handleEditEmiDiscovery = useCallback(
    (event: DetectedEventRecord) => {
      saveScannedEmiDraft(
        buildDraftFromExtractedEvent(event.extracted_data, {
          discoveryId: event.id,
          source: event.source,
        })
      );
      router.push("/emis/new?from_scan=1");
    },
    [router]
  );

  const handleRefreshDiscoveries = useCallback(() => {
    void loadEmis(true);
  }, [loadEmis]);

  const pendingEmiDiscoveriesCount = useMemo(
    () => emiDiscoveries.filter((ev) => ev.suggested_module === "emi").length,
    [emiDiscoveries]
  );

  return (
    <DashboardLayout>
      {/* Mobile Sticky Hero Banner + Scrolling EMI Management Sheet */}
      <div className="relative flex flex-col">
        {/* Mobile-First Full-Bleed 3D Hero Carousel: stays fixed at top while EMI section scrolls over it */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <EmiHeroCarousel3D
            key={`mobile-hero-${activeWorkspace.id}`}
            variant="mobile-hero"
            cards={upcomingMonthCards}
            heroData={safeApiData?.next_emi_hero}
            onPaymentRecorded={refreshAfterMutation}
            isLoading={isInitialLoading}
          />
        </div>

        {/* Scrolling EMI Management Sheet: overlaps and hides the fixed banner while scrolling */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Overlapping Action Orbs: Calendar (Left) | Discoveries & + Add (Right) */}
          <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-between gap-2.5 pointer-events-none">
            <button
              type="button"
              onClick={() => setIsMobileCalendarOpen(true)}
              aria-label="Open EMI Due Calendar"
              className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-teal text-white flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Calendar className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(0,30,26,0.45)]" />
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsDiscoveriesOpen(true)}
                aria-label="Open Smart Discoveries"
                className="pointer-events-auto relative w-11 h-11 rounded-full btn-liquid-glass-jade text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <Sparkles className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(0,30,26,0.45)]" />
                {pendingEmiDiscoveriesCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 z-20 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center ring-2 ring-[#EDF8F2] shadow-xs">
                    {pendingEmiDiscoveriesCount > 9 ? "9+" : pendingEmiDiscoveriesCount}
                  </span>
                )}
              </button>

              <Link
                href="/emis/new"
                aria-label="Add New EMI"
                className="pointer-events-auto w-14 h-14 rounded-full btn-liquid-glass-emerald text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <Plus className="relative z-10 w-7 h-7 stroke-[2.65] drop-shadow-[0_1.5px_2.5px_rgba(0,38,16,0.45)]" />
              </Link>
            </div>
          </div>

          {/* Unified Main Viewport */}
          <div className="relative flex-1 bg-[#EDF8F2] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(2,54,27,0.22)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
            {/* Mobile-Only Right-Side Wave Design starting flush below the main hero banner */}
            <TopRightFlowingWaves
              gradientPrefix="emi-mobile"
              className="lg:hidden top-0 right-0 z-0"
            />

            {/* Content Container */}
            <div className="relative z-10 max-w-[1360px] mx-auto">
          {/* Unified Two-Column Main Layout */}
          <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
            {/* Left Column: Heading, Stat Cards, Alerts, and Active Loans */}
            <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 w-full">
              {/* Page Heading + Active Workspace Pill */}
              {isInitialLoading ? (
                <div className="flex items-center gap-2.5 min-h-[32px] animate-pulse">
                  <div className="h-7 sm:h-8 w-48 rounded-lg bg-slate-200/80" />
                  <div className="hidden sm:block h-7 w-36 rounded-full bg-white/80 border border-emerald-200/60" />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 min-h-[32px] animate-emi-stat-in">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <h1 className="text-[22px] sm:text-2xl lg:text-[28px] font-black tracking-tight text-[#02361B] truncate">
                      EMI Management
                    </h1>
                    <span
                      className={cn(
                        "hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border shadow-2xs",
                        activeWorkspace.type === "personal"
                          ? "bg-emerald-50 text-[#02361B] border-emerald-200/80"
                          : "bg-teal-50 text-teal-800 border-teal-200/80"
                      )}
                      title="Current Active Workspace Filter"
                    >
                      <MemberAvatarStack
                        members={activeWorkspace.members_preview}
                        count={activeWorkspace.members_count}
                        type={activeWorkspace.type}
                        size="sm"
                      />
                      <span>{activeWorkspace.name}</span>
                    </span>
                  </div>
                </div>
              )}

              {/* Row 1: 3 Horizontal Stat Cards (Monthly EMI, Outstanding, Paid EMIs) */}
              <StatCardRow
                key={`stats-${activeWorkspace.id}`}
                stats={
                  safeApiData
                    ? {
                        activeEmis: safeApiData.summary.active_emis,
                        monthlyEmi: safeApiData.summary.monthly_emi,
                        totalOutstanding: safeApiData.summary.outstanding,
                        paidEmis: safeApiData.summary.paid_emis,
                      }
                    : undefined
                }
                isLoading={isInitialLoading}
              />

              {/* Row 2 & 3: Standalone Active Loans Section (Unified Mobile & Desktop) */}
              <div className="pt-1 space-y-3">
                {/* Unified Header Row: Section Title (Count) on Left + Separate Search / Filter / ••• / Add New EMI on Right */}
                {isInitialLoading ? (
                  <div className="flex items-center justify-between gap-2 animate-pulse">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-32 rounded-lg bg-slate-200/80" />
                      <div className="h-5 w-8 rounded-full bg-emerald-100" />
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="hidden sm:block w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="hidden sm:block h-9 w-28 rounded-full bg-emerald-200/70" />
                    </div>
                  </div>
                ) : (
                <div
                  ref={toolbarRef}
                  style={{ animationDelay: "55ms" }}
                  className="relative z-30 flex items-center justify-between gap-2 animate-emi-stat-in scroll-mt-3"
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <h2 className="text-[19px] sm:text-xl font-black text-[#02361B] tracking-tight truncate">
                      {activeTab === "active"
                        ? "Active Loans"
                        : activeTab === "completed"
                        ? "Completed Loans"
                        : "Archived Loans"}
                    </h2>
                    <span className="text-sm sm:text-base font-extrabold text-emerald-600 shrink-0">
                      ({isInitialLoading ? "…" : filteredRealLoans.length})
                    </span>
                    {activeTab === "active" && <QuotaRemainingBadge module="emis" />}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {/* Desktop Smart Discoveries Trigger */}
                      <button
                        type="button"
                        onClick={() => setIsDiscoveriesOpen(true)}
                        aria-label="Open Smart Discoveries"
                        title="Smart Discoveries"
                        className={cn(
                          "hidden sm:flex relative w-9 h-9 rounded-full border border-slate-200/90 bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 shadow-2xs items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                          (isDiscoveriesOpen || pendingEmiDiscoveriesCount > 0) &&
                            "bg-emerald-50/90 text-emerald-700 border-emerald-200"
                        )}
                      >
                        <Sparkles className="w-4 h-4" />
                        {pendingEmiDiscoveriesCount > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                            {pendingEmiDiscoveriesCount > 9
                              ? "9+"
                              : pendingEmiDiscoveriesCount}
                          </span>
                        )}
                      </button>

                      {/* Search Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsSearchOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setIsDesktopFilterOpen(false);
                              setIsTabMenuOpen(false);
                              scrollToolbarToTopOnMobile();
                              setTimeout(() => searchInputRef.current?.focus(), 140);
                            }
                            return next;
                          });
                        }}
                        aria-label="Search loans"
                        aria-expanded={isSearchOpen}
                        className={cn(
                          "w-9 h-9 rounded-full border border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#047857] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                          (isSearchOpen || searchQuery.trim() !== "") &&
                            "bg-[#E2F5EB] text-[#02361B] border-[#9ADBB8]"
                        )}
                      >
                        <Search className="w-4 h-4" />
                      </button>

                      {/* Filter Toggle: inline single-row on Mobile & inline dropdowns on Desktop */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsDesktopFilterOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setIsSearchOpen(false);
                              setIsTabMenuOpen(false);
                              scrollToolbarToTopOnMobile();
                            }
                            return next;
                          });
                        }}
                        aria-label="Filter loans"
                        className={cn(
                          "relative w-9 h-9 rounded-full border border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#047857] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                          (isDesktopFilterOpen || activeFiltersCount > 0) &&
                            "bg-[#E2F5EB] text-[#02361B] border-[#9ADBB8]"
                        )}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        {activeFiltersCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#1C9E30] text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                            {activeFiltersCount}
                          </span>
                        )}
                      </button>

                      {/* 3-Dot Tabs & View Mode Popover */}
                      <div className="relative shrink-0" ref={tabMenuRef}>
                        <button
                          type="button"
                          onClick={() =>
                            setIsTabMenuOpen((prev) => {
                              const next = !prev;
                              if (next) {
                                setIsSearchOpen(false);
                                setIsDesktopFilterOpen(false);
                                scrollToolbarToTopOnMobile();
                              }
                              return next;
                            })
                          }
                          aria-label="Loan tabs and view options"
                          aria-expanded={isTabMenuOpen}
                          className={cn(
                            "w-9 h-9 rounded-full border border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#047857] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                            isTabMenuOpen &&
                              "bg-[#E2F5EB] text-[#02361B] border-[#9ADBB8] ring-2 ring-[#1C9E30]/20"
                          )}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isTabMenuOpen && (
                          <div className="absolute right-0 top-full mt-2 w-60 bg-[#F5FCF8] rounded-2xl shadow-[0_16px_38px_-10px_rgba(2,54,27,0.22)] border border-[#CBEBD9] p-1.5 z-40 animate-dropdown-reveal">
                            <div className="absolute -top-1.5 right-3.5 w-3 h-3 bg-[#F5FCF8] border-t border-l border-[#CBEBD9] rotate-45 z-10" />
                            <div className="relative z-20 space-y-0.5">
                              <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#4A7860]">
                                Loan Status
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab("active");
                                  setIsTabMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2 text-left text-xs font-semibold rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer touch-manipulation",
                                  activeTab === "active"
                                    ? "bg-emerald-50 text-emerald-800 font-bold"
                                    : "text-slate-800 hover:text-emerald-700 hover:bg-slate-50"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <Layers className="w-3.5 h-3.5" />
                                  <span>Active Loans</span>
                                </div>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                    activeTab === "active"
                                      ? "bg-[#1C9E30] text-white"
                                      : "bg-slate-100 text-slate-600"
                                  )}
                                >
                                  {activeLoansCount}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab("completed");
                                  setIsTabMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2 text-left text-xs font-semibold rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer touch-manipulation",
                                  activeTab === "completed"
                                    ? "bg-emerald-50 text-emerald-800 font-bold"
                                    : "text-slate-800 hover:text-emerald-700 hover:bg-slate-50"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Completed Loans</span>
                                </div>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                    activeTab === "completed"
                                      ? "bg-[#1C9E30] text-white"
                                      : "bg-slate-100 text-slate-600"
                                  )}
                                >
                                  {completedLoansCount}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab("archived");
                                  setIsTabMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2 text-left text-xs font-semibold rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer touch-manipulation",
                                  activeTab === "archived"
                                    ? "bg-emerald-50 text-emerald-800 font-bold"
                                    : "text-slate-800 hover:text-emerald-700 hover:bg-slate-50"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <Archive className="w-3.5 h-3.5" />
                                  <span>Archived Loans</span>
                                </div>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                    activeTab === "archived"
                                      ? "bg-[#1C9E30] text-white"
                                      : "bg-slate-100 text-slate-600"
                                  )}
                                >
                                  {archivedLoansCount}
                                </span>
                              </button>

                              <div className="hidden sm:block">
                                <div className="my-1 border-t border-slate-100" />
                                <div className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  View Layout
                                </div>
                                <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewMode("list");
                                      setIsTabMenuOpen(false);
                                    }}
                                    className={cn(
                                      "py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors",
                                      viewMode === "list"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "text-slate-600 hover:bg-slate-50"
                                    )}
                                  >
                                    <LayoutList className="w-3.5 h-3.5" />
                                    <span>List</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewMode("grid");
                                      setIsTabMenuOpen(false);
                                    }}
                                    className={cn(
                                      "py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors",
                                      viewMode === "grid"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "text-slate-600 hover:bg-slate-50"
                                    )}
                                  >
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                    <span>Grid</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Desktop + Add New EMI Button */}
                    <Link href="/emis/new" className="hidden sm:inline-block shrink-0">
                      <button
                        type="button"
                        className="h-9 px-4 rounded-full btn-gradient-glow text-white text-xs font-bold shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Add New EMI</span>
                      </button>
                    </Link>
                  </div>
                </div>
                )}

                {/* Collapsible Pill Search Bar & Filters (Strict mutual exclusivity) */}
                {(isSearchOpen || isDesktopFilterOpen) && (
                  <div className="relative z-20 space-y-2.5 animate-emi-loan-in">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                      {isSearchOpen && (
                        <div className="flex items-center gap-2 flex-1 min-w-0 sm:min-w-[220px]">
                          <div className="relative flex-1 min-w-0">
                            <Search className="w-4 h-4 text-[#047857] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              ref={searchInputRef}
                              type="text"
                              inputMode="search"
                              autoCapitalize="none"
                              autoCorrect="off"
                              spellCheck="false"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search loans, banks, or account..."
                              className="w-full h-10 pl-9.5 pr-9 text-sm sm:text-xs font-medium text-[#02361B] bg-[#FBFEFC] border border-[#CBEBD9] rounded-full focus:outline-none focus:border-[#047857] shadow-2xs transition-colors placeholder:text-[#4A7860]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (searchQuery) {
                                  setSearchQuery("");
                                  searchInputRef.current?.focus();
                                } else {
                                  setIsSearchOpen(false);
                                }
                              }}
                              className={cn(
                                "absolute right-2 top-1/2 -translate-y-1/2 text-[#4A7860] hover:text-[#02361B] w-7 h-7 items-center justify-center rounded-full cursor-pointer touch-manipulation",
                                searchQuery ? "flex" : "hidden sm:flex"
                              )}
                              aria-label={searchQuery ? "Clear search" : "Close search"}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setIsSearchOpen(false);
                            }}
                            aria-label="Close search"
                            className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#F5FCF8] border border-[#CBEBD9] text-[#047857] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {isDesktopFilterOpen && (
                        <div className="flex items-center gap-1.5 sm:flex-wrap w-full sm:w-auto">
                          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0 sm:overflow-visible sm:flex-none sm:flex-wrap">
                            <CustomDropdown
                              value={categoryFilter}
                              onChange={setCategoryFilter}
                              options={categoryFilterOptions}
                              theme="emerald"
                              portal
                              className="shrink-0"
                              triggerClassName="rounded-full border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#02361B] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                            />
                            <CustomDropdown
                              value={bankFilter}
                              onChange={setBankFilter}
                              options={bankFilterOptions}
                              theme="emerald"
                              portal
                              className="shrink-0"
                              triggerClassName="rounded-full border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#02361B] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                            />
                            <CustomDropdown
                              value={statusFilter}
                              onChange={setStatusFilter}
                              options={statusFilterOptions}
                              theme="emerald"
                              portal
                              className="shrink-0"
                              triggerClassName="rounded-full border-[#CBEBD9] bg-[#F5FCF8] hover:bg-[#E2F5EB] text-[#02361B] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                            />
                          </div>
                          {activeFiltersCount > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={resetAllFilters}
                                aria-label="Reset filters"
                                className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#E2F5EB] border border-[#9ADBB8] text-[#047857] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={resetAllFilters}
                                className="hidden sm:inline-flex h-10 items-center gap-1 px-3 rounded-full text-xs font-bold text-[#047857] bg-[#E2F5EB] hover:bg-[#DDF3E7] border border-[#9ADBB8] shadow-2xs transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setIsDesktopFilterOpen(false)}
                              aria-label="Close filters"
                              className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#F5FCF8] border border-[#CBEBD9] text-[#047857] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Unified Loans Content: List vs Grid */}
                {isInitialLoading ? (
                  <EmiLoansSkeleton />
                ) : filteredRealLoans.length === 0 ? (
                  <EmptyEmiState
                    isFiltered={hasActiveFilters}
                    onResetFilters={resetAllFilters}
                  />
                ) : (
                  <>
                    {/* Desktop-only Grid View when selected */}
                    {viewMode === "grid" && (
                      <div
                        key={`loans-grid-${activeWorkspace.id}`}
                        className="hidden sm:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5"
                      >
                    {filteredRealLoans.map((loan, index) => {
                      const isOverdue =
                        loan.next_due_status === "overdue" ||
                        (loan.days_remaining !== null &&
                          loan.days_remaining !== undefined &&
                          loan.days_remaining < 0);

                      const isDueSoon =
                        !isOverdue &&
                        (loan.next_due_status === "due_soon" ||
                          (loan.days_remaining !== null &&
                            loan.days_remaining !== undefined &&
                            loan.days_remaining <= 3 &&
                            loan.days_remaining >= 0));

                      const isCompleted = loan.status === "completed";
                      const isArchived = loan.status === "closed";
                      const animateCard = !introFinished && index < 6;

                      return (
                        <div
                          key={loan.id}
                          onClick={() => router.push(`/emis/${loan.id}`)}
                          style={animateCard ? { animationDelay: `${index * 55}ms` } : undefined}
                          className={cn(
                            "bg-white rounded-[18px] p-4 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.07)] border border-emerald-100/90 space-y-3.5 hover:border-emerald-200 hover:shadow-lg transition-all cursor-pointer group",
                            animateCard && "animate-emi-loan-in"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <CategoryLoanThumb
                                category={loan.loan_category}
                                loanName={loan.loan_name}
                                size="sm"
                                animatePop={animateCard}
                                popDelayMs={index * 55 + 110}
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/emis/${loan.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-black text-slate-900 group-hover:text-emerald-700 transition-colors block text-sm truncate"
                                >
                                  {loan.loan_name}
                                </Link>
                                <span className="text-[11px] font-medium text-slate-400 mt-0.5 flex items-center gap-1.5 truncate">
                                  <BankLogo bankName={loan.lender_name} size="xs" />
                                  <span className="font-semibold text-slate-600 truncate">
                                    {loan.lender_name}
                                  </span>
                                  <span>•</span>
                                  <span className="truncate">{loan.loan_category}</span>
                                </span>
                              </div>
                            </div>

                            <span
                              suppressHydrationWarning
                              className="text-sm font-black text-[#02361B] shrink-0"
                            >
                              {formatCurrency(loan.emi_amount, loan.currency || user?.preferred_currency || "INR")}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">Next Due:</span>
                            <div className="text-right">
                              {isCompleted ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                  All Paid
                                </span>
                              ) : isArchived ? (
                                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                                  Archived
                                </span>
                              ) : (
                                <>
                                  <span className="font-bold text-slate-800">
                                    {loan.next_due_date || "—"}
                                  </span>
                                  {loan.days_remaining !== null && (
                                    <span
                                      className={cn(
                                        "text-[10px] font-black ml-1.5 px-2 py-0.5 rounded-full border",
                                        isOverdue
                                          ? "bg-rose-100/80 text-rose-800 border-rose-200"
                                          : isDueSoon
                                          ? "bg-rose-50 text-rose-700 border-rose-200"
                                          : "bg-amber-50 text-amber-800 border-amber-200/80"
                                      )}
                                    >
                                      {isOverdue
                                        ? `${Math.abs(loan.days_remaining ?? 0)}d overdue`
                                        : `${loan.days_remaining}d left`}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-[11px] font-black text-slate-600 mb-1.5">
                              <span>
                                {loan.paid_emis} / {loan.total_emis} EMIs
                              </span>
                              <span className="text-emerald-700 font-black">
                                {loan.progress_percentage}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-700 ease-out",
                                  loan.progress_percentage > 0
                                    ? "bg-gradient-to-r from-emerald-500 to-[#1C9E30]"
                                    : "bg-transparent"
                                )}
                                style={{ width: `${barsFilled ? loan.progress_percentage : 0}%` }}
                              />
                            </div>
                          </div>

                          <div className="pt-1 flex items-center gap-2">
                            {isCompleted || isArchived ? (
                              <Link href={`/emis/${loan.id}`} className="w-full" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  className="w-full h-9 rounded-full border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold bg-white hover:bg-slate-50 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                >
                                  <span>View Account Details</span>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                                </button>
                              </Link>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEmiForPay(loan);
                                  }}
                                  className="flex-1 h-9 rounded-full btn-gradient-glow text-white text-xs font-black shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Mark Paid</span>
                                </button>
                                <Link href={`/emis/${loan.id}`} className="flex-1" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    className="w-full h-9 rounded-full border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold bg-white hover:bg-slate-50 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                  >
                                    <span>Details</span>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                                  </button>
                                </Link>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                      </div>
                    )}

                    {/* Unified Responsive Loan Cards: Always List on Mobile, List on Desktop unless Grid is selected */}
                    <div
                      key={`loans-list-${activeWorkspace.id}`}
                      className={cn(
                        "space-y-2.5 sm:space-y-3",
                        viewMode === "grid" && "sm:hidden"
                      )}
                    >
                    {filteredRealLoans.map((loan, index) => {
                      const isActionOpen = activeActionMenuId === loan.id;
                      const isLastRow = index >= filteredRealLoans.length - 1;

                      const isOverdue =
                        loan.next_due_status === "overdue" ||
                        (loan.days_remaining !== null &&
                          loan.days_remaining !== undefined &&
                          loan.days_remaining < 0);

                      const isDueSoon =
                        !isOverdue &&
                        (loan.next_due_status === "due_soon" ||
                          (loan.days_remaining !== null &&
                            loan.days_remaining !== undefined &&
                            loan.days_remaining <= 3 &&
                            loan.days_remaining >= 0));

                      const isCompleted = loan.status === "completed";
                      const isArchived = loan.status === "closed";
                      const animateCard = !introFinished && index < 6;
                      const mobileTheme = getCategoryVisualTheme(loan.loan_category, loan.loan_name);

                      return (
                        <div
                          key={loan.id}
                          onClick={() => router.push(`/emis/${loan.id}`)}
                          style={animateCard ? { animationDelay: `${index * 55}ms` } : undefined}
                          className={cn(
                            "bg-white rounded-[18px] p-3 sm:px-4 sm:py-3.5 border border-emerald-100/90 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.07)] hover:border-emerald-200 hover:shadow-[0_8px_24px_-6px_rgba(2,54,27,0.09)] transition-all cursor-pointer group active:scale-[0.995] touch-manipulation relative",
                            animateCard && "animate-emi-loan-in"
                          )}
                        >
                          {/* Mobile Rearranged Loan Card Layout (sm:hidden) */}
                          <div className="sm:hidden flex items-stretch gap-3">
                            {/* Left Category Tile: uses banner heroGradient shades without border + Monthly EMI */}
                            <div
                              style={{ background: mobileTheme.heroGradient }}
                              className="w-[96px] shrink-0 rounded-[14px] px-2 py-2.5 flex flex-col items-center justify-center gap-2 overflow-hidden select-none"
                            >
                              <div className="w-full h-[64px] flex items-center justify-center overflow-hidden shrink-0">
                                <img
                                  src={mobileTheme.imageUrl}
                                  alt={loan.loan_category}
                                  style={animateCard ? { animationDelay: `${index * 55 + 110}ms` } : undefined}
                                  className={cn(
                                    "max-h-full max-w-full object-contain pointer-events-none select-none",
                                    mobileTheme.isPhoto && "mix-blend-multiply scale-105",
                                    animateCard && "animate-emi-thumb-pop"
                                  )}
                                  loading="lazy"
                                />
                              </div>

                              <div className="w-full text-center min-w-0">
                                <span
                                  suppressHydrationWarning
                                  className="font-black text-[#02361B] text-[15px] leading-tight tracking-tight block truncate"
                                >
                                  {formatCurrency(loan.emi_amount, loan.currency || user?.preferred_currency || "INR")}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400 block leading-tight mt-0.5">
                                  per month
                                </span>
                              </div>
                            </div>

                            {/* Right Details Column */}
                            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                              {/* Top Identity Group: Title + Bank/Category + Auto-Debit */}
                              <div className="space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="font-bold text-slate-900 text-[13.5px] leading-snug truncate group-hover:text-emerald-700 transition-colors">
                                        {loan.loan_name}
                                      </span>
                                      {loan.ownership_type === "family_shared" && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-teal-50 text-teal-700 border border-teal-200/60 shrink-0">
                                          Shared
                                        </span>
                                      )}
                                    </div>

                                    <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 truncate">
                                      <BankLogo bankName={loan.lender_name} size="xs" />
                                      <span className="font-semibold text-slate-600 truncate max-w-[115px]">
                                        {loan.lender_name}
                                      </span>
                                      <span>•</span>
                                      <span className="truncate">{loan.loan_category}</span>
                                    </div>
                                  </div>

                                  <div className="relative shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveActionMenuId(isActionOpen ? null : loan.id);
                                      }}
                                      className={cn(
                                        "w-7.5 h-7.5 rounded-full text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                        isActionOpen && "bg-slate-200 text-slate-900"
                                      )}
                                      aria-label="More actions"
                                    >
                                      <MoreHorizontal className="w-3.5 h-3.5" />
                                    </button>

                                    {isActionOpen && (
                                      <LoanActionMenu
                                        loan={loan}
                                        isCompleted={isCompleted}
                                        isArchived={isArchived}
                                        isLastRow={false}
                                        onClose={() => setActiveActionMenuId(null)}
                                        onMarkPaid={() => setSelectedEmiForPay(loan)}
                                        onToggleArchive={() => handleToggleArchive(loan)}
                                        onDelete={() => setLoanToDelete(loan)}
                                      />
                                    )}
                                  </div>
                                </div>

                                {(loan.payment_method === "Auto Debit" || loan.debit_bank_name) && (
                                  <div>
                                    <div
                                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-[3px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 max-w-full truncate"
                                      title={`Auto-debit registered with ${loan.debit_bank_name || loan.lender_name}${loan.debit_account_number ? ` (A/c ${loan.debit_account_number})` : ""}`}
                                    >
                                      <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">
                                        Auto-Debit: {loan.debit_bank_name || loan.lender_name}
                                      </span>
                                      {loan.debit_account_number && (
                                        <span className="text-emerald-600/80 font-mono">
                                          ({loan.debit_account_number})
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Middle Progress Group: Text + Due Date + Percentage Row & Bar */}
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                                  <span className="font-semibold text-slate-400 truncate min-w-0">
                                    {loan.paid_emis} of {loan.total_emis} EMIs paid
                                  </span>

                                  <div className="flex items-center gap-1 font-semibold text-slate-700 shrink-0">
                                    <Calendar className="w-3 h-3 text-sky-600 shrink-0" />
                                    <span className="whitespace-nowrap">
                                      {isCompleted ? "All Paid" : isArchived ? "Archived" : loan.next_due_date || "—"}
                                    </span>
                                  </div>

                                  <span className="text-slate-800 font-bold shrink-0 tabular-nums">
                                    {loan.progress_percentage}%
                                  </span>
                                </div>

                                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-700 ease-out",
                                      loan.progress_percentage > 0
                                        ? "bg-gradient-to-r from-emerald-500 to-[#1C9E30] shadow-2xs"
                                        : "bg-transparent"
                                    )}
                                    style={{ width: `${barsFilled ? loan.progress_percentage : 0}%` }}
                                  />
                                </div>
                              </div>

                              {/* Bottom Action Row: Compact Content-Width Status Pill + Full-Width Balance Mark as Paid CTA */}
                              <div className="flex items-center gap-2">
                                {((!isCompleted && !isArchived && loan.days_remaining !== null && loan.days_remaining !== undefined) || isArchived || isCompleted) && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    {!isCompleted && !isArchived && loan.days_remaining !== null && loan.days_remaining !== undefined && (
                                      isOverdue ? (
                                        <span className="h-[22px] inline-flex items-center gap-1 text-[9px] font-bold px-2 rounded-full bg-rose-100 text-rose-800 border border-rose-200 whitespace-nowrap shrink-0">
                                          <AlertCircle className="w-2.5 h-2.5 shrink-0" />
                                          {Math.abs(loan.days_remaining)}d overdue
                                        </span>
                                      ) : isDueSoon ? (
                                        <span className="h-[22px] inline-flex items-center gap-1 text-[9px] font-semibold px-2 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70 whitespace-nowrap shrink-0">
                                          <Clock className="w-2.5 h-2.5 shrink-0" />
                                          {loan.days_remaining}d left
                                        </span>
                                      ) : (
                                        <span className="h-[22px] inline-flex items-center gap-1 text-[9px] font-semibold px-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 whitespace-nowrap shrink-0">
                                          <Clock className="w-2.5 h-2.5 shrink-0" />
                                          {loan.days_remaining}d left
                                        </span>
                                      )
                                    )}

                                    {isArchived ? (
                                      <span className="h-[22px] inline-flex items-center gap-1 px-2 rounded-full text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0">
                                        <Archive className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                                        Archived
                                      </span>
                                    ) : isCompleted ? (
                                      <span className="h-[22px] inline-flex items-center gap-1 px-2 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap shrink-0">
                                        <Check className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                                        Paid
                                      </span>
                                    ) : null}
                                  </div>
                                )}

                                <div className="flex-1 min-w-0">
                                  {isCompleted || isArchived ? (
                                    <Link href={`/emis/${loan.id}`} onClick={(e) => e.stopPropagation()} className="block w-full">
                                      <button
                                        type="button"
                                        className="w-full h-[30px] px-3 rounded-full text-[10.5px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer inline-flex items-center justify-center gap-1 active:scale-95 touch-manipulation"
                                      >
                                        <span>Details</span>
                                        <ArrowUpRight className="w-3 h-3 text-slate-400" />
                                      </button>
                                    </Link>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEmiForPay(loan);
                                      }}
                                      className="w-full h-[30px] px-3 rounded-full text-[10.5px] font-extrabold text-white btn-gradient-glow btn-no-shadow transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                    >
                                      <CheckCircle2 className="w-3 h-3 stroke-[2.3] shrink-0" />
                                      <span>Mark as Paid</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Desktop Horizontal Loan Card Layout (hidden sm:flex — preserves desktop positions with mobile styles & borderless heroGradient thumbnail) */}
                          <div className="hidden sm:flex items-center gap-4">
                            {/* Category Image + Banner Shade Thumbnail (Borderless) */}
                            <CategoryLoanThumb
                              category={loan.loan_category}
                              loanName={loan.loan_name}
                              animatePop={animateCard}
                              popDelayMs={index * 55 + 110}
                            />

                            {/* Details + Progress */}
                            <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-4 items-center">
                              {/* Left Info: Name, Bank, Category, Auto-Debit */}
                              <div className="lg:col-span-6 min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-bold text-slate-900 text-sm leading-tight truncate group-hover:text-emerald-700 transition-colors">
                                    {loan.loan_name}
                                  </span>
                                  {loan.ownership_type === "family_shared" && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-teal-50 text-teal-700 border border-teal-200/60 shrink-0">
                                      Shared
                                    </span>
                                  )}
                                </div>

                                <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 truncate">
                                  <BankLogo bankName={loan.lender_name} size="xs" />
                                  <span className="font-semibold text-slate-600 truncate max-w-[160px]">
                                    {loan.lender_name}
                                  </span>
                                  <span>•</span>
                                  <span className="truncate">{loan.loan_category}</span>
                                </div>

                                {(loan.payment_method === "Auto Debit" || loan.debit_bank_name) && (
                                  <div
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-[3px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 max-w-full truncate"
                                    title={`Auto-debit registered with ${loan.debit_bank_name || loan.lender_name}${loan.debit_account_number ? ` (A/c ${loan.debit_account_number})` : ""}`}
                                  >
                                    <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                                    <span className="truncate">
                                      Auto-Debit: {loan.debit_bank_name || loan.lender_name}
                                    </span>
                                    {loan.debit_account_number && (
                                      <span className="text-emerald-600/80 font-mono">
                                        ({loan.debit_account_number})
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Center Progress + Due Date */}
                              <div className="lg:col-span-6 min-w-0 space-y-1.5">
                                <div>
                                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-1">
                                    <span>
                                      {loan.paid_emis} of {loan.total_emis} EMIs paid
                                    </span>
                                    <span className="text-slate-800 font-bold tabular-nums">
                                      {loan.progress_percentage}%
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className={cn(
                                        "h-full rounded-full transition-all duration-700 ease-out",
                                        loan.progress_percentage > 0
                                          ? "bg-gradient-to-r from-emerald-500 to-[#1C9E30] shadow-2xs"
                                          : "bg-transparent"
                                      )}
                                      style={{ width: `${barsFilled ? loan.progress_percentage : 0}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  {/* Due Date & Days Remaining Badge */}
                                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                                      <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span className="truncate">{loan.next_due_date || "—"}</span>
                                    </div>

                                    {loan.days_remaining !== null && loan.days_remaining !== undefined && (
                                      isOverdue ? (
                                        <span className="h-6.5 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 shrink-0">
                                          <AlertCircle className="w-3 h-3 shrink-0" />
                                          {Math.abs(loan.days_remaining)}d overdue
                                        </span>
                                      ) : isDueSoon ? (
                                        <span className="h-6.5 inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70 shrink-0">
                                          <Clock className="w-3 h-3 shrink-0" />
                                          {loan.days_remaining}d left
                                        </span>
                                      ) : (
                                        <span className="h-6.5 inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 shrink-0">
                                          <Clock className="w-3 h-3 shrink-0" />
                                          {loan.days_remaining}d left
                                        </span>
                                      )
                                    )}

                                    {isArchived ? (
                                      <span className="h-6.5 inline-flex items-center gap-1 px-2.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                                        <Archive className="w-3 h-3 text-slate-500 shrink-0" />
                                        Archived
                                      </span>
                                    ) : isCompleted ? (
                                      <span className="h-6.5 inline-flex items-center gap-1 px-2.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 shrink-0">
                                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                        Paid
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Desktop Right Column: Monthly EMI + Mark as Paid CTA + More Menu */}
                            <div className="flex flex-col items-end justify-between gap-2 shrink-0 pl-2">
                              <div className="text-right">
                                <span
                                  suppressHydrationWarning
                                  className="font-black text-[#02361B] text-[15px] block leading-tight"
                                >
                                  {formatCurrency(loan.emi_amount, loan.currency || user?.preferred_currency || "INR")}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium block">
                                  per month
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {isCompleted || isArchived ? (
                                  <Link href={`/emis/${loan.id}`} onClick={(e) => e.stopPropagation()}>
                                    <button
                                      type="button"
                                      className="h-8 px-3.5 rounded-full text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1 active:scale-95 touch-manipulation"
                                    >
                                      <span>View</span>
                                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                                    </button>
                                  </Link>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEmiForPay(loan);
                                    }}
                                    className="h-8 px-3.5 rounded-full text-xs font-extrabold text-white btn-gradient-glow shadow-xs hover:shadow-emerald-500/25 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.3] shrink-0" />
                                    <span>Mark as Paid</span>
                                  </button>
                                )}

                                <div className="relative inline-block text-left">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveActionMenuId(isActionOpen ? null : loan.id);
                                    }}
                                    className={cn(
                                      "w-8 h-8 rounded-full text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                      isActionOpen && "bg-slate-200 text-slate-900"
                                    )}
                                    aria-label="More actions"
                                  >
                                    <MoreHorizontal className="w-4 h-4" />
                                  </button>

                                  {isActionOpen && (
                                    <LoanActionMenu
                                      loan={loan}
                                      isCompleted={isCompleted}
                                      isArchived={isArchived}
                                      isLastRow={isLastRow}
                                      onClose={() => setActiveActionMenuId(null)}
                                      onMarkPaid={() => setSelectedEmiForPay(loan)}
                                      onToggleArchive={() => handleToggleArchive(loan)}
                                      onDelete={() => setLoanToDelete(loan)}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  </>
                )}
              </div>
            </div>


            {/* Right Column (Desktop Only): 3D Next Payment Carousel & Mini Calendar */}
            <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
              <EmiHeroCarousel3D
                key={`desktop-hero-${activeWorkspace.id}`}
                variant="desktop-widget"
                cards={upcomingMonthCards}
                heroData={safeApiData?.next_emi_hero}
                onPaymentRecorded={refreshAfterMutation}
                isLoading={isInitialLoading}
              />
              <MiniCalendar
                key={`cal-${activeWorkspace.id}`}
                isExternalLoading={isInitialLoading}
              />
            </div>
          </div>
            </div>

            {/* Mobile-Only Bottom-Left Wave Design seamlessly blended inside the sheet */}
            <BottomLeftFlowingWaves
              gradientPrefix="emi-mobile"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet EMI Due Calendar (Matches #EDF8F2 Sheet & White Card Standard) */}
      {isMobileCalendarOpen &&
        mounted &&
        createPortal(
          <div
            onClick={() => setIsMobileCalendarOpen(false)}
            role="dialog"
            aria-modal="true"
            data-scroll-lock="true"
            aria-labelledby="mobile-emi-calendar-title"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none overscroll-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[#EDF8F2] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-emerald-100/80 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter overscroll-contain"
            >
              {/* Sheet Header */}
              <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
                <div className="w-10 h-1 bg-emerald-950/15 rounded-full mx-auto mb-3 sm:hidden" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      id="mobile-emi-calendar-title"
                      className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#02361B] leading-tight"
                    >
                      EMI Due Calendar
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      Track monthly due dates and upcoming EMIs.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMobileCalendarOpen(false)}
                    className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#02361B] hover:text-emerald-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                    aria-label="Close EMI Due Calendar"
                  >
                    <X className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Calendar Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
                <MiniCalendar
                  key={`mobile-cal-${activeWorkspace.id}`}
                  onSelectEvent={() => setIsMobileCalendarOpen(false)}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Bottom Sheet Filters Tray (Matches #EDF8F2 Sheet & White Card Standard) */}
      {isMobileFilterOpen &&
        mounted &&
        createPortal(
          <div
            onClick={closeMobileFilters}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-emi-filters-title"
            className="fixed inset-0 z-[100] flex items-end sm:hidden bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full bg-[#EDF8F2] rounded-t-[28px] border-t border-emerald-100/80 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] animate-sheet-up"
            >
              {/* Sheet Header */}
              <div className="px-4 pt-2.5 pb-3 shrink-0">
                <div className="w-10 h-1 bg-emerald-950/15 rounded-full mx-auto mb-3" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      id="mobile-emi-filters-title"
                      className="text-[20px] font-black tracking-tight text-[#02361B] leading-tight"
                    >
                      Filters &amp; Refinements
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      Narrow down loans by category, lender, or status.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeMobileFilters}
                    className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#02361B] hover:text-emerald-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                    aria-label="Close filters"
                  >
                    <X className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Main White Key-Value Accordion Filter Card */}
              <div className="flex-1 overflow-y-auto px-4 pb-3">
                <div className="bg-white rounded-[22px] border border-emerald-100/85 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] divide-y divide-slate-100 px-4 animate-emi-loan-in">
                  {[
                    {
                      key: "category" as const,
                      label: "Loan Category",
                      value: categoryFilter,
                      onChange: setCategoryFilter,
                      options: categoryFilterOptions as DropdownOption[],
                    },
                    {
                      key: "bank" as const,
                      label: "Lending Bank",
                      value: bankFilter,
                      onChange: setBankFilter,
                      options: bankFilterOptions as DropdownOption[],
                    },
                    {
                      key: "status" as const,
                      label: "Payment Status",
                      value: statusFilter,
                      onChange: setStatusFilter,
                      options: statusFilterOptions as DropdownOption[],
                    },
                  ].map((section) => {
                    const isSectionOpen = openFilterSection === section.key;
                    const selectedOption = section.options.find(
                      (opt) => opt.value === section.value
                    );
                    const isFiltered = section.value !== "All";

                    return (
                      <div key={section.key}>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFilterSection((prev) =>
                              prev === section.key ? null : section.key
                            )
                          }
                          aria-expanded={isSectionOpen}
                          className="w-full min-h-[54px] py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer touch-manipulation"
                        >
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs font-medium text-slate-500">
                              {section.label}
                            </span>
                            {isFiltered && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1C9E30] shrink-0" />
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                            {selectedOption?.icon && (
                              <span className="shrink-0 flex items-center">
                                {selectedOption.icon}
                              </span>
                            )}
                            <span
                              className={cn(
                                "text-[13.5px] font-bold truncate",
                                isFiltered ? "text-[#0E6A39]" : "text-[#02361B]"
                              )}
                            >
                              {selectedOption?.label || section.value}
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                                isSectionOpen && "rotate-180 text-[#0E6A39]"
                              )}
                            />
                          </div>
                        </button>

                        {isSectionOpen && (
                          <div className="pb-3.5 pt-0.5 flex flex-wrap gap-1.5 max-h-44 overflow-y-auto animate-in fade-in duration-150">
                            {section.options.map((opt) => {
                              const isSelected = section.value === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    section.onChange(opt.value);
                                    setOpenFilterSection(null);
                                  }}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 touch-manipulation",
                                    isSelected
                                      ? "bg-[#E9F9EF] border-[#9ADBB8] text-[#02361B] shadow-2xs"
                                      : "bg-[#F8FCFA] hover:bg-emerald-50/60 border-slate-200/80 text-slate-600"
                                  )}
                                >
                                  {opt.icon && (
                                    <span className="shrink-0 flex items-center">{opt.icon}</span>
                                  )}
                                  <span>{opt.label}</span>
                                  {isSelected && (
                                    <Check className="w-3 h-3 text-[#1C9E30] stroke-[2.6] shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Pill Footer CTA */}
              <div className="px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] flex items-center gap-2.5 shrink-0">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      closeMobileFilters();
                    }}
                    className="h-11.5 px-5 rounded-full border border-emerald-200/80 bg-white text-[#02361B] text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeMobileFilters}
                  className="flex-1 min-h-[46px] h-11.5 rounded-full btn-gradient-glow text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/20 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 touch-manipulation"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    Apply Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal - Native Bottom Sheet on Mobile */}
      {loanToDelete && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-slate-200/90 shadow-2xl max-w-sm sm:max-w-md w-full p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-in slide-in-from-bottom sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200">
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-2 mb-2 sm:hidden" />

            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mx-auto shadow-2xs">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5 pb-1">
              <h3 className="text-base sm:text-lg font-black text-[#02361B]">Delete EMI Commitment?</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                Are you sure you want to permanently delete <strong className="text-slate-900 font-bold">{loanToDelete.loan_name}</strong>? This will remove all schedules, payment records, and reminders. This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setLoanToDelete(null)}
                className="h-11 sm:h-9 min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none px-5 rounded-[10px] sm:rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation flex items-center justify-center"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="h-11 sm:h-9 min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none px-5 rounded-[10px] sm:rounded-[8px] bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60 touch-manipulation"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete Commitment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark As Paid Modal */}
      <MarkAsPaidModal
        isOpen={Boolean(selectedEmiForPay)}
        onClose={() => setSelectedEmiForPay(null)}
        emi={selectedEmiForPay}
        onSuccess={refreshAfterMutation}
      />

      {/* Smart Discoveries Bottom Sheet (Mobile) / Centered Modal (Desktop) */}
      <SmartDiscoveriesQueryTrigger onOpen={() => setIsDiscoveriesOpen(true)} />
      <SmartDiscoveriesSheet
        isOpen={isDiscoveriesOpen}
        onClose={() => setIsDiscoveriesOpen(false)}
        module="emi"
        theme="emerald"
        events={emiDiscoveries}
        onRefresh={handleRefreshDiscoveries}
        onEditDiscovery={handleEditEmiDiscovery}
        onApprovalSuccess={refreshAfterMutation}
      />
    </DashboardLayout>
  );
}
