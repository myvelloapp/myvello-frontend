"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  NavDocumentsIcon,
  NavEmiIcon,
  NavGarageIcon,
  NavSubscriptionsIcon,
} from "@/components/icons/NavIcons";
import {
  AlertCircle,
  Check,
  Link as LinkIcon,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  familyService,
  FamilySummary,
  IncomingInvitationItem,
} from "@/services/familyService";
import { listenQuickSync, shouldRefetchOnFocus } from "@/lib/quickSync";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { BackButton } from "@/components/common/BackButton";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import {
  GroupFeatureCards,
  GroupFilterTab,
} from "@/components/groups/GroupFeatureCards";
import {
  InviteMemberModal,
  JoinGroupModal,
} from "@/components/groups/CreateJoinGroupModals";
import { SwipeableGroupRow } from "@/components/groups/SwipeableGroupRow";
import { FamilyWorkspaceSkeleton } from "@/components/groups/FamilyWorkspaceSkeleton";
import {
  GROUP_FEATURE_CONFIG,
  GROUP_FEATURE_ORDER,
  GroupFeatureType,
  normalizeGroupFeatures,
} from "@/lib/groupFeatures";
import { formatCurrency } from "@/lib/formatters";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

type GroupSortMode = "updated" | "name" | "members" | "amount";

interface GroupFeatureRowItem {
  rowKey: string;
  family: FamilySummary;
  feature: GroupFeatureType;
  itemCount: number;
  metricAmount: number;
  currency: string;
}

function FamilyPageContent({ embedded = false }: { embedded?: boolean } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const {
    switchWorkspace,
    families: contextFamilies,
    refreshWorkspaces,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme,
  } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;
  const { showToast } = useToast();

  // Seed instantly from WorkspaceContext (zero skeleton flash on revisit!)
  const [families, setFamilies] = useState<FamilySummary[]>(contextFamilies);
  const [myInvitations, setMyInvitations] = useState<IncomingInvitationItem[]>([]);
  const [isLoading, setIsLoading] = useState(contextFamilies.length === 0);
  const [error, setError] = useState<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);

  // Filter / Search / Sort state
  const [activeFilter, setActiveFilter] = useState<GroupFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [sortMode, setSortMode] = useState<GroupSortMode>("updated");
  const [swipeDragX, setSwipeDragX] = useState(0);
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null);
  const [openRowKey, setOpenRowKey] = useState<string | null>(null);
  const swipeTabRefs = useRef<Partial<Record<GroupFilterTab, HTMLButtonElement | null>>>({});
  const toolbarRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    axis: "x" | "y" | null;
  } | null>(null);

  const orderedFilters = useMemo<GroupFilterTab[]>(
    () => ["all", ...GROUP_FEATURE_ORDER],
    []
  );

  const toggleMobileSearch = () => {
    setIsMobileSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        if (typeof window !== "undefined" && window.innerWidth < 640) {
          requestAnimationFrame(() => {
            toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
        setTimeout(() => mobileSearchInputRef.current?.focus({ preventScroll: true }), 140);
      } else {
        setSearchQuery("");
      }
      return next;
    });
  };

  const selectFilterWithDir = useCallback(
    (next: GroupFilterTab) => {
      if (next === activeFilter) return;
      const curIdx = orderedFilters.indexOf(activeFilter);
      const nextIdx = orderedFilters.indexOf(next);
      setOpenRowKey(null);
      setSwipeDir(nextIdx > curIdx ? "left" : "right");
      setActiveFilter(next);
    },
    [activeFilter, orderedFilters]
  );

  // Auto-center the active tab pill inside the horizontal ScrollFadeRow on mobile
  useEffect(() => {
    const el = swipeTabRefs.current[activeFilter];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeFilter]);

  // Clear directional slide class after animation completes
  useEffect(() => {
    if (!swipeDir) return;
    const t = window.setTimeout(() => setSwipeDir(null), 260);
    return () => window.clearTimeout(t);
  }, [swipeDir, activeFilter]);

  const handleListTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStateRef.current = { startX: t.clientX, startY: t.clientY, axis: null };
    setSwipeDragX(0);
  };

  const handleListTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchStateRef.current;
    if (!st || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;
    if (st.axis === null) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        st.axis = "x";
      } else if (Math.abs(dy) > 10) {
        st.axis = "y";
      }
    }
    if (st.axis === "x") {
      const idx = orderedFilters.indexOf(activeFilter);
      const atStart = idx === 0 && dx > 0;
      const atEnd = idx === orderedFilters.length - 1 && dx < 0;
      const resistance = atStart || atEnd ? 0.22 : 0.45;
      setSwipeDragX(Math.max(-28, Math.min(28, dx * resistance)));
    }
  };

  const handleListTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchStateRef.current;
    touchStateRef.current = null;
    setSwipeDragX(0);
    if (!st || st.axis !== "x") return;
    const t = e.changedTouches[0];
    const dx = t.clientX - st.startX;
    if (Math.abs(dx) < 46) return;
    const curIdx = orderedFilters.indexOf(activeFilter);
    if (dx < 0 && curIdx < orderedFilters.length - 1) {
      selectFilterWithDir(orderedFilters[curIdx + 1]);
    } else if (dx > 0 && curIdx > 0) {
      selectFilterWithDir(orderedFilters[curIdx - 1]);
    }
  };

  const handleListTouchCancel = () => {
    touchStateRef.current = null;
    setSwipeDragX(0);
  };

  // Warm theme tokens (replaces cold slate grays across all 5 themes)
  const themeDivider = pickTheme(
    "border-emerald-100/60",
    "border-violet-100/60",
    "border-amber-100/60",
    "border-[#F3DDE3]/60",
    "border-[#EAE3D7]/55"
  );
  const themeMuted = pickTheme(
    "text-[#5A7D6B]",
    "text-[#6B5B8A]",
    "text-[#8C6A4A]",
    "text-[#7E525E]",
    "text-[#786852]"
  );
  const themeSoftMuted = pickTheme(
    "text-[#7A9E8B]",
    "text-[#8F84A8]",
    "text-[#A8896A]",
    "text-[#A07A85]",
    "text-[#8C7A63]"
  );
  const themeInactiveTab = pickTheme(
    "bg-transparent border-transparent text-[#4A6B59] hover:bg-emerald-50/70 hover:text-[#02361B]",
    "bg-transparent border-transparent text-[#5F507D] hover:bg-violet-50/70 hover:text-[#1E1042]",
    "bg-transparent border-transparent text-[#7A5433] hover:bg-amber-50/70 hover:text-[#451A03]",
    "bg-transparent border-transparent text-[#6E404C] hover:bg-[#FCEEF1]/60 hover:text-[#4A0D1D]",
    "bg-transparent border-transparent text-[#695A47] hover:bg-[#F4F1EB] hover:text-[#141210]"
  );
  const themeInactiveBadge = pickTheme(
    "bg-[#EAF5EE] text-[#4A6B59]",
    "bg-[#F3EFFC] text-[#5F507D]",
    "bg-[#FDF3E3] text-[#7A5433]",
    "bg-[#F9EDF0] text-[#6E404C]",
    "bg-[#F3EFE8] text-[#695A47]"
  );

  // Modal states
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinInitialToken, setJoinInitialToken] = useState("");
  const [inviteTargetGroup, setInviteTargetGroup] = useState<{
    id: number;
    name: string;
    invite_code?: string;
  } | null>(null);

  // Invite actions state
  const [acceptingInviteId, setAcceptingInviteId] = useState<number | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<number | null>(null);

  const defaultCurrency = user?.preferred_currency || "INR";

  // Read URL deep-link parameters (?token=, ?code=, ?feature=, ?action=create)
  useEffect(() => {
    const tokenParam =
      searchParams.get("token") ||
      searchParams.get("accept_token") ||
      searchParams.get("code");
    if (tokenParam) {
      setJoinInitialToken(tokenParam);
      setIsJoinOpen(true);
    }

    const featureParam = searchParams.get("feature");
    const validFeature =
      featureParam === "emi" ||
      featureParam === "subscription" ||
      featureParam === "document" ||
      featureParam === "vehicle"
        ? featureParam
        : null;

    if (validFeature) {
      setActiveFilter(validFeature);
    }

    if (searchParams.get("action") === "create") {
      router.replace(validFeature ? `/family/new?feature=${validFeature}` : "/family/new");
    }
  }, [searchParams, router]);

  const isLoadingRef = useRef(false);
  const hasFamiliesRef = useRef(false);

  useEffect(() => {
    hasFamiliesRef.current = families.length > 0;
  }, [families.length]);

  const loadData = useCallback(async (isSilent = false) => {
    if (isLoadingRef.current && isSilent) return;
    isLoadingRef.current = true;
    if (!isSilent && !hasFamiliesRef.current) {
      setIsLoading(true);
    }

    try {
      const [familyList, incomingInvites] = await Promise.all([
        familyService.getFamilies(),
        familyService.getMyInvitations().catch(() => [] as IncomingInvitationItem[]),
      ]);
      setFamilies(familyList || []);
      setMyInvitations(incomingInvites || []);
      lastFetchAtRef.current = Date.now();
      setError(null);
    } catch {
      if (!isSilent && !hasFamiliesRef.current) {
        setError("Unable to load your groups. Please check your connection and retry.");
      }
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(contextFamilies.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadData]);

  useEffect(() => {
    const unsub = listenQuickSync(["family"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void loadData(true);
    });
    const handleFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadData(true);
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadData]);

  // Expand each group across its enabled features so multi-feature groups appear under every matching feature
  const allExpandedRows = useMemo<GroupFeatureRowItem[]>(() => {
    const rows: GroupFeatureRowItem[] = [];
    for (const family of families) {
      const enabled = normalizeGroupFeatures(family.features);
      for (const feature of enabled) {
        const itemCount =
          feature === "emi"
            ? family.emi_count ?? 0
            : feature === "subscription"
            ? family.subscription_count ?? 0
            : feature === "vehicle"
            ? family.vehicle_count ?? 0
            : family.document_count ?? 0;

        const metricAmount =
          feature === "emi"
            ? family.total_shared_debt ?? 0
            : feature === "subscription"
            ? family.total_monthly_cost ?? 0
            : feature === "vehicle"
            ? family.attention_vehicles_count ?? 0
            : 0;

        rows.push({
          rowKey: `${family.id}-${feature}`,
          family,
          feature,
          itemCount,
          metricAmount,
          currency: family.currency || defaultCurrency,
        });
      }
    }
    return rows;
  }, [families, defaultCurrency]);

  const featureCounts = useMemo<Record<GroupFeatureType, number>>(() => {
    const counts: Record<GroupFeatureType, number> = {
      emi: 0,
      subscription: 0,
      document: 0,
      vehicle: 0,
    };
    for (const row of allExpandedRows) {
      counts[row.feature] += 1;
    }
    return counts;
  }, [allExpandedRows]);

  const visibleRows = useMemo<GroupFeatureRowItem[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    if (activeFilter === "all") {
      // One unified row per group under "All Groups" (multi-module groups show mosaic icon + all badges)
      const unified = families.map<GroupFeatureRowItem>((family) => {
        const enabled = normalizeGroupFeatures(family.features);
        const primary = enabled[0];
        const itemCount =
          enabled.length === 1
            ? primary === "emi"
              ? family.emi_count ?? 0
              : primary === "subscription"
              ? family.subscription_count ?? 0
              : primary === "vehicle"
              ? family.vehicle_count ?? 0
              : family.document_count ?? 0
            : (family.emi_count ?? 0) +
              (family.subscription_count ?? 0) +
              (family.vehicle_count ?? 0) +
              (family.document_count ?? 0);
        const metricAmount =
          enabled.length === 1
            ? primary === "emi"
              ? family.total_shared_debt ?? 0
              : primary === "subscription"
              ? family.total_monthly_cost ?? 0
              : primary === "vehicle"
              ? family.attention_vehicles_count ?? 0
              : 0
            : (family.total_shared_debt ?? 0) + (family.total_monthly_cost ?? 0);
        return {
          rowKey: `all-${family.id}`,
          family,
          feature: primary,
          itemCount,
          metricAmount,
          currency: family.currency || defaultCurrency,
        };
      });

      const filtered = query
        ? unified.filter((row) => {
            const enabled = normalizeGroupFeatures(row.family.features);
            const badges = enabled
              .map((f) => `${GROUP_FEATURE_CONFIG[f].cardTitle} ${GROUP_FEATURE_CONFIG[f].rowBadgeLabel}`)
              .join(" ");
            return `${row.family.name} ${badges}`.toLowerCase().includes(query);
          })
        : unified;

      if (sortMode === "name") {
        return [...filtered].sort((a, b) => a.family.name.localeCompare(b.family.name));
      }
      if (sortMode === "members") {
        return [...filtered].sort((a, b) => (b.family.members_count || 0) - (a.family.members_count || 0));
      }
      if (sortMode === "amount") {
        return [...filtered].sort((a, b) => b.metricAmount - a.metricAmount);
      }
      return filtered;
    }

    const filtered = allExpandedRows.filter((row) => {
      if (row.feature !== activeFilter) return false;
      if (query) {
        const meta = GROUP_FEATURE_CONFIG[row.feature];
        const haystack = `${row.family.name} ${meta.cardTitle} ${meta.rowBadgeLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (sortMode === "name") {
      return [...filtered].sort((a, b) =>
        a.family.name.localeCompare(b.family.name)
      );
    }
    if (sortMode === "members") {
      return [...filtered].sort(
        (a, b) => (b.family.members_count || 0) - (a.family.members_count || 0)
      );
    }
    if (sortMode === "amount") {
      return [...filtered].sort((a, b) => b.metricAmount - a.metricAmount);
    }
    return filtered;
  }, [families, defaultCurrency, allExpandedRows, activeFilter, searchQuery, sortMode]);

  const handleOpenCreate = (featureOverride?: GroupFeatureType) => {
    const targetFeature =
      featureOverride ||
      (activeFilter !== "all"
        ? activeFilter
        : isSubscriptionTheme
        ? "subscription"
        : null);
    router.push(
      targetFeature ? `/family/new?feature=${targetFeature}` : "/family/new"
    );
  };

  const handleAcceptInvite = async (invitationId: number) => {
    setAcceptingInviteId(invitationId);
    try {
      const res = await familyService.acceptInvitationById(invitationId);
      setMyInvitations((prev) => prev.filter((i) => i.id !== invitationId));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }
      await refreshWorkspaces(true);
      if (res.family_id) {
        switchWorkspace(res.family_id, res.features?.[0]);
      }
      await loadData(true);
      showToast(
        res.family_name
          ? `Joined '${res.family_name}'!`
          : "Invitation accepted!"
      );
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      showToast(errorObj.response?.data?.message || "Failed to accept invitation.");
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleDeclineInvite = async (invitationId: number) => {
    setDecliningInviteId(invitationId);
    try {
      await familyService.declineInvitationById(invitationId);
      setMyInvitations((prev) => prev.filter((i) => i.id !== invitationId));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
      }
      showToast("Invitation declined.");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      showToast(errorObj.response?.data?.message || "Failed to decline invitation.");
    } finally {
      setDecliningInviteId(null);
    }
  };

  const totalMembersCount = useMemo(() => {
    const seenIds = new Set<number>();
    let fallbackTotal = 0;
    for (const f of families) {
      const preview = f.members_preview || [];
      if (preview.length > 0) {
        for (const m of preview) {
          if (typeof m.id === "number") seenIds.add(m.id);
        }
        if ((f.members_count || 0) > preview.length) {
          fallbackTotal += (f.members_count || 0) - preview.length;
        }
      } else {
        fallbackTotal += f.members_count || 0;
      }
    }
    return seenIds.size + fallbackTotal;
  }, [families]);

  const activeHeadingLabel =
    activeFilter === "all"
      ? "All Groups"
      : GROUP_FEATURE_CONFIG[activeFilter].desktopTabLabel;

  if (isLoading && families.length === 0 && !error) {
    if (embedded) {
      return (
        <div className="space-y-4">
          <FamilyWorkspaceSkeleton embedded />
        </div>
      );
    }
    return (
      <DashboardLayout>
        <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
          <div className="relative z-10 max-w-[1360px] mx-auto">
            <FamilyWorkspaceSkeleton />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const pageBody = (
    <div
      className={cn(
        "space-y-4 sm:space-y-5 select-none",
        !embedded &&
          "relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip min-h-dvh"
      )}
    >
      <div
        className={cn(
          "max-w-[1360px] mx-auto space-y-4 sm:space-y-5",
          !embedded && "relative z-10"
        )}
      >
        {/* 1. Top Navigation & Heading Bar (Matches Loan Details top bar on mobile) */}
        <div className="lg:hidden flex items-center justify-between gap-3 pb-3.5 sm:pb-3">
          {/* Left: Back button + Title matching EmiDetailTopBar exact sizing */}
          <div className="flex items-center gap-3 min-w-0">
            {!embedded && (
              <BackButton
                fallback={pickTheme("/emis", "/subscriptions", "/documents", "/vehicles", "/dashboard")}
              />
            )}

            <h1
              className={cn(
                "text-[15px] sm:text-lg font-black tracking-tight truncate",
                pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
              )}
            >
              My Groups
            </h1>
          </div>

          {/* Right: Create Group (+) + Join with Link + Hamburger Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenCreate()}
              aria-label="Create New Group"
              title="Create Group"
              className={cn(
                "w-10 h-10 rounded-[14px] text-white shadow-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                pickTheme(
                  "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20",
                  "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/25",
                  "bg-[#EA580C] hover:bg-[#C2410C] shadow-orange-600/25",
                  "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/25",
                  "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25"
                )
              )}
            >
              <Plus className="w-5 h-5 stroke-[2.4]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setJoinInitialToken("");
                setIsJoinOpen(true);
              }}
              aria-label="Join Group with Code"
              title="Join with Code"
              className={cn(
                "w-10 h-10 rounded-[14px] text-white shadow-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                pickTheme(
                  "bg-[#024D27] hover:bg-[#02361B] shadow-emerald-950/20",
                  "bg-[#2E1065] hover:bg-[#1E1042] shadow-violet-950/20",
                  "bg-[#7C2D12] hover:bg-[#451A03] shadow-orange-950/20",
                  "bg-[#4A0D1D] hover:bg-[#350814] shadow-[#4A0D1D]/25",
                  "bg-[#141210] hover:bg-[#292524] shadow-[#141210]/25"
                )
              )}
            >
              <LinkIcon className="w-4 h-4 stroke-[2.1]" />
            </button>
          </div>
        </div>

        {/* Desktop Heading & Action Bar */}
        <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-3">
          <div className="min-w-0">
            <h1
              className={cn(
                "text-3xl font-black tracking-tight leading-tight",
                pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
              )}
            >
              My Groups
            </h1>
          </div>

          {/* Desktop Action Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenCreate()}
              className={cn(
                "h-10 px-4 rounded-xl text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                pickTheme(
                  "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20",
                  "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/25",
                  "bg-[#EA580C] hover:bg-[#C2410C] shadow-orange-600/25",
                  "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/25",
                  "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25"
                )
              )}
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
              <span>Create Group</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setJoinInitialToken("");
                setIsJoinOpen(true);
              }}
              className={cn(
                "h-10 px-3.5 rounded-xl text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                pickTheme(
                  "bg-[#024D27] hover:bg-[#02361B] shadow-emerald-950/20",
                  "bg-[#2E1065] hover:bg-[#1E1042] shadow-violet-950/20",
                  "bg-[#7C2D12] hover:bg-[#451A03] shadow-orange-950/20",
                  "bg-[#4A0D1D] hover:bg-[#350814] shadow-[#4A0D1D]/25",
                  "bg-[#141210] hover:bg-[#292524] shadow-[#141210]/25"
                )
              )}
            >
              <LinkIcon className="w-3.5 h-3.5 text-white stroke-[2.1]" />
              <span>Join with Code</span>
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadData()}
              className="px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* 2. Top 4 Feature Category Cards (Horizontal Peek Swiper on Mobile / 4-Col Desktop Grid) */}
        <GroupFeatureCards
          counts={featureCounts}
          activeFilter={activeFilter}
          onSelectFeature={selectFilterWithDir}
        />

        {/* 3. Unified Outer Box containing Tab Bar + Sub-Header + Flat Swipeable Rows */}
        <div
          ref={toolbarRef}
          style={{ animationDelay: "110ms" }}
          className={cn(
            "scroll-mt-3 animate-emi-calendar-in bg-white rounded-[24px] border overflow-hidden",
            pickTheme(
              "border-emerald-100/65 shadow-[0_6px_24px_-10px_rgba(2,54,27,0.06)]",
              "border-violet-100/65 shadow-[0_6px_24px_-10px_rgba(46,16,101,0.06)]",
              "border-amber-100/65 shadow-[0_6px_24px_-10px_rgba(120,53,15,0.06)]",
              "border-[#F3DDE3]/65 shadow-[0_6px_24px_-10px_rgba(74,13,29,0.06)]",
              "border-[#EAE3D7]/55 shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)]"
            )
          )}
        >
          {/* Row 1 & 2: Uniform Tab Bar & Sub-Header */}
          <div>
            {/* Row 1: Standard Soft-Tinted Horizontal Tab Bar */}
            <ScrollFadeRow
              className={cn("border-b", themeDivider)}
              scrollClassName="px-3 sm:px-5 pt-3 pb-2.5"
            >
              <div
                role="tablist"
                aria-label="Filter groups by feature"
                className="flex items-center gap-1.5 w-max min-w-full sm:w-auto"
              >
                <button
                  ref={(el) => {
                    swipeTabRefs.current.all = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === "all"}
                  onClick={() => selectFilterWithDir("all")}
                  className={cn(
                    "px-2.5 sm:px-3 py-1.5 rounded-full text-[11.5px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                    activeFilter === "all"
                      ? pickTheme(
                          "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]/55 font-bold shadow-2xs",
                          "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA]/65 font-bold shadow-2xs",
                          "bg-[#FFF3EB] text-[#451A03] border-orange-200/55 font-bold shadow-2xs",
                          "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4]/60 font-bold shadow-2xs",
                          "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]/55 font-bold shadow-2xs"
                        )
                      : cn("font-semibold", themeInactiveTab)
                  )}
                >
                  <span className="sm:hidden">All</span>
                  <span className="hidden sm:inline">All Groups</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center tabular-nums",
                      activeFilter === "all"
                        ? pickTheme(
                            "bg-[#1C9E30] text-white",
                            "bg-[#6D28D9] text-white",
                            "bg-[#EA580C] text-white",
                            "bg-[#881337] text-white",
                            "bg-[#1C1917] text-amber-300"
                          )
                        : themeInactiveBadge
                    )}
                  >
                    {families.length}
                  </span>
                </button>

                {GROUP_FEATURE_ORDER.map((featureKey) => {
                  const meta = GROUP_FEATURE_CONFIG[featureKey];
                  const isActive = activeFilter === featureKey;
                  const count = featureCounts[featureKey] ?? 0;
                  const compactLabel =
                    featureKey === "vehicle"
                      ? "Garage"
                      : featureKey === "emi"
                      ? "EMI"
                      : featureKey === "subscription"
                      ? "Sub"
                      : "Doc";

                  return (
                    <button
                      key={featureKey}
                      ref={(el) => {
                        swipeTabRefs.current[featureKey] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => selectFilterWithDir(featureKey)}
                      className={cn(
                        "px-2.5 sm:px-3 py-1.5 rounded-full text-[11.5px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                        isActive
                          ? cn(meta.activeTabClass, "font-bold shadow-2xs")
                          : cn("font-semibold", themeInactiveTab)
                      )}
                    >
                      <span className="sm:hidden">{compactLabel}</span>
                      <span className="hidden sm:inline">{meta.desktopTabLabel}</span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center tabular-nums",
                          isActive
                            ? pickTheme(
                                "bg-white/90 text-[#02361B]",
                                "bg-white/90 text-[#1E1042]",
                                "bg-white/90 text-[#451A03]",
                                "bg-white/90 text-[#4A0D1D]",
                                "bg-white/90 text-[#141210]"
                              )
                            : themeInactiveBadge
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </ScrollFadeRow>

            {/* Row 2: Section Sub-Header + Search / Sort Controls */}
            <div className={cn("px-4 sm:px-5 py-2.5 border-b space-y-2.5", themeDivider)}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2
                    className={cn(
                      "text-[14px] sm:text-[15px] font-black tracking-tight truncate",
                      pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                    )}
                  >
                    {activeHeadingLabel}
                  </h2>
                  <span className={cn("text-[11px] font-semibold truncate tabular-nums", themeSoftMuted)}>
                    {visibleRows.length} {visibleRows.length === 1 ? "group" : "groups"} &bull; {totalMembersCount} {totalMembersCount === 1 ? "member" : "members"}
                  </span>
                </div>

                {/* Mobile / Tablet Search Icon Toggle */}
                <button
                  type="button"
                  onClick={toggleMobileSearch}
                  aria-label="Search groups"
                  className={cn(
                    "sm:hidden w-8 h-8 rounded-full border shrink-0 flex items-center justify-center transition-colors cursor-pointer",
                    isMobileSearchOpen || searchQuery
                      ? pickTheme(
                          "bg-emerald-50 border-emerald-300 text-emerald-800",
                          "bg-violet-50 border-violet-300 text-[#5B21B6]",
                          "bg-amber-50 border-amber-300 text-[#9A3412]",
                          "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]",
                          "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]"
                        )
                      : cn("bg-[#FAF9F7]", themeDivider, themeMuted)
                  )}
                >
                  {isMobileSearchOpen ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Desktop / Tablet Search Input + Sort Dropdown */}
                <div className="hidden sm:flex items-center gap-2 shrink-0">
                  <div className="relative">
                    <Search
                      className={cn(
                        "w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
                        themeSoftMuted
                      )}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search groups..."
                      className={cn(
                        "h-9 w-48 md:w-56 pl-8.5 pr-7 rounded-xl border bg-[#FAF9F7]/70 focus:bg-white text-xs font-semibold focus:outline-none focus:ring-2 transition-all",
                        themeDivider,
                        pickTheme(
                          "text-[#02361B] placeholder:text-[#7A9E8B] focus:ring-emerald-500/20 focus:border-emerald-400",
                          "text-[#1E1042] placeholder:text-[#8F84A8] focus:ring-violet-500/20 focus:border-violet-400",
                          "text-[#451A03] placeholder:text-[#A8896A] focus:ring-orange-500/20 focus:border-orange-400",
                          "text-[#4A0D1D] placeholder:text-[#A07A85] focus:ring-[#881337]/20 focus:border-[#ECCBD4]",
                          "text-[#141210] placeholder:text-[#8C7A63] focus:ring-amber-500/20 focus:border-[#D8D1C4]"
                        )
                      )}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className={cn(
                          "absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer",
                          themeMuted
                        )}
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <CustomDropdown
                    value={sortMode}
                    onChange={(val) => setSortMode(val as GroupSortMode)}
                    align="right"
                    options={[
                      { value: "updated", label: "Last Updated" },
                      { value: "name", label: "Name (A–Z)" },
                      { value: "members", label: "Most Members" },
                      { value: "amount", label: "Highest Total" },
                    ]}
                    triggerClassName="h-9 rounded-xl min-w-[138px]"
                    menuClassName="min-w-[165px]"
                  />
                </div>
              </div>

              {/* Mobile Expandable Search Input */}
              {isMobileSearchOpen && (
                <div className="sm:hidden relative animate-fade-in">
                  <Search
                    className={cn(
                      "w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
                      themeSoftMuted
                    )}
                  />
                  <input
                    ref={mobileSearchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeHeadingLabel.toLowerCase()}...`}
                    className={cn(
                      "w-full h-10 pl-9 pr-8 rounded-xl border bg-[#FAF9F7] text-[13px] font-semibold focus:outline-none focus:ring-2",
                      themeDivider,
                      pickTheme(
                        "text-[#02361B] placeholder:text-[#7A9E8B] focus:ring-emerald-500/20",
                        "text-[#1E1042] placeholder:text-[#8F84A8] focus:ring-violet-500/20",
                        "text-[#451A03] placeholder:text-[#A8896A] focus:ring-orange-500/20",
                        "text-[#4A0D1D] placeholder:text-[#A07A85] focus:ring-[#881337]/20",
                        "text-[#141210] placeholder:text-[#8C7A63] focus:ring-amber-500/20"
                      )
                    )}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className={cn("absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer", themeSoftMuted)}
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Incoming Invitations Strip (if user has pending invitations) */}
          {myInvitations.length > 0 && (
            <div
              className={cn(
                "px-4 sm:px-5 py-3 bg-gradient-to-r from-amber-50/90 to-white border-b border-amber-100 space-y-2.5 animate-emi-stat-in",
                pickTheme("via-emerald-50/40", "via-violet-50/40", "via-amber-50/40", "via-[#FCEEF1]/40", "via-[#F4F1EB]/50")
              )}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Pending Group Invitations ({myInvitations.length})</span>
              </div>

              <div className="space-y-2">
                {myInvitations.map((inv) => {
                  const invFeatures = normalizeGroupFeatures(inv.features);
                  const isAccepting = acceptingInviteId === inv.id;
                  const isDeclining = decliningInviteId === inv.id;
                  return (
                    <div
                      key={inv.id}
                      className="p-2.5 sm:p-3 rounded-xl bg-white border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              "text-xs sm:text-sm font-black truncate",
                              pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                            )}
                          >
                            {inv.family_name}
                          </span>
                          {invFeatures.map((feat) => (
                            <span
                              key={feat}
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[9.5px] font-bold border",
                                GROUP_FEATURE_CONFIG[feat].badgeClass
                              )}
                            >
                              {GROUP_FEATURE_CONFIG[feat].rowBadgeLabel}
                            </span>
                          ))}
                        </div>
                        <p className={cn("text-[11px] font-medium", themeMuted)}>
                          Invited by{" "}
                          <strong
                            className={pickTheme(
                              "text-[#02361B]",
                              "text-[#1E1042]",
                              "text-[#451A03]",
                              "text-[#4A0D1D]",
                              "text-[#141210]"
                            )}
                          >
                            {inv.invited_by_name}
                          </strong>{" "}
                          as <span className="capitalize">{inv.role}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isAccepting || isDeclining}
                          onClick={() => handleAcceptInvite(inv.id)}
                          className={cn(
                            "h-8 px-3 rounded-lg text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50",
                            pickTheme("btn-gradient-glow", "btn-gradient-violet", "btn-gradient-amber", "btn-gradient-maroon", "btn-gradient-obsidian")
                          )}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>{isAccepting ? "Joining..." : "Accept & Join"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isAccepting || isDeclining}
                          onClick={() => handleDeclineInvite(inv.id)}
                          className={cn(
                            "h-8 px-3 rounded-lg border hover:bg-[#FAF9F7] text-xs font-semibold cursor-pointer disabled:opacity-50",
                            themeDivider,
                            themeMuted
                          )}
                        >
                          {isDeclining ? "..." : "Decline"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Swipeable Flat Line-by-Line Group Rows (Left/Right swipe switches active category or reveals Invite/Open) */}
          <div
            onTouchStart={handleListTouchStart}
            onTouchMove={handleListTouchMove}
            onTouchEnd={handleListTouchEnd}
            onTouchCancel={handleListTouchCancel}
            className="touch-pan-y overflow-x-clip bg-white"
          >
            <div
              key={activeFilter}
              style={{
                transform: swipeDragX ? `translateX(${swipeDragX}px)` : undefined,
                transition: swipeDragX ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className={cn(swipeDir ? "animate-fade-in" : "")}
            >
              {visibleRows.length === 0 ? (
                <div className="py-12 px-6 bg-white text-center space-y-4">
                  <div
                    className={cn(
                      "w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto",
                      pickTheme(
                        "bg-emerald-50 border-emerald-100 text-emerald-700",
                        "bg-violet-50 border-violet-100 text-[#6D28D9]",
                        "bg-amber-50 border-amber-100 text-[#EA580C]",
                        "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]",
                        "bg-[#F4F1EB] border-[#E7E5E0] text-[#92400E]"
                      )
                    )}
                  >
                    <Users className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-sm mx-auto">
                    <h3
                      className={cn(
                        "text-base font-black",
                        pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                      )}
                    >
                      {searchQuery
                        ? "No matching groups"
                        : activeFilter === "all"
                        ? "No Groups Yet"
                        : `No ${GROUP_FEATURE_CONFIG[activeFilter].cardTitle} Yet`}
                    </h3>
                    <p className={cn("text-xs leading-relaxed", themeMuted)}>
                      {searchQuery
                        ? "Try clearing your search or switching to another group filter."
                        : activeFilter === "all"
                        ? "Create a dedicated group for shared EMIs, subscriptions, documents, or vehicles — or join one using an invite code."
                        : `Create your first ${GROUP_FEATURE_CONFIG[activeFilter].rowBadgeLabel} or enable it on an existing group.`}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2.5 pt-1">
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className={cn(
                          "h-9 px-4 rounded-xl border bg-white hover:bg-[#FAF9F7] text-xs font-bold cursor-pointer",
                          themeDivider,
                          themeMuted
                        )}
                      >
                        Clear Search
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenCreate()}
                          className={cn(
                            "h-9 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer",
                            pickTheme("btn-gradient-glow", "btn-gradient-violet", "btn-gradient-amber", "btn-gradient-maroon", "btn-gradient-obsidian")
                          )}
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Create Group</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setJoinInitialToken("");
                            setIsJoinOpen(true);
                          }}
                          className={cn(
                            "h-9 px-4 rounded-xl border bg-white hover:bg-[#FAF9F7] text-xs font-bold cursor-pointer",
                            themeDivider,
                            pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                          )}
                        >
                          Join with Code
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    "divide-y",
                    pickTheme(
                      "divide-emerald-100/60",
                      "divide-violet-100/60",
                      "divide-amber-100/60",
                      "divide-[#F5E4E8]",
                      "divide-[#EFE9DF]"
                    )
                  )}
                >
                  {visibleRows.map((row, idx) => {
                    const enabledFeatures = normalizeGroupFeatures(row.family.features);
                    const isUnifiedMulti =
                      activeFilter === "all" && enabledFeatures.length > 1;
                    const meta = GROUP_FEATURE_CONFIG[row.feature];
                    const canInvite = row.family.is_owner || row.family.my_role === "admin";
                    const featureTileColors: Record<GroupFeatureType, string> = {
                      emi: "bg-[#E9F9EF] text-[#0B8F3B]",
                      subscription: "bg-[#F3EEFE] text-[#6D28D9]",
                      vehicle: "bg-[#FCEEF1] text-[#881337]",
                      document: "bg-[#FFF6E2] text-[#EA580C]",
                    };
                    const featureBorderColors: Record<GroupFeatureType, string> = {
                      emi: "border-[#CBEFE0]/65",
                      subscription: "border-[#DFD2FB]/65",
                      vehicle: "border-[#F2CFD7]/65",
                      document: "border-[#FCE2B4]/65",
                    };
                    const FeatureIconMap: Record<GroupFeatureType, React.ComponentType<{ className?: string }>> = {
                      emi: NavEmiIcon.Outline,
                      subscription: NavSubscriptionsIcon.Outline,
                      vehicle: NavGarageIcon.Outline,
                      document: NavDocumentsIcon.Outline,
                    };
                    const renderMosaicTile = () => {
                      if (!isUnifiedMulti) {
                        const SingleIcon = FeatureIconMap[row.feature];
                        return (
                          <div
                            className={cn(
                              "w-[52px] h-[52px] rounded-[14px] border shrink-0 flex items-center justify-center",
                              featureTileColors[row.feature],
                              featureBorderColors[row.feature]
                            )}
                          >
                            <SingleIcon className="w-[22px] h-[22px]" />
                          </div>
                        );
                      }
                      const renderCell = (feat: GroupFeatureType, iconClass: string) => {
                        const Icon = FeatureIconMap[feat];
                        return (
                          <div
                            key={feat}
                            className={cn(
                              "flex items-center justify-center w-full h-full",
                              featureTileColors[feat]
                            )}
                          >
                            <Icon className={iconClass} />
                          </div>
                        );
                      };
                      const mosaicFrameClass =
                        "relative w-[52px] h-[52px] rounded-[14px] shrink-0 overflow-hidden bg-white";
                      const borderOverlay = (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-[#DCD3C4]"
                        />
                      );
                      if (enabledFeatures.length === 2) {
                        return (
                          <div className={mosaicFrameClass}>
                            <div className="w-full h-full grid grid-cols-2 gap-[1.5px] bg-white">
                              {renderCell(enabledFeatures[0], "w-[15.5px] h-[15.5px]")}
                              {renderCell(enabledFeatures[1], "w-[15.5px] h-[15.5px]")}
                            </div>
                            {borderOverlay}
                          </div>
                        );
                      }
                      if (enabledFeatures.length === 3) {
                        return (
                          <div className={mosaicFrameClass}>
                            <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[1.5px] bg-white">
                              {renderCell(enabledFeatures[0], "w-[13.5px] h-[13.5px]")}
                              {renderCell(enabledFeatures[1], "w-[13.5px] h-[13.5px]")}
                              <div className="col-span-2 w-full h-full">
                                {renderCell(enabledFeatures[2], "w-[14.5px] h-[14.5px]")}
                              </div>
                            </div>
                            {borderOverlay}
                          </div>
                        );
                      }
                      return (
                        <div className={mosaicFrameClass}>
                          <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[1.5px] bg-white">
                            {enabledFeatures.slice(0, 4).map((f) => renderCell(f, "w-[13.5px] h-[13.5px]"))}
                          </div>
                          {borderOverlay}
                        </div>
                      );
                    };

                    const combinedParts: string[] = [];
                    if (isUnifiedMulti) {
                      const v = row.family.vehicle_count ?? 0;
                      const e = row.family.emi_count ?? 0;
                      const s = row.family.subscription_count ?? 0;
                      const d = row.family.document_count ?? 0;
                      if (v > 0) combinedParts.push(`${v} ${v === 1 ? "Vehicle" : "Vehicles"}`);
                      if (e > 0) combinedParts.push(`${e} ${e === 1 ? "Loan" : "Loans"}`);
                      if (s > 0) combinedParts.push(`${s} ${s === 1 ? "Sub" : "Subs"}`);
                      if (d > 0) combinedParts.push(`${d} ${d === 1 ? "Doc" : "Docs"}`);
                    }
                    const metaText = isUnifiedMulti
                      ? combinedParts.length > 0
                        ? combinedParts.join(" • ")
                        : "No shared items yet"
                      : `${row.itemCount} ${row.itemCount === 1 ? meta.itemSingular : meta.itemPlural}`;

                    return (
                      <SwipeableGroupRow
                        key={row.rowKey}
                        rowKey={row.rowKey}
                        feature={isUnifiedMulti ? "multi" : row.feature}
                        isOpen={openRowKey === row.rowKey}
                        canInvite={canInvite}
                        cardBorderClassName={themeDivider}
                        onOpenChange={(open) =>
                          setOpenRowKey(open ? row.rowKey : openRowKey === row.rowKey ? null : openRowKey)
                        }
                        onNavigate={() =>
                          router.push(
                            isUnifiedMulti
                              ? `/family/${row.family.id}`
                              : `/family/${row.family.id}?feature=${row.feature}`
                          )
                        }
                        onInvite={
                          canInvite
                            ? () =>
                                setInviteTargetGroup({
                                  id: row.family.id,
                                  name: row.family.name,
                                  invite_code: row.family.invite_code,
                                })
                            : undefined
                        }
                        animationDelayMs={Math.min(idx, 6) * 45}
                        rowHoverClassName={pickTheme(
                          "hover:bg-[#F8FCFA]",
                          "hover:bg-[#FAF8FE]",
                          "hover:bg-[#FFFBF5]",
                          "hover:bg-[#FDF6F7]",
                          "hover:bg-[#FAF9F7]"
                        )}
                      >
                        {/* Left + Middle Column: Top Row (Icon/Mosaic + Name/Badges/Meta) + Bottom Row (Avatars + '+' under Icon) */}
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {renderMosaicTile()}

                            <div className="min-w-0 flex-1 space-y-1">
                              {/* Line 1: Group Name */}
                              <div className="min-w-0">
                                <span
                                  className={cn(
                                    "text-[14px] sm:text-[15px] font-black truncate block transition-colors leading-tight",
                                    pickTheme(
                                      "text-[#02361B] group-hover:text-emerald-800",
                                      "text-[#1E1042] group-hover:text-[#5B21B6]",
                                      "text-[#451A03] group-hover:text-[#C2410C]",
                                      "text-[#4A0D1D] group-hover:text-[#881337]",
                                      "text-[#141210] group-hover:text-[#92400E]"
                                    )
                                  )}
                                >
                                  {row.family.name}
                                </span>
                              </div>

                              {/* Line 2: Module Badge(s) below Group Name */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {isUnifiedMulti ? (
                                  enabledFeatures.map((feat) => {
                                    const fm = GROUP_FEATURE_CONFIG[feat];
                                    const compactTag =
                                      feat === "vehicle"
                                        ? "Garage"
                                        : feat === "emi"
                                        ? "EMI"
                                        : feat === "subscription"
                                        ? "Sub"
                                        : "Doc";
                                    return (
                                      <span
                                        key={feat}
                                        className={cn(
                                          "px-1.5 py-0.5 rounded-full text-[8.5px] sm:text-[9px] font-bold border leading-none whitespace-nowrap",
                                          fm.badgeClass,
                                          featureBorderColors[feat]
                                        )}
                                      >
                                        {compactTag}
                                      </span>
                                    );
                                  })
                                ) : (
                                  <span
                                    className={cn(
                                      "px-2 py-0.5 rounded-full text-[9px] sm:text-[9.5px] font-bold border leading-none whitespace-nowrap",
                                      meta.badgeClass,
                                      featureBorderColors[row.feature]
                                    )}
                                  >
                                    {meta.rowBadgeLabel}
                                  </span>
                                )}
                              </div>

                              {/* Line 3: Shared Items Meta */}
                              <div className={cn("text-[10.5px] sm:text-[11.5px] font-medium leading-tight", themeMuted)}>
                                <span>{metaText}</span>
                              </div>
                            </div>
                          </div>

                          {/* Bottom Row: Overlapping Avatars + '+' Ring Button + "3 Members" */}
                          <div className="flex items-center">
                            <MemberAvatarStack
                              members={row.family.members_preview}
                              count={row.family.members_count}
                              type="family"
                              size="sm"
                              theme="obsidian"
                            />

                            {canInvite && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInviteTargetGroup({
                                    id: row.family.id,
                                    name: row.family.name,
                                    invite_code: row.family.invite_code,
                                  });
                                }}
                                aria-label={`Invite member to ${row.family.name}`}
                                title="Invite member"
                                className={cn(
                                  "relative z-10 -ml-2 w-6.5 h-6.5 rounded-full ring-[1.8px] ring-white border bg-[#F4F1EB] flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-95 shadow-2xs",
                                  themeDivider,
                                  themeMuted,
                                  pickTheme(
                                    "hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700",
                                    "hover:bg-violet-50 hover:border-violet-300 hover:text-[#6D28D9]",
                                    "hover:bg-amber-50 hover:border-amber-300 hover:text-[#EA580C]",
                                    "hover:bg-[#FCEEF1] hover:border-[#ECCBD4] hover:text-[#881337]",
                                    "hover:bg-[#EAE3D7] hover:border-[#D8D1C4] hover:text-[#92400E]"
                                  )
                                )}
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            )}

                            <span
                              className={cn(
                                "ml-2 text-[10.5px] sm:text-[11px] font-semibold leading-none whitespace-nowrap",
                                themeMuted
                              )}
                            >
                              {row.family.members_count}{" "}
                              {row.family.members_count === 1 ? "Member" : "Members"}
                            </span>
                          </div>
                        </div>

                        {/* Right Column: Financial Metric */}
                        <div className="text-right shrink-0 pl-1">
                          {isUnifiedMulti ? (
                            <>
                              <span
                                className={cn(
                                  "text-[13px] sm:text-[14.5px] font-black block leading-tight tabular-nums whitespace-nowrap",
                                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                                )}
                              >
                                {row.itemCount} {row.itemCount === 1 ? "Item" : "Items"}
                              </span>
                              <span className={cn("text-[9.5px] sm:text-[10.5px] font-medium block leading-tight mt-0.5 whitespace-nowrap", themeSoftMuted)}>
                                {enabledFeatures.length} Modules
                              </span>
                            </>
                          ) : row.feature === "emi" ? (
                            <>
                              <span
                                className={cn(
                                  "text-[13.5px] sm:text-[15px] font-black block leading-tight tabular-nums",
                                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                                )}
                              >
                                {formatCurrency(row.metricAmount, row.currency)}
                              </span>
                              <span className={cn("text-[9.5px] sm:text-[10.5px] font-medium block leading-tight mt-0.5 whitespace-nowrap", themeSoftMuted)}>
                                Total Debt
                              </span>
                            </>
                          ) : row.feature === "subscription" ? (
                            <>
                              <span
                                className={cn(
                                  "text-[13.5px] sm:text-[15px] font-black block leading-tight tabular-nums",
                                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                                )}
                              >
                                {formatCurrency(row.metricAmount, row.currency)}
                                <span className={cn("text-[10px] font-semibold", themeSoftMuted)}>
                                  /mo
                                </span>
                              </span>
                              <span className={cn("text-[9.5px] sm:text-[10.5px] font-medium block leading-tight mt-0.5 whitespace-nowrap", themeSoftMuted)}>
                                Monthly Cost
                              </span>
                            </>
                          ) : row.feature === "vehicle" ? (
                            <>
                              <span
                                className={cn(
                                  "text-[13px] sm:text-[14.5px] font-black block leading-tight whitespace-nowrap",
                                  row.itemCount === 0
                                    ? pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                                    : row.metricAmount > 0
                                    ? "text-amber-700"
                                    : "text-emerald-700"
                                )}
                              >
                                {row.itemCount === 0
                                  ? "0 Vehicles"
                                  : row.metricAmount > 0
                                  ? `${row.metricAmount} Missing`
                                  : "All Set"}
                              </span>
                              <span className={cn("text-[9.5px] sm:text-[10.5px] font-medium block leading-tight mt-0.5 whitespace-nowrap", themeSoftMuted)}>
                                {row.itemCount === 0
                                  ? "Shared"
                                  : row.metricAmount > 0
                                  ? "Papers Due"
                                  : "Docs Complete"}
                              </span>
                            </>
                          ) : (
                            <>
                              <span className={cn("text-[13.5px] sm:text-[15px] font-black block leading-tight", themeSoftMuted)}>
                                —
                              </span>
                              <span className={cn("text-[9.5px] sm:text-[10.5px] font-medium block leading-tight mt-0.5 whitespace-nowrap", themeSoftMuted)}>
                                Coming Soon
                              </span>
                            </>
                          )}
                        </div>
                      </SwipeableGroupRow>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Join Group Modal / Bottom Sheet */}
      <JoinGroupModal
        isOpen={isJoinOpen}
        initialToken={joinInitialToken}
        onClose={() => setIsJoinOpen(false)}
        onJoined={async (res) => {
          await refreshWorkspaces(true);
          if (res.family_id) {
            switchWorkspace(res.family_id, res.features?.[0]);
          }
          await loadData(true);
          showToast(`Joined '${res.family_name}'!`);
        }}
      />

      {/* Quick Invite Member Modal / Bottom Sheet */}
      <InviteMemberModal
        group={inviteTargetGroup}
        onClose={() => setInviteTargetGroup(null)}
        onInvited={async () => {
          await loadData(true);
        }}
        onCopyToast={showToast}
      />
    </div>
  );

  if (embedded) {
    return pageBody;
  }

  return <DashboardLayout>{pageBody}</DashboardLayout>;
}

export default function FamilyPage({ embedded = false }: { embedded?: boolean } = {}) {
  return (
    <Suspense fallback={<FamilyWorkspaceSkeleton embedded={embedded} />}>
      <FamilyPageContent embedded={embedded} />
    </Suspense>
  );
}
