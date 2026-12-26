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
  AlertCircle,
  Check,
  Link as LinkIcon,
  Menu,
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
    const filtered = allExpandedRows.filter((row) => {
      if (activeFilter !== "all" && row.feature !== activeFilter) {
        return false;
      }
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
  }, [allExpandedRows, activeFilter, searchQuery, sortMode]);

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

            {!embedded && (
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
                  pickTheme(
                    "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
                    "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)]",
                    "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)]",
                    "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)]",
                    "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.14)]"
                  )
                )}
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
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

        {/* 2. Top 3 Feature Category Cards (2-Full + 3rd-Peek Mobile Swiper / 3-Col Desktop Grid) */}
        <GroupFeatureCards
          counts={featureCounts}
          activeFilter={activeFilter}
          onSelectFeature={(feature) => setActiveFilter(feature)}
        />

        {/* 3. Main Groups Container Card */}
        <div>
          <div
            style={{ animationDelay: "110ms" }}
            className={cn(
              "animate-emi-calendar-in bg-white rounded-[22px] border overflow-hidden",
              pickTheme(
                "border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
                "border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
                "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
                "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
                "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
              )
            )}
          >
            {/* Filter Tabs Row (Horizontally scrollable on mobile) */}
            <ScrollFadeRow
              className="border-b border-slate-100"
              scrollClassName="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
            >
              <div
                role="tablist"
                aria-label="Filter groups by feature"
                className="flex items-center gap-1.5 w-max min-w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === "all"}
                  onClick={() => setActiveFilter("all")}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                    activeFilter === "all"
                      ? pickTheme(
                          "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs",
                          "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA] font-bold shadow-2xs",
                          "bg-[#FFF3EB] text-[#451A03] border-orange-200/90 font-bold shadow-2xs",
                          "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-bold shadow-2xs",
                          "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4] font-bold shadow-2xs"
                        )
                      : cn(
                          "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                          pickTheme(
                            "hover:text-[#02361B]",
                            "hover:text-[#1E1042]",
                            "hover:text-[#451A03]",
                            "hover:text-[#4A0D1D]",
                            "hover:text-[#141210]"
                          )
                        )
                  )}
                >
                  <span>All Groups</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center",
                      activeFilter === "all"
                        ? pickTheme(
                            "bg-[#1C9E30] text-white",
                            "bg-[#6D28D9] text-white",
                            "bg-[#EA580C] text-white",
                            "bg-[#881337] text-white",
                            "bg-[#1C1917] text-amber-300"
                          )
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {allExpandedRows.length}
                  </span>
                </button>

                {GROUP_FEATURE_ORDER.map((featureKey) => {
                  const meta = GROUP_FEATURE_CONFIG[featureKey];
                  const isActive = activeFilter === featureKey;
                  const count = featureCounts[featureKey] ?? 0;

                  return (
                    <button
                      key={featureKey}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(featureKey)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                        isActive
                          ? cn(meta.activeTabClass, "font-bold shadow-2xs")
                          : cn(
                              "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                              pickTheme(
                            "hover:text-[#02361B]",
                            "hover:text-[#1E1042]",
                            "hover:text-[#451A03]",
                            "hover:text-[#4A0D1D]",
                            "hover:text-[#141210]"
                          )
                            )
                      )}
                    >
                      <span className="sm:hidden">{meta.mobileTabLabel}</span>
                      <span className="hidden sm:inline">{meta.desktopTabLabel}</span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center",
                          isActive
                            ? pickTheme(
                                "bg-white/90 text-[#02361B]",
                                "bg-white/90 text-[#1E1042]",
                                "bg-white/90 text-[#451A03]",
                                "bg-white/90 text-[#4A0D1D]",
                                "bg-white/90 text-[#141210]"
                              )
                            : "bg-slate-100 text-slate-500"
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </ScrollFadeRow>

            {/* Section Sub-Header & Search / Sort Controls */}
            <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-slate-100/80 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <h2
                  className={cn(
                    "text-[14px] sm:text-base font-black tracking-tight",
                    pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                  )}
                >
                  {activeHeadingLabel}
                </h2>

                {/* Mobile Search Icon Toggle */}
                <button
                  type="button"
                  onClick={() => setIsMobileSearchOpen((prev) => !prev)}
                  aria-label="Search groups"
                  className={cn(
                    "sm:hidden w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
                    isMobileSearchOpen || searchQuery
                      ? pickTheme(
                          "bg-emerald-50 border-emerald-300 text-emerald-800",
                          "bg-violet-50 border-violet-300 text-[#5B21B6]",
                          "bg-amber-50 border-amber-300 text-[#9A3412]",
                          "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]",
                          "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]"
                        )
                      : "bg-slate-50/70 border-slate-200/80 text-slate-500 hover:text-slate-700"
                  )}
                >
                  {isMobileSearchOpen ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Desktop / Tablet Search Input + Sort Dropdown */}
                <div className="hidden sm:flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search groups..."
                      className={cn(
                        "h-9 w-48 md:w-56 pl-8.5 pr-7 rounded-xl border border-slate-200/90 bg-slate-50/60 focus:bg-white text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all",
                        pickTheme(
                          "text-[#02361B] focus:ring-emerald-500/20 focus:border-emerald-400",
                          "text-[#1E1042] focus:ring-violet-500/20 focus:border-violet-400",
                          "text-[#451A03] focus:ring-orange-500/20 focus:border-orange-400",
                          "text-[#4A0D1D] focus:ring-[#881337]/20 focus:border-[#ECCBD4]",
                          "text-[#141210] focus:ring-amber-500/20 focus:border-[#D8D1C4]"
                        )
                      )}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search group name or feature..."
                    className={cn(
                      "w-full h-10 pl-9 pr-8 rounded-xl border text-[13px] font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2",
                      pickTheme(
                        "border-emerald-200 bg-emerald-50/30 text-[#02361B] focus:ring-emerald-500/20",
                        "border-violet-200 bg-violet-50/30 text-[#1E1042] focus:ring-violet-500/20",
                        "border-amber-200 bg-amber-50/30 text-[#451A03] focus:ring-orange-500/20",
                        "border-[#F7E5E9] bg-[#FDF6F7] text-[#4A0D1D] focus:ring-[#881337]/20",
                        "border-[#D8D1C4] bg-[#FAF9F7] text-[#141210] focus:ring-amber-500/20"
                      )
                    )}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Incoming Invitations Strip (if user has pending invitations) */}
            {myInvitations.length > 0 && (
              <div
                className={cn(
                  "px-4 sm:px-6 py-3 bg-gradient-to-r from-amber-50/80 to-white border-b border-amber-100 space-y-2 animate-emi-stat-in",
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
                          <p className="text-[11px] text-slate-500 font-medium">
                            Invited by <strong className="text-slate-700">{inv.invited_by_name}</strong> as{" "}
                            <span className="capitalize">{inv.role}</span>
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
                            className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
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

            {/* Groups Rows List */}
            {visibleRows.length === 0 ? (
              <div className="py-12 px-6 text-center max-w-md mx-auto space-y-4">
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
                <div className="space-y-1">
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
                  <p className="text-xs text-slate-500 leading-relaxed">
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
                      className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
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
                          "h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer",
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
              <div className="divide-y divide-slate-100">
                {visibleRows.map((row, idx) => {
                  const meta = GROUP_FEATURE_CONFIG[row.feature];
                  const canInvite = row.family.is_owner || row.family.my_role === "admin";

                  return (
                    <div
                      key={row.rowKey}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        router.push(`/family/${row.family.id}?feature=${row.feature}`)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          router.push(`/family/${row.family.id}?feature=${row.feature}`);
                        }
                      }}
                      style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }}
                      className={cn(
                        "animate-emi-loan-in px-4 sm:px-6 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer group relative",
                        pickTheme("hover:bg-[#F8FCFA]", "hover:bg-[#FAF8FE]", "hover:bg-[#FFFBF5]", "hover:bg-[#FDF6F7]", "hover:bg-[#FAF9F7]")
                      )}
                    >
                      {/* Left Column: Name + Avatars + Quick Invite + Meta + Feature Badge */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              "text-[14px] sm:text-[15px] font-black truncate transition-colors",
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

                          <MemberAvatarStack
                            members={row.family.members_preview}
                            count={row.family.members_count}
                            type="family"
                            size="xs"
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
                                "w-5.5 h-5.5 rounded-full border border-slate-200/90 bg-slate-50 text-slate-500 flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-95",
                                pickTheme(
                                  "hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700",
                                  "hover:bg-violet-50 hover:border-violet-300 hover:text-[#6D28D9]",
                                  "hover:bg-amber-50 hover:border-amber-300 hover:text-[#EA580C]",
                                  "hover:bg-[#FCEEF1] hover:border-[#ECCBD4] hover:text-[#881337]",
                                  "hover:bg-[#F4F1EB] hover:border-[#D8D1C4] hover:text-[#92400E]"
                                )
                              )}
                            >
                              <Plus className="w-3 h-3 stroke-[2.4]" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[11px] sm:text-xs font-medium text-slate-500">
                          <span>
                            {row.family.members_count}{" "}
                            {row.family.members_count === 1 ? "Member" : "Members"}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span>
                            {row.itemCount}{" "}
                            {row.itemCount === 1
                              ? meta.itemSingular
                              : meta.itemPlural}
                          </span>
                          <span
                            className={cn(
                              "ml-0.5 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold border leading-none",
                              meta.badgeClass
                            )}
                          >
                            {meta.rowBadgeLabel}
                          </span>
                        </div>
                      </div>

                      {/* Right Column: Financial Metric */}
                      <div className="text-right shrink-0">
                        {row.feature === "emi" ? (
                          <>
                            <span
                              className={cn(
                                "text-[13.5px] sm:text-[15px] font-black block leading-tight",
                                pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                              )}
                            >
                              {formatCurrency(row.metricAmount, row.currency)}
                            </span>
                            <span className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-400 block leading-tight mt-0.5">
                              {meta.metricLabel}
                            </span>
                          </>
                        ) : row.feature === "subscription" ? (
                          <>
                            <span
                              className={cn(
                                "text-[13.5px] sm:text-[15px] font-black block leading-tight",
                                pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                              )}
                            >
                              {formatCurrency(row.metricAmount, row.currency)}
                              <span className="text-[10px] font-semibold text-slate-400">
                                /mo
                              </span>
                            </span>
                            <span className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-400 block leading-tight mt-0.5">
                              {meta.metricLabel}
                            </span>
                          </>
                        ) : row.feature === "vehicle" ? (
                          <>
                            <span
                              className={cn(
                                "text-[13.5px] sm:text-[15px] font-black block leading-tight",
                                row.itemCount === 0
                                  ? "text-slate-400"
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
                            <span className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-400 block leading-tight mt-0.5">
                              {row.itemCount === 0
                                ? meta.metricLabel
                                : row.metricAmount > 0
                                ? "Papers Due"
                                : "Docs Complete"}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[13.5px] sm:text-[15px] font-black text-slate-400 block leading-tight">
                              —
                            </span>
                            <span className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-400 block leading-tight mt-0.5">
                              Coming Soon
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
