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
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Layers,
  Layers as LucideLayers,
  AlertCircle,
  Clock,
  LayoutGrid,
  PauseCircle,
  PlayCircle,
  XCircle,
  Repeat,
  Sparkles,
  CreditCard,
} from "lucide-react";
import {
  Plus,
  LayoutList,
  MoreHorizontal,
  Edit2,
  Check,
  Search,
  X,
  Calendar,
  RotateCcw,
  RefreshCw,
  Archive,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  ChevronDown,
  Eye,
  ArrowUpRight,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NavSubscriptionsIcon } from "@/components/icons/NavIcons";
import {
  TopRightFlowingWaves,
  BottomLeftFlowingWaves,
} from "@/components/layout/AppWaveBackground";
import { SubscriptionStatCardRow } from "@/components/subscriptions/SubscriptionStatCardRow";
import { SubscriptionHeroCarousel3D } from "@/components/subscriptions/SubscriptionHeroCarousel3D";
import { MiniSubscriptionCalendar } from "@/components/subscriptions/MiniSubscriptionCalendar";
import { SubscriptionListSkeleton } from "@/components/subscriptions/SubscriptionListSkeleton";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { StatusMenuPortal } from "@/components/common/StatusMenuPortal";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { QuotaRemainingBadge } from "@/components/common/QuotaRemainingBadge";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { SubscriptionDaysRing } from "@/components/subscriptions/SubscriptionDaysRing";
import { SmartDiscoveriesQueryTrigger } from "@/components/capture/SmartDiscoveriesSheet";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { subscriptionService } from "@/services/subscriptionService";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
import {
  buildSubscriptionDraftFromEvent,
  saveScannedSubscriptionDraft,
} from "@/lib/omniParser";
import { formatCurrency } from "@/lib/formatters";
import {
  computeMonthlyEquivalent,
  computeSubscriptionDaysUntil,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
  isSubscriptionMissedCycleLapsed,
} from "@/lib/subscriptionBrands";
import { cn } from "@/lib/utils";
import type {
  Subscription,
  SubscriptionDashboardSummary,
} from "@/types/subscription";

const RecordSubscriptionPaymentModal = dynamic(
  () =>
    import("@/components/subscriptions/RecordSubscriptionPaymentModal").then(
      (mod) => mod.RecordSubscriptionPaymentModal
    ),
  { ssr: false }
);

const SubscriptionDiscoveriesSheet = dynamic(
  () =>
    import("@/components/subscriptions/SubscriptionDiscoveriesSheet").then(
      (mod) => mod.SubscriptionDiscoveriesSheet
    ),
  { ssr: false }
);

const ReceiptDropzoneModal = dynamic(
  () =>
    import("@/components/capture/ReceiptDropzoneModal").then(
      (mod) => mod.ReceiptDropzoneModal
    ),
  { ssr: false }
);

const emptySubscribe = () => () => {};

interface CachedSubscriptionWorkspace {
  subscriptions: Subscription[];
  dashboard: SubscriptionDashboardSummary | null;
}

const subWorkspaceCache = new Map<string, CachedSubscriptionWorkspace>();

function getSubscriptionRowState(
  sub: Subscription,
  preferredCurrency?: string | null
) {
  const days = computeSubscriptionDaysUntil(
    sub.next_payment_date,
    sub.days_until_due
  );
  const isOverdue = sub.status === "active" && days !== null && days < 0;
  const isLapsed = isSubscriptionMissedCycleLapsed({
    status: sub.status,
    nextPaymentDate: sub.next_payment_date,
    billingCycle: sub.billing_cycle,
    billingInterval: sub.billing_interval,
    fallbackDays: days,
  });
  const isDueSoon =
    sub.status === "active" && days !== null && days >= 0 && days <= 5;
  const isPaused = sub.status === "paused";
  const isInactive = sub.status === "cancelled" || sub.status === "archived";
  const shouldRenewOnResume = isPaused && days !== null && days < 0;
  const brandTheme = getSubscriptionVisualTheme({
    name: sub.name,
    merchant: sub.merchant,
    categoryName: sub.category?.name,
    websiteUrl: sub.website_url,
  });
  const subCurrency = sub.currency || preferredCurrency || "INR";

  return {
    days,
    isOverdue,
    isLapsed,
    isDueSoon,
    isPaused,
    isInactive,
    shouldRenewOnResume,
    brandTheme,
    subCurrency,
  };
}

function SubscriptionStatusBadge({
  status,
  state,
  compact = false,
  showDesktopPausedIcon = false,
}: {
  status: Subscription["status"];
  state: ReturnType<typeof getSubscriptionRowState>;
  compact?: boolean;
  showDesktopPausedIcon?: boolean;
}) {
  const { days, isOverdue, isLapsed, isDueSoon, isPaused, isInactive } = state;
  const sizeClass = compact
    ? "h-[18px] px-1.5 text-[9.5px] leading-none gap-0.5"
    : "h-6.5 px-2.5 text-[10px] gap-1";
  const iconClass = compact ? "w-2.5 h-2.5 shrink-0" : "w-3 h-3 shrink-0";

  if (isPaused) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0",
          sizeClass
        )}
      >
        {showDesktopPausedIcon && <PauseCircle className={iconClass} />}
        Paused
      </span>
    );
  }

  if (isInactive) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-slate-100 text-slate-600 border border-slate-200 capitalize shrink-0",
          sizeClass
        )}
      >
        {status}
      </span>
    );
  }

  if (isLapsed && days !== null) {
    return (
      <span
        className={cn(
          "inline-flex items-center font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0",
          sizeClass
        )}
      >
        <Clock className={iconClass} />
        Lapsed &bull; {Math.abs(days)}d
      </span>
    );
  }

  if (isOverdue && days !== null) {
    return (
      <span
        className={cn(
          "inline-flex items-center font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-200 shrink-0",
          sizeClass
        )}
      >
        <AlertCircle className={iconClass} />
        {Math.abs(days)}d overdue
      </span>
    );
  }

  if (isDueSoon && days !== null) {
    return (
      <span
        className={cn(
          "inline-flex items-center font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0",
          sizeClass
        )}
      >
        <Clock className={iconClass} />
        {days === 0 ? "Due today" : `${days}d left`}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 shrink-0",
        sizeClass
      )}
    >
      Active
    </span>
  );
}

function EmptySubscriptionState({
  isFiltered,
  activeTabLabel,
  onResetFilters,
  onAddNew,
}: {
  isFiltered?: boolean;
  activeTabLabel: string;
  onResetFilters?: () => void;
  onAddNew?: () => void;
}) {
  return (
    <div className="bg-white rounded-[24px] border border-violet-100/90 shadow-[0_4px_24px_-6px_rgba(46,16,101,0.08)] p-8 sm:p-12 text-center space-y-4 animate-emi-loan-in select-none">
      <div className="w-16 h-16 rounded-2xl bg-violet-50 border border-violet-200/80 text-violet-700 flex items-center justify-center mx-auto">
        {isFiltered ? (
          <Search className="w-8 h-8 text-violet-600" />
        ) : (
          <NavSubscriptionsIcon.Outline className="w-8 h-8 text-violet-700" />
        )}
      </div>

      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-lg font-black text-[#1E1042]">
          {isFiltered
            ? "No Matching Subscriptions"
            : `No ${activeTabLabel} Found`}
        </h3>

        <p className="text-xs sm:text-sm font-medium text-violet-950/60">
          {isFiltered
            ? "No subscriptions match your search query or selected filters. Try another keyword or reset your filters."
            : "Track Netflix, Spotify, Google One, cloud storage, and recurring bills in one organized place."}
        </p>
      </div>

      {isFiltered ? (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 text-violet-800 border border-violet-200/80 text-xs font-extrabold cursor-pointer hover:bg-violet-100/70 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      ) : (
        onAddNew && (
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-violet text-white text-sm font-extrabold shadow-[0_8px_22px_-4px_rgba(124,58,237,0.45)] hover:opacity-95 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span>Add Subscription</span>
          </button>
        )
      )}
    </div>
  );
}

function SubscriptionActionMenu({
  sub,
  isLastRow,
  onClose,
  onViewDetails,
  onRecordPayment,
  onEdit,
  onStatusChange,
  onArchive,
  onDelete,
}: {
  sub: Subscription;
  isLastRow: boolean;
  onClose: () => void;
  onViewDetails: () => void;
  onRecordPayment: () => void;
  onEdit: () => void;
  onStatusChange: (action: "pause" | "resume" | "cancel") => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const isActive = sub.status === "active";
  const isPaused = sub.status === "paused";
  const isCancelledOrArchived =
    sub.status === "cancelled" || sub.status === "archived";

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "absolute right-0 z-50 w-52 bg-white rounded-2xl shadow-xl border border-violet-100 p-1.5 text-left space-y-0.5 animate-fade-in",
        isLastRow ? "bottom-full mb-1.5" : "top-full mt-1.5"
      )}
    >
      <button
        type="button"
        onClick={() => {
          onClose();
          onViewDetails();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[#1E1042] hover:bg-violet-50/70 transition-colors cursor-pointer text-left touch-manipulation"
      >
        <Eye className="w-4 h-4 text-[#6D28D9]" />
        <span>View Details</span>
      </button>

      {!isCancelledOrArchived && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onRecordPayment();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-black text-[#6D28D9] hover:bg-violet-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <Check className="w-4 h-4 text-[#6D28D9]" />
          <span>Mark Paid / Renewed</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          onClose();
          onEdit();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left touch-manipulation"
      >
        <Edit2 className="w-4 h-4 text-slate-400" />
        <span>Edit Subscription</span>
      </button>

      {isActive && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onStatusChange("pause");
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <PauseCircle className="w-4 h-4 text-amber-600" />
          <span>Pause Subscription</span>
        </button>
      )}

      {(isPaused || isCancelledOrArchived) && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onStatusChange("resume");
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[#6D28D9] hover:bg-violet-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <PlayCircle className="w-4 h-4 text-[#6D28D9]" />
          <span>Resume Active</span>
        </button>
      )}

      {!isCancelledOrArchived && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onStatusChange("cancel");
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <XCircle className="w-4 h-4 text-slate-400" />
          <span>Cancel Plan</span>
        </button>
      )}

      {sub.status !== "archived" && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onArchive();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left touch-manipulation"
        >
          <Archive className="w-4 h-4 text-slate-400" />
          <span>Archive</span>
        </button>
      )}

      <div className="my-0.5 border-t border-slate-100" />

      <button
        type="button"
        onClick={() => {
          onClose();
          onDelete();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left touch-manipulation"
      >
        <Trash2 className="w-4 h-4 text-rose-500" />
        <span>Delete</span>
      </button>
    </div>
  );
}

export default function SubscriptionsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { activeWorkspace, switchWorkspace, isWorkspaceReady } = useWorkspace();

  const [activeTab, setActiveTab] = useState<"active" | "paused" | "archived">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [cycleFilter, setCycleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [openFilterSection, setOpenFilterSection] = useState<
    "category" | "cycle" | "status" | null
  >(null);
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const [isDiscoveriesOpen, setIsDiscoveriesOpen] = useState(false);
  const [isDropzoneOpen, setIsDropzoneOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDesktopFilterOpen, setIsDesktopFilterOpen] = useState(false);
  const [isTabMenuOpen, setIsTabMenuOpen] = useState(false);
  const [activeActionMenuId, setActiveActionMenuId] = useState<number | null>(null);

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabMenuRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const scrollToolbarToTopOnMobile = () => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return;
    requestAnimationFrame(() => {
      toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  // Modals State
  const [selectedSubForPayment, setSelectedSubForPayment] = useState<Subscription | null>(null);
  const [subToDelete, setSubToDelete] = useState<Subscription | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [dismissedLapsedBanner, setDismissedLapsedBanner] = useState(false);
  const [isPausingLapsed, setIsPausingLapsed] = useState(false);

  const workspaceCacheKey = `${user?.id ?? "anon"}:${activeWorkspace.id}`;
  const initialCached = subWorkspaceCache.get(workspaceCacheKey) ?? null;

  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    initialCached?.subscriptions ?? []
  );
  const [dashboard, setDashboard] = useState<SubscriptionDashboardSummary | null>(
    initialCached?.dashboard ?? null
  );
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState<string | number | null>(
    initialCached ? activeWorkspace.id : null
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [subDiscoveries, setSubDiscoveries] = useState<DetectedEventRecord[]>([]);
  const [introFinished, setIntroFinished] = useState(false);

  const prevCacheKeyRef = useRef(workspaceCacheKey);
  const latestFetchSeqRef = useRef(0);
  const lastFetchAtRef = useRef<number>(0);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  const isWorkspaceTransitioning =
    loadedWorkspaceId !== null && loadedWorkspaceId !== activeWorkspace.id;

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

  useEffect(() => {
    const handleClickOutside = () => setActiveActionMenuId(null);
    if (activeActionMenuId !== null) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [activeActionMenuId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const familyParam = Number(params.get("familyId"));
    const shouldCreate = params.get("action") === "create";

    if (familyParam && !Number.isNaN(familyParam) && familyParam > 0) {
      switchWorkspace(familyParam, "subscription");
    }

    if (shouldCreate) {
      router.replace("/subscriptions/new");
      return;
    }

    if (familyParam) {
      window.history.replaceState({}, "", "/subscriptions");
    }
  }, [switchWorkspace, router]);

  useEffect(() => {
    if (prevCacheKeyRef.current !== workspaceCacheKey) {
      prevCacheKeyRef.current = workspaceCacheKey;
      const cached = subWorkspaceCache.get(workspaceCacheKey) ?? null;
      setIntroFinished(false);
      setSubscriptions(cached?.subscriptions ?? []);
      setDashboard(cached?.dashboard ?? null);
      setLoadedWorkspaceId(cached ? activeWorkspace.id : null);
      setIsLoading(!cached);
    }
  }, [workspaceCacheKey, activeWorkspace.id]);

  const loadSubscriptions = useCallback(
    async (isSilent = false) => {
      if (!isWorkspaceReady) return;

      const targetWorkspaceId = activeWorkspace.id;
      const targetWorkspaceType = activeWorkspace.type || "personal";
      const cacheKey = `${user?.id ?? "anon"}:${targetWorkspaceId}`;

      if (!isSilent && inFlightRef.current?.key === cacheKey) {
        return inFlightRef.current.promise;
      }

      const fetchSeq = ++latestFetchSeqRef.current;
      const hasCached = subWorkspaceCache.has(cacheKey);
      if (!isSilent && !hasCached) {
        setIsLoading(true);
      }

      const workspaceParam = {
        workspace_type: targetWorkspaceType,
        family_id: targetWorkspaceType === "family" ? targetWorkspaceId : undefined,
      };

      const promise = (async () => {
        try {
          void detectedEventService
            .getEvents({ status: "pending_review", suggested_module: "subscription" })
            .then((eventsRes) => {
              if (fetchSeq === latestFetchSeqRef.current && eventsRes) {
                setSubDiscoveries(eventsRes.events || []);
              }
            })
            .catch(() => null);

          const [dashRes, subsRes] = await Promise.all([
            subscriptionService.getDashboard(workspaceParam).catch(() => null),
            subscriptionService
              .getSubscriptions({ ...workspaceParam, status: "all" })
              .catch(() => null),
          ]);

          if (fetchSeq !== latestFetchSeqRef.current) return;

          const nextSubs = subsRes?.subscriptions ?? [];
          lastFetchAtRef.current = Date.now();
          subWorkspaceCache.set(cacheKey, {
            subscriptions: nextSubs,
            dashboard: dashRes,
          });
          setLoadedWorkspaceId(targetWorkspaceId);
          setSubscriptions(nextSubs);
          setDashboard(dashRes);
        } catch (err) {
          if (fetchSeq !== latestFetchSeqRef.current) return;
          if (!isSilent) {
            console.error("Failed to fetch subscriptions:", err);
          }
        } finally {
          if (inFlightRef.current?.key === cacheKey) {
            inFlightRef.current = null;
          }
          if (fetchSeq === latestFetchSeqRef.current) {
            setIsLoading(false);
          }
        }
      })();

      inFlightRef.current = { key: cacheKey, promise };
      return promise;
    },
    [isWorkspaceReady, activeWorkspace.id, activeWorkspace.type, user?.id]
  );

  useEffect(() => {
    if (!isWorkspaceReady) return;
    loadSubscriptions();
  }, [isWorkspaceReady, loadSubscriptions]);

  useEffect(() => {
    const handleRefresh = () => {
      if (Date.now() - lastFetchAtRef.current < 350) return;
      loadSubscriptions(true);
    };
    const handleFocusRefresh = () => {
      if (document.hidden) return;
      if (Date.now() - lastFetchAtRef.current >= 20_000) {
        loadSubscriptions(true);
      }
    };

    window.addEventListener("myvello:refresh_subscriptions", handleRefresh);
    window.addEventListener("myvello:smart-discoveries-updated", handleRefresh);
    window.addEventListener("focus", handleFocusRefresh);

    return () => {
      window.removeEventListener("myvello:refresh_subscriptions", handleRefresh);
      window.removeEventListener("myvello:smart-discoveries-updated", handleRefresh);
      window.removeEventListener("focus", handleFocusRefresh);
    };
  }, [loadSubscriptions]);

  const isInitialLoading =
    (isLoading && subscriptions.length === 0 && !dashboard) || isWorkspaceTransitioning;

  useEffect(() => {
    if (isInitialLoading || introFinished) return;
    const doneTimer = setTimeout(() => setIntroFinished(true), 780);
    return () => clearTimeout(doneTimer);
  }, [isInitialLoading, introFinished]);

  const safeSubscriptions = useMemo(
    () => (isWorkspaceTransitioning ? [] : subscriptions),
    [isWorkspaceTransitioning, subscriptions]
  );

  // Live workspace metrics synced with dashboard summary + active list (FX converted to vault currency)
  const vaultCurrency = (user?.preferred_currency || "INR").toUpperCase();
  const stats = useMemo(() => {
    const activeSubs = safeSubscriptions.filter((s) => s.status === "active");
    const calculatedMonthly = activeSubs.reduce(
      (sum, s) =>
        sum +
        (s.converted_monthly_equivalent ??
          s.monthly_equivalent ??
          computeMonthlyEquivalent(s.amount, s.billing_cycle, s.billing_interval)),
      0
    );
    const hasMultiCurrency = Boolean(
      dashboard?.has_multi_currency ||
        activeSubs.some((s) => (s.currency || vaultCurrency).toUpperCase() !== vaultCurrency)
    );

    const monthlySpend =
      dashboard?.monthly_spend ??
      dashboard?.metrics?.monthly_recurring_spend ??
      Math.round(calculatedMonthly);
    const annualSpend =
      dashboard?.annual_spend ??
      dashboard?.metrics?.annual_recurring_spend ??
      Math.round(calculatedMonthly * 12);
    const activeCount =
      dashboard?.active_count ??
      dashboard?.metrics?.active_count ??
      activeSubs.length;

    return {
      monthlySpend,
      annualSpend,
      activeCount,
      hasMultiCurrency,
    };
  }, [safeSubscriptions, dashboard, vaultCurrency]);

  const activeSubsCount = useMemo(
    () => safeSubscriptions.filter((s) => s.status === "active").length,
    [safeSubscriptions]
  );
  const pausedSubsCount = useMemo(
    () => safeSubscriptions.filter((s) => s.status === "paused").length,
    [safeSubscriptions]
  );
  const lapsedActiveSubs = useMemo(
    () =>
      safeSubscriptions.filter((s) =>
        isSubscriptionMissedCycleLapsed({
          status: s.status,
          nextPaymentDate: s.next_payment_date,
          billingCycle: s.billing_cycle,
          billingInterval: s.billing_interval,
          fallbackDays: s.days_until_due,
        })
      ),
    [safeSubscriptions]
  );
  const archivedSubsCount = useMemo(
    () =>
      safeSubscriptions.filter(
        (s) => s.status === "cancelled" || s.status === "archived"
      ).length,
    [safeSubscriptions]
  );

  // Dynamic category filter options
  const categoryFilterOptions = useMemo<DropdownOption[]>(() => {
    const names = Array.from(
      new Set(
        safeSubscriptions
          .map((s) => s.category?.name?.trim())
          .filter(Boolean) as string[]
      )
    ).sort((a, b) => a.localeCompare(b));

    return [
      {
        value: "All",
        label: "All Categories",
        icon: (
          <div className="w-4 h-4 rounded-[5px] bg-violet-50 flex items-center justify-center text-violet-600 shrink-0">
            <LucideLayers className="w-2.5 h-2.5" strokeWidth={2.2} />
          </div>
        ),
      },
      ...names.map((name) => ({
        value: name,
        label: name,
      })),
    ];
  }, [safeSubscriptions]);

  useEffect(() => {
    if (categoryFilter !== "All" && safeSubscriptions.length > 0) {
      const exists = safeSubscriptions.some(
        (s) => (s.category?.name || "").trim().toLowerCase() === categoryFilter.toLowerCase()
      );
      if (!exists) setCategoryFilter("All");
    }
  }, [safeSubscriptions, categoryFilter]);

  // Dynamic billing cycle filter options
  const cycleFilterOptions = useMemo<DropdownOption[]>(() => {
    const present = Array.from(
      new Set(safeSubscriptions.map((s) => s.billing_cycle).filter(Boolean))
    );
    return [
      { value: "All", label: "All Cycles" },
      ...present.map((cycle) => ({
        value: cycle,
        label: getBillingCycleLabel(cycle),
      })),
    ];
  }, [safeSubscriptions]);

  useEffect(() => {
    if (cycleFilter !== "All" && safeSubscriptions.length > 0) {
      const exists = safeSubscriptions.some((s) => s.billing_cycle === cycleFilter);
      if (!exists) setCycleFilter("All");
    }
  }, [safeSubscriptions, cycleFilter]);

  // Dynamic due status filter options
  const statusFilterOptions = useMemo<DropdownOption[]>(() => {
    const present = new Set<string>();
    safeSubscriptions.forEach((sub) => {
      if (sub.status !== "active") return;
      const days = computeSubscriptionDaysUntil(sub.next_payment_date, sub.days_until_due);
      if (days !== null && days < 0) present.add("Overdue");
      else if (days !== null && days <= 5) present.add("Due Soon");
      else present.add("Upcoming");
    });

    const opts = [
      {
        value: "Upcoming",
        label: "Upcoming",
        icon: <span className="w-2 h-2 rounded-full bg-violet-600 inline-block ring-2 ring-violet-500/20" />,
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
    ].filter((o) => present.has(o.value));

    return [
      {
        value: "All",
        label: "All Due Status",
        icon: <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />,
      },
      ...opts,
    ];
  }, [safeSubscriptions]);

  useEffect(() => {
    if (statusFilter !== "All" && safeSubscriptions.length > 0) {
      const exists = statusFilterOptions.some((opt) => opt.value === statusFilter);
      if (!exists) setStatusFilter("All");
    }
  }, [safeSubscriptions, statusFilter, statusFilterOptions]);

  const filteredSubscriptions = useMemo(() => {
    return safeSubscriptions
      .filter((sub) => {
        if (activeTab === "active" && sub.status !== "active") return false;
        if (activeTab === "paused" && sub.status !== "paused") return false;
        if (
          activeTab === "archived" &&
          sub.status !== "cancelled" &&
          sub.status !== "archived"
        ) {
          return false;
        }

        if (
          categoryFilter !== "All" &&
          (sub.category?.name || "").trim().toLowerCase() !== categoryFilter.toLowerCase()
        ) {
          return false;
        }

        if (cycleFilter !== "All" && sub.billing_cycle !== cycleFilter) {
          return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hit =
            sub.name.toLowerCase().includes(q) ||
            sub.merchant.toLowerCase().includes(q) ||
            (sub.category?.name || "").toLowerCase().includes(q) ||
            (sub.payment_method || "").toLowerCase().includes(q);
          if (!hit) return false;
        }

        if (statusFilter !== "All") {
          const days = computeSubscriptionDaysUntil(sub.next_payment_date, sub.days_until_due);
          const isOverdue = days !== null && days < 0;
          const isDueSoon = days !== null && days >= 0 && days <= 5;
          if (statusFilter === "Overdue" && !isOverdue) return false;
          if (statusFilter === "Due Soon" && !isDueSoon) return false;
          if (statusFilter === "Upcoming" && (isOverdue || isDueSoon)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const da = computeSubscriptionDaysUntil(a.next_payment_date, a.days_until_due) ?? 999;
        const db = computeSubscriptionDaysUntil(b.next_payment_date, b.days_until_due) ?? 999;
        return da - db;
      });
  }, [safeSubscriptions, activeTab, categoryFilter, cycleFilter, searchQuery, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "All" ||
    cycleFilter !== "All" ||
    statusFilter !== "All";

  const activeFiltersCount =
    (categoryFilter !== "All" ? 1 : 0) +
    (cycleFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery("");
    setCategoryFilter("All");
    setCycleFilter("All");
    setStatusFilter("All");
  };

  const refreshAfterMutation = useCallback(() => {
    // Service layer already emits coalesced targeted quickSync events; trigger single local refresh
    void loadSubscriptions(true);
  }, [loadSubscriptions]);

  const openAddModal = useCallback(() => {
    router.push("/subscriptions/new");
  }, [router]);

  const openEditModal = useCallback(
    (sub: Subscription) => {
      router.push(`/subscriptions/new?edit=${sub.id}`);
    },
    [router]
  );

  const openDetailPage = useCallback(
    (sub: Subscription) => {
      router.push(`/subscriptions/${sub.id}`);
    },
    [router]
  );

  const handleStatusChange = async (
    sub: Subscription,
    action: "pause" | "resume" | "cancel"
  ) => {
    try {
      if (action === "pause") await subscriptionService.pauseSubscription(sub.id);
      else if (action === "resume") await subscriptionService.resumeSubscription(sub.id);
      else await subscriptionService.cancelSubscription(sub.id);
      refreshAfterMutation();
    } catch (err) {
      console.error(`Failed to ${action} subscription:`, err);
    }
  };

  const handlePauseLapsedSubs = async () => {
    if (lapsedActiveSubs.length === 0 || isPausingLapsed) return;
    setIsPausingLapsed(true);
    try {
      await Promise.all(
        lapsedActiveSubs.map((sub) => subscriptionService.pauseSubscription(sub.id))
      );
      refreshAfterMutation();
    } catch (err) {
      console.error("Failed to pause lapsed subscriptions:", err);
    } finally {
      setIsPausingLapsed(false);
    }
  };

  const handleArchive = async (sub: Subscription) => {
    try {
      await subscriptionService.archiveSubscription(sub.id);
      refreshAfterMutation();
    } catch (err) {
      console.error("Failed to archive subscription:", err);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!subToDelete) return;
    setIsDeleting(true);
    try {
      await subscriptionService.deleteSubscription(subToDelete.id);
      setSubToDelete(null);
      refreshAfterMutation();
    } catch (err) {
      console.error("Failed to delete subscription:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditDiscovery = (event: DetectedEventRecord) => {
    const draft = buildSubscriptionDraftFromEvent(event.extracted_data, {
      discoveryId: event.id,
      source: event.source,
    });
    saveScannedSubscriptionDraft(draft);
    setIsDiscoveriesOpen(false);
    router.push("/subscriptions/new?from_scan=1");
  };

  const activeTabTitle =
    activeTab === "active"
      ? "Active Subscriptions"
      : activeTab === "paused"
      ? "Paused Subscriptions"
      : "Cancelled & Archived";

  const pendingSubDiscoveriesCount = useMemo(
    () =>
      subDiscoveries.filter((ev) => ev.suggested_module === "subscription").length,
    [subDiscoveries]
  );

  return (
    <DashboardLayout>
      {/* Mobile Sticky Hero Banner + Scrolling Subscription Management Sheet */}
      <div className="relative flex flex-col">
        {/* Mobile Full-Bleed Violet 3D Hero Carousel */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <SubscriptionHeroCarousel3D
            key={`mobile-sub-hero-${activeWorkspace.id}`}
            variant="mobile-hero"
            subscriptions={safeSubscriptions}
            onRecordPayment={(sub) => setSelectedSubForPayment(sub)}
            onAddNew={openAddModal}
            isLoading={isInitialLoading}
          />
        </div>

        {/* Scrolling Main Content Sheet */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Overlapping Liquid-Glass Action Orbs: Discoveries (Left) | Calendar & + Add (Right) */}
          <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-between gap-2.5 pointer-events-none">
            <button
              type="button"
              onClick={() => setIsDiscoveriesOpen(true)}
              aria-label="Open Smart Discoveries"
              className="pointer-events-auto relative w-11 h-11 rounded-full btn-liquid-glass-aurora text-white flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Sparkles className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(24,10,60,0.45)]" />
              {pendingSubDiscoveriesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 z-20 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center ring-2 ring-[#F3EFFC] shadow-xs">
                  {pendingSubDiscoveriesCount > 9 ? "9+" : pendingSubDiscoveriesCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsMobileCalendarOpen(true)}
                aria-label="Open Subscription Calendar"
                className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-indigo text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <Calendar className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(20,10,50,0.45)]" />
              </button>

              <Link
                href="/subscriptions/new"
                aria-label="Add New Subscription"
                className="pointer-events-auto w-14 h-14 rounded-full btn-liquid-glass-violet text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <Plus className="relative z-10 w-7 h-7 stroke-[2.65] drop-shadow-[0_1.5px_2.5px_rgba(32,8,70,0.45)]" />
              </Link>
            </div>
          </div>

          {/* Unified Main Viewport */}
          <div className="relative flex-1 bg-[#F3EFFC] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(46,16,101,0.24)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
            {/* Mobile-Only Top-Right Violet Wave starting flush below hero */}
            <TopRightFlowingWaves
              theme="violet"
              gradientPrefix="sub-mobile"
              className="lg:hidden top-0 right-0 z-0"
            />

            {/* Content Container */}
            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
                {/* Left Column: Heading, Stat Cards, Discoveries, Active Subscriptions */}
                <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 w-full">
                  {/* Page Heading + Desktop Active Workspace Pill */}
                  {isInitialLoading ? (
                    <div className="flex items-center gap-2.5 min-h-[32px] animate-pulse">
                      <div className="h-7 sm:h-8 w-56 rounded-lg bg-slate-200/80" />
                      <div className="hidden sm:block h-7 w-36 rounded-full bg-white/80 border border-violet-200/60" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 min-h-[32px] animate-emi-stat-in">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <h1 className="text-[22px] sm:text-2xl lg:text-[28px] font-black tracking-tight text-[#1E1042] truncate">
                          Subscription Management
                        </h1>
                        <span
                          className={cn(
                            "hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border shadow-2xs",
                            activeWorkspace.type === "personal"
                              ? "bg-violet-50 text-[#2E1065] border-violet-200/80"
                              : "bg-indigo-50 text-indigo-800 border-indigo-200/80"
                          )}
                          title="Current Active Workspace Filter"
                        >
                          <MemberAvatarStack
                            members={activeWorkspace.members_preview}
                            count={activeWorkspace.members_count}
                            type={activeWorkspace.type}
                            size="sm"
                            theme="violet"
                          />
                          <span>{activeWorkspace.name}</span>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Row 1: 3 Horizontal Stat Cards (Monthly Spend, Annual Projected, Active) */}
                  <SubscriptionStatCardRow
                    key={`sub-stats-${activeWorkspace.id}`}
                    stats={stats}
                    isLoading={isInitialLoading}
                  />

                  {/* Row 2 & 3: Standalone Active Subscriptions Section */}
                  <div className="pt-1 space-y-3">
                    {isInitialLoading ? (
                      <div className="flex items-center justify-between gap-2 animate-pulse">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-40 rounded-lg bg-slate-200/80" />
                          <div className="h-5 w-8 rounded-full bg-violet-100" />
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <div className="hidden sm:block w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                          <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                          <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                          <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                          <div className="hidden sm:block h-9 w-36 rounded-full bg-violet-200/70" />
                        </div>
                      </div>
                    ) : (
                      <div
                        ref={toolbarRef}
                        style={{ animationDelay: "55ms" }}
                        className="relative z-30 flex items-center justify-between gap-2 animate-emi-stat-in scroll-mt-3"
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <h2 className="text-[19px] sm:text-xl font-black text-[#1E1042] tracking-tight truncate">
                            {activeTabTitle}
                          </h2>
                          <span className="text-sm sm:text-base font-extrabold text-[#6D28D9] shrink-0">
                            ({filteredSubscriptions.length})
                          </span>
                          {activeTab === "active" && <QuotaRemainingBadge module="subscriptions" />}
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
                                "hidden sm:flex relative w-9 h-9 rounded-full border border-slate-200/90 bg-white hover:bg-violet-50 text-slate-600 hover:text-[#5B21B6] shadow-2xs items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                                (isDiscoveriesOpen || pendingSubDiscoveriesCount > 0) &&
                                  "bg-violet-50/90 text-[#6D28D9] border-violet-200"
                              )}
                            >
                              <Sparkles className="w-4 h-4" />
                              {pendingSubDiscoveriesCount > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                                  {pendingSubDiscoveriesCount > 9
                                    ? "9+"
                                    : pendingSubDiscoveriesCount}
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
                              aria-label="Search subscriptions"
                              aria-expanded={isSearchOpen}
                              className={cn(
                                "w-9 h-9 rounded-full border border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#5B21B6] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                                (isSearchOpen || searchQuery.trim() !== "") &&
                                  "bg-[#EAE2FB] text-[#3B0764] border-[#C4B5FD]"
                              )}
                            >
                              <Search className="w-4 h-4" />
                            </button>

                            {/* Filter Toggle */}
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
                              aria-label="Filter subscriptions"
                              className={cn(
                                "relative w-9 h-9 rounded-full border border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#5B21B6] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                                (isDesktopFilterOpen || activeFiltersCount > 0) &&
                                  "bg-[#EAE2FB] text-[#3B0764] border-[#C4B5FD]"
                              )}
                            >
                              <SlidersHorizontal className="w-4 h-4" />
                              {activeFiltersCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[9px] font-black flex items-center justify-center shadow-xs">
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
                                aria-label="Subscription tabs and view options"
                                aria-expanded={isTabMenuOpen}
                                className={cn(
                                  "w-9 h-9 rounded-full border border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#5B21B6] shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                                  isTabMenuOpen &&
                                    "bg-[#EAE2FB] text-[#3B0764] border-[#C4B5FD]"
                                )}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              <StatusMenuPortal
                                isOpen={isTabMenuOpen}
                                onClose={() => setIsTabMenuOpen(false)}
                                anchorRef={tabMenuRef}
                                theme="violet"
                                widthClass="w-60"
                              >
                                    <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6D5C99]">
                                      Subscription Status
                                    </div>

                                    {[
                                      {
                                        key: "active" as const,
                                        label: "Active Subscriptions",
                                        count: activeSubsCount,
                                        icon: Layers,
                                      },
                                      {
                                        key: "paused" as const,
                                        label: "Paused Plans",
                                        count: pausedSubsCount,
                                        icon: PauseCircle,
                                      },
                                      {
                                        key: "archived" as const,
                                        label: "Cancelled & Archived",
                                        count: archivedSubsCount,
                                        icon: Archive,
                                      },
                                    ].map((tab) => {
                                      const TabIcon = tab.icon;
                                      const selected = activeTab === tab.key;
                                      return (
                                        <button
                                          key={tab.key}
                                          type="button"
                                          onClick={() => {
                                            setActiveTab(tab.key);
                                            setIsTabMenuOpen(false);
                                          }}
                                          className={cn(
                                            "w-full px-3 py-2 text-left text-xs font-semibold rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer touch-manipulation",
                                            selected
                                              ? "bg-violet-50 text-[#4C1D95] font-bold"
                                              : "text-slate-800 hover:text-[#5B21B6] hover:bg-slate-50"
                                          )}
                                        >
                                          <div className="flex items-center gap-2">
                                            <TabIcon className="w-3.5 h-3.5" />
                                            <span>{tab.label}</span>
                                          </div>
                                          <span
                                            className={cn(
                                              "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                              selected
                                                ? "bg-[#7C3AED] text-white"
                                                : "bg-slate-100 text-slate-600"
                                            )}
                                          >
                                            {tab.count}
                                          </span>
                                        </button>
                                      );
                                    })}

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
                                              ? "bg-violet-50 text-[#5B21B6] border border-violet-200"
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
                                              ? "bg-violet-50 text-[#5B21B6] border border-violet-200"
                                              : "text-slate-600 hover:bg-slate-50"
                                          )}
                                        >
                                          <LayoutGrid className="w-3.5 h-3.5" />
                                          <span>Grid</span>
                                        </button>
                                      </div>
                                    </div>
                              </StatusMenuPortal>
                            </div>
                          </div>

                          {/* Desktop + Add Subscription Button */}
                          <Link
                            href="/subscriptions/new"
                            className="hidden sm:inline-flex h-9 px-4 rounded-full btn-gradient-violet text-white text-xs font-bold shadow-md shadow-violet-500/25 items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Add Subscription</span>
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Collapsible Pill Search Bar & Inline Filters (Strict mutual exclusivity) */}
                    {(isSearchOpen || isDesktopFilterOpen) && (
                      <div className="relative z-20 space-y-2.5 animate-emi-loan-in">
                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                          {isSearchOpen && (
                            <div className="flex items-center gap-2 flex-1 min-w-0 sm:min-w-[220px]">
                              <div className="relative flex-1 min-w-0">
                                <Search className="w-4 h-4 text-[#5B21B6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  ref={searchInputRef}
                                  type="text"
                                  inputMode="search"
                                  autoCapitalize="none"
                                  autoCorrect="off"
                                  spellCheck="false"
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  placeholder="Search subscriptions, merchants, or categories..."
                                  className="w-full h-10 pl-9.5 pr-9 text-sm sm:text-xs font-medium text-[#1E1042] bg-[#FDFAFF] border border-[#DDD0F8] rounded-full focus:outline-none focus:border-[#6D28D9] shadow-2xs transition-colors placeholder:text-[#6D5C99]"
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
                                    "absolute right-2 top-1/2 -translate-y-1/2 text-[#6D5C99] hover:text-[#1E1042] w-7 h-7 items-center justify-center rounded-full cursor-pointer touch-manipulation",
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
                                className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#F9F6FE] border border-[#DDD0F8] text-[#5B21B6] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {isDesktopFilterOpen && (
                            <div className="flex items-center gap-1.5 sm:flex-wrap w-full sm:w-auto">
                              <ScrollFadeRow
                                fadeSize={26}
                                className="flex items-center gap-1.5 flex-1 min-w-0 sm:overflow-visible sm:flex-none sm:flex-wrap"
                              >
                                <CustomDropdown
                                  value={categoryFilter}
                                  onChange={setCategoryFilter}
                                  options={categoryFilterOptions}
                                  theme="violet"
                                  portal
                                  className="shrink-0"
                                  triggerClassName="rounded-full border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#1E1042] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                                />
                                <CustomDropdown
                                  value={cycleFilter}
                                  onChange={setCycleFilter}
                                  options={cycleFilterOptions}
                                  theme="violet"
                                  portal
                                  className="shrink-0"
                                  triggerClassName="rounded-full border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#1E1042] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                                />
                                <CustomDropdown
                                  value={statusFilter}
                                  onChange={setStatusFilter}
                                  options={statusFilterOptions}
                                  theme="violet"
                                  portal
                                  className="shrink-0"
                                  triggerClassName="rounded-full border-[#DDD0F8] bg-[#F9F6FE] hover:bg-[#EAE2FB] text-[#1E1042] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs whitespace-nowrap"
                                />
                              </ScrollFadeRow>
                              {activeFiltersCount > 0 ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    aria-label="Reset filters"
                                    className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#EAE2FB] border border-[#C4B5FD] text-[#6D28D9] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="hidden sm:inline-flex h-10 items-center gap-1 px-3 rounded-full text-xs font-bold text-[#6D28D9] bg-[#EAE2FB] hover:bg-[#E6DCFA] border border-[#C4B5FD] shadow-2xs transition-colors cursor-pointer"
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
                                  className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#F9F6FE] border border-[#DDD0F8] text-[#5B21B6] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Subscriptions List / Grid */}
                    {isInitialLoading ? (
                      <SubscriptionListSkeleton />
                    ) : filteredSubscriptions.length === 0 ? (
                      <EmptySubscriptionState
                        isFiltered={hasActiveFilters}
                        activeTabLabel={activeTabTitle}
                        onResetFilters={resetAllFilters}
                        onAddNew={openAddModal}
                      />
                    ) : (
                      <>
                        {activeTab === "active" &&
                          !dismissedLapsedBanner &&
                          lapsedActiveSubs.length > 0 && (
                            <div className="bg-white/95 rounded-[16px] px-3.5 py-2.5 border border-amber-200/80 shadow-[0_4px_16px_-6px_rgba(217,119,6,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-emi-stat-in">
                              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
                                  <Clock className="w-3.5 h-3.5" />
                                </div>
                                <p className="text-[11.5px] sm:text-xs font-semibold text-slate-700 leading-snug">
                                  {lapsedActiveSubs.length === 1 ? (
                                    <>
                                      <span className="font-bold text-[#1E1042]">
                                        {lapsedActiveSubs[0].name}
                                      </span>{" "}
                                      missed a full billing cycle — renew from today&apos;s date or pause if not in use.
                                    </>
                                  ) : (
                                    <>
                                      <span className="font-bold text-[#1E1042]">
                                        {lapsedActiveSubs.length} plans
                                      </span>{" "}
                                      missed a full billing cycle — renew from payment date or pause unused plans.
                                    </>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 pl-9 sm:pl-0">
                                {lapsedActiveSubs.length === 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedSubForPayment(lapsedActiveSubs[0])}
                                    className="h-7 px-3 rounded-full btn-gradient-violet text-white text-[11px] font-bold cursor-pointer active:scale-95 transition-all touch-manipulation whitespace-nowrap"
                                  >
                                    Renew Now
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isPausingLapsed}
                                  onClick={handlePauseLapsedSubs}
                                  className="h-7 px-3 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold cursor-pointer active:scale-95 transition-all touch-manipulation whitespace-nowrap disabled:opacity-60"
                                >
                                  {isPausingLapsed
                                    ? "Pausing..."
                                    : lapsedActiveSubs.length > 1
                                    ? "Pause Unused"
                                    : "Pause Plan"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDismissedLapsedBanner(true)}
                                  aria-label="Dismiss lapsed reminder"
                                  className="w-6.5 h-6.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}

                        {/* Desktop Grid View */}
                        {viewMode === "grid" && (
                          <div
                            key={`subs-grid-${activeWorkspace.id}`}
                            className="hidden sm:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5"
                          >
                            {filteredSubscriptions.map((sub, index) => {
                              const rowState = getSubscriptionRowState(
                                sub,
                                user?.preferred_currency
                              );
                              const {
                                isInactive,
                                shouldRenewOnResume,
                                brandTheme,
                                subCurrency,
                              } = rowState;
                              const animateCard = !introFinished && index < 6;

                              return (
                                <div
                                  key={sub.id}
                                  onClick={() => openDetailPage(sub)}
                                  style={
                                    animateCard
                                      ? { animationDelay: `${index * 55}ms` }
                                      : undefined
                                  }
                                  className={cn(
                                    "bg-white rounded-[18px] p-4 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.07)] border border-slate-200/75 space-y-3.5 hover:border-violet-200 hover:shadow-lg transition-all cursor-pointer group",
                                    animateCard && "animate-emi-loan-in"
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div
                                        style={{ background: brandTheme.heroGradient }}
                                        className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                                      >
                                        <SubscriptionLogo
                                          name={sub.name}
                                          merchant={sub.merchant}
                                          logoUrl={sub.logo_url}
                                          websiteUrl={sub.website_url}
                                          categoryName={sub.category?.name}
                                          size="sm"
                                        />
                                      </div>

                                      <div className="min-w-0">
                                        <span className="font-black text-[#1E1042] group-hover:text-[#6D28D9] transition-colors block text-sm truncate">
                                          {sub.name}
                                        </span>
                                        <span className="text-[11px] font-medium text-slate-400 mt-0.5 block truncate">
                                          {sub.category?.name || brandTheme.shortLabel}
                                          {sub.merchant &&
                                          sub.merchant.toLowerCase() !== sub.name.toLowerCase()
                                            ? ` • ${sub.merchant}`
                                            : ""}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                      <span
                                        suppressHydrationWarning
                                        className="text-sm font-black text-[#1E1042] block"
                                      >
                                        {formatCurrency(sub.amount, subCurrency)}
                                      </span>
                                      <span className="text-[10px] font-medium text-slate-400 block">
                                        {getBillingCycleLabel(sub.billing_cycle, true)}
                                      </span>
                                      {sub.source === "myvello_billing" &&
                                        (sub.payment_method || "")
                                          .toLowerCase()
                                          .includes("admin") && (
                                          <span className="inline-flex items-center px-1.5 py-[2px] mt-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/90 text-[8.5px] font-extrabold leading-none">
                                            Admin Promo
                                          </span>
                                        )}
                                      {subCurrency.toUpperCase() !== vaultCurrency &&
                                        sub.converted_amount != null && (
                                          <span
                                            suppressHydrationWarning
                                            className="text-[10px] font-semibold text-violet-600/80 block"
                                          >
                                            ≈{" "}
                                            {formatCurrency(
                                              Math.round(sub.converted_amount),
                                              sub.converted_currency || vaultCurrency
                                            )}
                                          </span>
                                        )}
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <span className="text-slate-500 font-medium inline-flex items-center gap-1">
                                      <Calendar className="w-3.5 h-3.5 text-violet-500" />
                                      <span>
                                        {formatSubscriptionDate(sub.next_payment_date)}
                                      </span>
                                    </span>

                                    <SubscriptionStatusBadge
                                      status={sub.status}
                                      state={rowState}
                                    />
                                  </div>

                                  <div className="pt-1 flex items-center gap-2">
                                    {shouldRenewOnResume ? (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedSubForPayment(sub);
                                        }}
                                        className="flex-1 h-9 rounded-full btn-gradient-violet text-white text-xs font-black shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                                      >
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        <span>Renew &amp; Resume</span>
                                      </button>
                                    ) : isInactive ? (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleStatusChange(sub, "resume");
                                        }}
                                        className="flex-1 h-9 rounded-full btn-gradient-violet text-white text-xs font-black shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                                      >
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        <span>Resume</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedSubForPayment(sub);
                                        }}
                                        className="flex-1 h-9 rounded-full btn-gradient-violet text-white text-xs font-black shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Mark Paid</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openEditModal(sub);
                                      }}
                                      className="h-9 px-3 rounded-full border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold bg-white hover:bg-slate-50 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Edit</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Unified Responsive Subscription List Cards */}
                        <div
                          key={`subs-list-${activeWorkspace.id}`}
                          className={cn(
                            "space-y-2.5 sm:space-y-3",
                            viewMode === "grid" && "sm:hidden"
                          )}
                        >
                          {filteredSubscriptions.map((sub, index) => {
                            const isActionOpen = activeActionMenuId === sub.id;
                            const isLastRow = index >= filteredSubscriptions.length - 1;
                            const rowState = getSubscriptionRowState(
                              sub,
                              user?.preferred_currency
                            );
                            const {
                              days,
                              isPaused,
                              isInactive,
                              shouldRenewOnResume,
                              brandTheme,
                              subCurrency,
                            } = rowState;
                            const animateCard = !introFinished && index < 6;

                            return (
                              <div
                                key={sub.id}
                                onClick={() => openDetailPage(sub)}
                                style={
                                  animateCard
                                    ? { animationDelay: `${index * 55}ms` }
                                    : undefined
                                }
                                className={cn(
                                  "bg-white rounded-[18px] px-3.5 py-2.5 sm:px-4 sm:py-3.5 border border-slate-200/75 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.07)] hover:border-violet-200 hover:shadow-[0_8px_24px_-6px_rgba(46,16,101,0.11)] transition-all cursor-pointer group active:scale-[0.995] touch-manipulation relative",
                                  animateCard && "animate-emi-loan-in",
                                  isActionOpen && "z-20"
                                )}
                              >
                                {/* Compact 2-Row Mobile Card Layout (sm:hidden) */}
                                <div className="sm:hidden">
                                  {/* Row 1: Logo + Name/Status + Category | Days Ring + Menu */}
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <SubscriptionLogo
                                        name={sub.name}
                                        merchant={sub.merchant}
                                        logoUrl={sub.logo_url}
                                        websiteUrl={sub.website_url}
                                        categoryName={sub.category?.name}
                                        size="md"
                                      />

                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className="font-bold text-[#1E1042] text-[14px] leading-tight truncate group-hover:text-[#6D28D9] transition-colors">
                                            {sub.name}
                                          </span>

                                          <SubscriptionStatusBadge
                                            status={sub.status}
                                            state={rowState}
                                            compact
                                          />
                                        </div>

                                        <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
                                          <p className="text-[11px] font-medium text-slate-400 truncate">
                                            {sub.category?.name || brandTheme.shortLabel}
                                          </p>
                                          {sub.ownership_type === "family_shared" && (
                                            <span className="text-[9px] font-bold px-1.5 py-[1px] rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 shrink-0 leading-none">
                                              Shared
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <SubscriptionDaysRing
                                        nextPaymentDate={sub.next_payment_date}
                                        billingCycle={sub.billing_cycle}
                                        billingInterval={sub.billing_interval}
                                        fallbackDays={days}
                                        status={sub.status}
                                      />

                                      <div className="relative shrink-0">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveActionMenuId(isActionOpen ? null : sub.id);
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
                                          <SubscriptionActionMenu
                                            sub={sub}
                                            isLastRow={false}
                                            onClose={() => setActiveActionMenuId(null)}
                                            onViewDetails={() => openDetailPage(sub)}
                                            onRecordPayment={() => setSelectedSubForPayment(sub)}
                                            onEdit={() => openEditModal(sub)}
                                            onStatusChange={(action) =>
                                              handleStatusChange(sub, action)
                                            }
                                            onArchive={() => handleArchive(sub)}
                                            onDelete={() => setSubToDelete(sub)}
                                          />
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Row 2: Price + Due Date (Left) & Mark as Paid CTA (Right) */}
                                  <div className="mt-2 pt-2 border-t border-slate-100/90 flex items-center justify-between gap-2.5">
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex items-baseline gap-1 min-w-0 flex-wrap leading-none">
                                        <span
                                          suppressHydrationWarning
                                          className="font-black text-[#1E1042] text-[15px] tracking-tight leading-none"
                                        >
                                          {formatCurrency(sub.amount, subCurrency)}
                                        </span>
                                        <span className="text-[10.5px] font-medium text-slate-400 leading-none">
                                          {getBillingCycleLabel(sub.billing_cycle, true)}
                                        </span>
                                        {sub.source === "myvello_billing" &&
                                          (sub.payment_method || "")
                                            .toLowerCase()
                                            .includes("admin") && (
                                            <span className="inline-flex items-center px-1.5 py-[2px] rounded-full bg-amber-50 text-amber-700 border border-amber-200/90 text-[8.5px] font-extrabold leading-none whitespace-nowrap">
                                              Admin Promo
                                            </span>
                                          )}
                                        {subCurrency.toUpperCase() !== vaultCurrency &&
                                          sub.converted_amount != null && (
                                            <span
                                              suppressHydrationWarning
                                              className="text-[10px] font-semibold text-violet-600/80 whitespace-nowrap leading-none"
                                            >
                                              (≈{" "}
                                              {formatCurrency(
                                                Math.round(sub.converted_amount),
                                                sub.converted_currency || vaultCurrency
                                              )}
                                              )
                                            </span>
                                          )}
                                      </div>

                                      <div className="flex items-center gap-1 text-[10.5px] font-medium text-slate-500 leading-tight">
                                        <Calendar className="w-3 h-3 text-[#7C3AED] shrink-0" />
                                        <span className="whitespace-nowrap truncate">
                                          Due on {formatSubscriptionDate(sub.next_payment_date)}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="shrink-0">
                                      {isInactive ? (
                                        <Link
                                          href={`/subscriptions/${sub.id}`}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            className="h-8 px-3.5 rounded-full text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1 active:scale-95 touch-manipulation"
                                          >
                                            <span>Details</span>
                                            <ArrowUpRight className="w-3 h-3 text-slate-400" />
                                          </button>
                                        </Link>
                                      ) : isPaused ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (shouldRenewOnResume) {
                                              setSelectedSubForPayment(sub);
                                            } else {
                                              handleStatusChange(sub, "resume");
                                            }
                                          }}
                                          className="h-8 px-3.5 rounded-full text-[11px] font-extrabold text-white btn-gradient-violet transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                        >
                                          <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                                          <span>
                                            {shouldRenewOnResume ? "Renew & Resume" : "Resume"}
                                          </span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedSubForPayment(sub);
                                          }}
                                          className="h-8 px-3.5 rounded-full text-[11px] font-extrabold text-white btn-gradient-violet transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.3] shrink-0" />
                                          <span>Mark as Paid</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Desktop Horizontal List Layout (hidden sm:flex — Mirrors EMI Desktop Row) */}
                                <div className="hidden sm:flex items-center gap-4">
                                  {/* Original Brand Logo Tile */}
                                  <div
                                    style={{ background: brandTheme.heroGradient }}
                                    className="w-[84px] h-[64px] rounded-[14px] shrink-0 flex items-center justify-center group-hover:scale-[1.03] transition-transform duration-200"
                                  >
                                    <SubscriptionLogo
                                      name={sub.name}
                                      merchant={sub.merchant}
                                      logoUrl={sub.logo_url}
                                      websiteUrl={sub.website_url}
                                      categoryName={sub.category?.name}
                                      size="md"
                                    />
                                  </div>

                                  {/* Center Info Grid */}
                                  <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-4 items-center">
                                    <div className="lg:col-span-6 min-w-0 space-y-1">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="font-bold text-[#1E1042] text-sm leading-tight truncate group-hover:text-[#6D28D9] transition-colors">
                                          {sub.name}
                                        </span>
                                        {sub.ownership_type === "family_shared" && (
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 shrink-0">
                                            Shared
                                          </span>
                                        )}
                                      </div>

                                      <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 truncate">
                                        <span className="font-semibold text-slate-600 truncate">
                                          {sub.category?.name || brandTheme.shortLabel}
                                        </span>
                                        <span>•</span>
                                        <span>{getBillingCycleLabel(sub.billing_cycle)}</span>
                                      </div>

                                      {sub.source === "myvello_billing" && (
                                        <div className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-[3px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 max-w-full truncate">
                                          <span className="truncate">Auto-synced • Free slot</span>
                                        </div>
                                      )}

                                      {sub.payment_method && (
                                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-[3px] rounded-full bg-violet-50 text-[#5B21B6] border border-violet-200/70 max-w-full truncate">
                                          <CreditCard className="w-2.5 h-2.5 shrink-0" />
                                          <span className="truncate">
                                            {sub.payment_method}
                                            {sub.auto_renewal ? " • Auto-Renew" : ""}
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Center Due Date & Countdown Badges */}
                                    <div className="lg:col-span-6 min-w-0 flex items-center gap-2 flex-wrap">
                                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                        <Calendar className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                                        <span className="truncate">
                                          Due {formatSubscriptionDate(sub.next_payment_date)}
                                        </span>
                                      </div>

                                      <SubscriptionStatusBadge
                                        status={sub.status}
                                        state={rowState}
                                        showDesktopPausedIcon
                                      />
                                    </div>
                                  </div>

                                  {/* Desktop Right Column: Amount + Primary CTA + More Actions */}
                                  <div className="flex flex-col items-end justify-between gap-2 shrink-0 pl-2">
                                    <div className="text-right">
                                      <span
                                        suppressHydrationWarning
                                        className="font-black text-[#1E1042] text-[15px] block leading-tight"
                                      >
                                        {formatCurrency(sub.amount, subCurrency)}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-medium block">
                                        {getBillingCycleLabel(sub.billing_cycle, true)}
                                        {subCurrency.toUpperCase() !== vaultCurrency &&
                                        sub.converted_amount != null
                                          ? ` • ≈ ${formatCurrency(
                                              Math.round(sub.converted_amount),
                                              sub.converted_currency || vaultCurrency
                                            )}`
                                          : ""}
                                      </span>
                                      {sub.source === "myvello_billing" &&
                                        (sub.payment_method || "")
                                          .toLowerCase()
                                          .includes("admin") && (
                                          <span className="inline-flex items-center px-1.5 py-[2px] mt-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/90 text-[8.5px] font-extrabold leading-none">
                                            Admin Promo
                                          </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {isPaused || isInactive ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (shouldRenewOnResume) {
                                              setSelectedSubForPayment(sub);
                                            } else {
                                              handleStatusChange(sub, "resume");
                                            }
                                          }}
                                          className="h-8 px-3.5 rounded-full text-xs font-extrabold text-white btn-gradient-violet shadow-xs hover:shadow-violet-500/25 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                        >
                                          <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                                          <span>
                                            {shouldRenewOnResume ? "Renew & Resume" : "Resume"}
                                          </span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedSubForPayment(sub);
                                          }}
                                          className="h-8 px-3.5 rounded-full text-xs font-extrabold text-white btn-gradient-violet shadow-xs hover:shadow-violet-500/25 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation"
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.3] shrink-0" />
                                          <span>Mark Paid</span>
                                        </button>
                                      )}

                                      <SubscriptionDaysRing
                                        nextPaymentDate={sub.next_payment_date}
                                        billingCycle={sub.billing_cycle}
                                        billingInterval={sub.billing_interval}
                                        fallbackDays={days}
                                        status={sub.status}
                                      />

                                      <div className="relative inline-block text-left">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveActionMenuId(
                                              isActionOpen ? null : sub.id
                                            );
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
                                          <SubscriptionActionMenu
                                            sub={sub}
                                            isLastRow={isLastRow}
                                            onClose={() => setActiveActionMenuId(null)}
                                            onViewDetails={() => openDetailPage(sub)}
                                            onRecordPayment={() =>
                                              setSelectedSubForPayment(sub)
                                            }
                                            onEdit={() => openEditModal(sub)}
                                            onStatusChange={(action) =>
                                              handleStatusChange(sub, action)
                                            }
                                            onArchive={() => handleArchive(sub)}
                                            onDelete={() => setSubToDelete(sub)}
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

                {/* Right Column (Desktop Only): 3D Next Renewal Carousel & Mini Calendar */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  <SubscriptionHeroCarousel3D
                    key={`desktop-sub-hero-${activeWorkspace.id}`}
                    variant="desktop-widget"
                    subscriptions={safeSubscriptions}
                    onRecordPayment={(sub) => setSelectedSubForPayment(sub)}
                    onAddNew={openAddModal}
                    isLoading={isInitialLoading}
                  />
                  <MiniSubscriptionCalendar
                    key={`sub-cal-${activeWorkspace.id}`}
                    isExternalLoading={isInitialLoading}
                    onSelectSubscriptionId={(subId) => {
                      const target = safeSubscriptions.find((s) => s.id === subId);
                      if (target) setSelectedSubForPayment(target);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Mobile-Only Bottom-Left Violet Wave seamlessly blended inside sheet */}
            <BottomLeftFlowingWaves
              theme="violet"
              gradientPrefix="sub-mobile"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet Calendar */}
      {isMobileCalendarOpen &&
        mounted &&
        createPortal(
          <div
            onClick={() => setIsMobileCalendarOpen(false)}
            role="dialog"
            aria-modal="true"
            data-scroll-lock="true"
            aria-labelledby="mobile-sub-calendar-title"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none overscroll-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[#F3EFFC] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-violet-200/80 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter overscroll-contain"
            >
              <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
                <div className="w-10 h-1 bg-violet-950/15 rounded-full mx-auto mb-3 sm:hidden" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      id="mobile-sub-calendar-title"
                      className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#1E1042] leading-tight"
                    >
                      Renewal Calendar
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      Track upcoming renewal dates and recurring bills.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMobileCalendarOpen(false)}
                    className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#1E1042] hover:text-violet-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.16)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                    aria-label="Close Renewal Calendar"
                  >
                    <X className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
                <MiniSubscriptionCalendar
                  key={`mobile-sub-cal-${activeWorkspace.id}`}
                  onSelectSubscriptionId={(subId) => {
                    setIsMobileCalendarOpen(false);
                    const target = safeSubscriptions.find((s) => s.id === subId);
                    if (target) setSelectedSubForPayment(target);
                  }}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Bottom Sheet Filters Tray */}
      {isMobileFilterOpen &&
        mounted &&
        createPortal(
          <div
            onClick={closeMobileFilters}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-sub-filters-title"
            className="fixed inset-0 z-[100] flex items-end sm:hidden bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full bg-[#F3EFFC] rounded-t-[28px] border-t border-violet-200/80 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] animate-sheet-up"
            >
              <div className="px-4 pt-2.5 pb-3 shrink-0">
                <div className="w-10 h-1 bg-violet-950/15 rounded-full mx-auto mb-3" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      id="mobile-sub-filters-title"
                      className="text-[20px] font-black tracking-tight text-[#1E1042] leading-tight"
                    >
                      Filters &amp; Refinements
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      Filter plans by category, billing cycle, or due status.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeMobileFilters}
                    className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#1E1042] hover:text-violet-700 border border-white/90 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.16)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                    aria-label="Close filters"
                  >
                    <X className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 pb-3">
                <div className="bg-white rounded-[22px] border border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)] divide-y divide-slate-100 px-4 animate-emi-loan-in">
                  {[
                    {
                      key: "category" as const,
                      label: "Category",
                      value: categoryFilter,
                      onChange: setCategoryFilter,
                      options: categoryFilterOptions,
                    },
                    {
                      key: "cycle" as const,
                      label: "Billing Cycle",
                      value: cycleFilter,
                      onChange: setCycleFilter,
                      options: cycleFilterOptions,
                    },
                    {
                      key: "status" as const,
                      label: "Due Status",
                      value: statusFilter,
                      onChange: setStatusFilter,
                      options: statusFilterOptions,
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
                              <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] shrink-0" />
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
                                isFiltered ? "text-[#5B21B6]" : "text-[#1E1042]"
                              )}
                            >
                              {selectedOption?.label || section.value}
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                                isSectionOpen && "rotate-180 text-[#5B21B6]"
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
                                      ? "bg-[#EFEAFE] border-[#C4B5FD] text-[#1E1042] shadow-2xs"
                                      : "bg-[#FAF8FF] hover:bg-violet-50/70 border-slate-200/80 text-slate-600"
                                  )}
                                >
                                  {opt.icon && (
                                    <span className="shrink-0 flex items-center">
                                      {opt.icon}
                                    </span>
                                  )}
                                  <span>{opt.label}</span>
                                  {isSelected && (
                                    <Check className="w-3 h-3 text-[#7C3AED] stroke-[2.6] shrink-0" />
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

              <div className="px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] flex items-center gap-2.5 shrink-0">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      closeMobileFilters();
                    }}
                    className="h-11.5 px-5 rounded-full border border-violet-200/80 bg-white text-[#1E1042] text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeMobileFilters}
                  className="flex-1 min-h-[46px] h-11.5 rounded-full btn-gradient-violet text-white text-xs sm:text-sm font-bold shadow-lg shadow-violet-600/25 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 touch-manipulation"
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

      {/* Delete Confirmation Modal */}
      {subToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
          onClick={() => !isDeleting && setSubToDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-slate-200/90 shadow-2xl max-w-sm sm:max-w-md w-full p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-2 mb-2 sm:hidden" />

            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mx-auto shadow-2xs">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5 pb-1">
              <h3 className="text-base sm:text-lg font-black text-[#1E1042]">
                Delete Subscription?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                Are you sure you want to permanently remove{" "}
                <strong className="text-slate-900 font-bold">{subToDelete.name}</strong>?
                This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSubToDelete(null)}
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
                {isDeleting ? "Deleting..." : "Yes, Delete Subscription"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Renewal / Payment Modal */}
      <RecordSubscriptionPaymentModal
        isOpen={Boolean(selectedSubForPayment)}
        onClose={() => setSelectedSubForPayment(null)}
        onSuccess={refreshAfterMutation}
        subscription={selectedSubForPayment}
      />

      {/* Smart Discoveries Bottom Sheet (Mobile) / Centered Modal (Desktop) */}
      <SmartDiscoveriesQueryTrigger onOpen={() => setIsDiscoveriesOpen(true)} />
      <SubscriptionDiscoveriesSheet
        isOpen={isDiscoveriesOpen}
        onClose={() => setIsDiscoveriesOpen(false)}
        events={subDiscoveries}
        onRefresh={() => loadSubscriptions(true)}
        onOpenScanModal={() => setIsDropzoneOpen(true)}
        onEditDiscovery={handleEditDiscovery}
        onApprovalSuccess={refreshAfterMutation}
      />

      {/* On-Device Receipt / SMS Dropzone Scanner (Violet Theme) */}
      <ReceiptDropzoneModal
        isOpen={isDropzoneOpen}
        onClose={() => setIsDropzoneOpen(false)}
        onSuccess={() => {
          refreshAfterMutation();
          setIsDiscoveriesOpen(true);
        }}
        theme="violet"
      />
    </DashboardLayout>
  );
}
