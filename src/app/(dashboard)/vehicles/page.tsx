"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Car as LucideCar,
  Bike as LucideBike,
  Truck as LucideTruck,
  Layers as LucideLayers,
} from "lucide-react";
import {
  Plus,
  Search,
  X,
  Calendar,
  SlidersHorizontal,
  MoreHorizontal,
  Archive,
  Trash2,
  Loader2,
  RotateCcw,
} from "@/components/icons/SolarIcons";
import { NavGarageIcon } from "@/components/icons/NavIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import { VehicleStatCardRow } from "@/components/vehicles/VehicleStatCardRow";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { VehicleHeroCarousel3D } from "@/components/vehicles/VehicleHeroCarousel3D";
import { VehicleMiniCalendar } from "@/components/vehicles/VehicleMiniCalendar";
import { VehicleListSkeleton } from "@/components/vehicles/VehicleListSkeleton";
import {
  VehicleShareDownloadModal,
  type VehicleShareModalAction,
} from "@/components/vehicles/VehicleShareDownloadModal";
import { VehicleInspectionViewer } from "@/components/vehicles/VehicleInspectionViewer";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { QuotaRemainingBadge } from "@/components/common/QuotaRemainingBadge";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { vehicleService } from "@/services/vehicleService";
import {
  dedupeRequest,
  listenQuickSync,
  onClearQuickCaches,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { getVehicleDisplayTitle, VEHICLE_CLASS_META } from "@/lib/vehicles/presets";
import type { Vehicle, VehicleStats } from "@/types/vehicle";
import { cn } from "@/lib/utils";

const vehicleWorkspaceCache = new Map<
  string,
  {
    vehicles: Vehicle[];
    stats: VehicleStats;
    lookup_provider_configured: boolean;
    lookup_provider: string;
  }
>();
onClearQuickCaches(() => {
  vehicleWorkspaceCache.clear();
});

function ClassFilterIcon({ classKey }: { classKey: string }) {
  if (classKey === "two_wheeler") {
    return <LucideBike className="w-3.5 h-3.5 text-[#881337] shrink-0" strokeWidth={2} />;
  }
  if (classKey === "commercial_goods") {
    return <LucideTruck className="w-3.5 h-3.5 text-amber-700 shrink-0" strokeWidth={2} />;
  }
  return <LucideCar className="w-3.5 h-3.5 text-[#881337] shrink-0" strokeWidth={2} />;
}

export default function VehiclesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { activeWorkspace, isWorkspaceReady } = useWorkspace();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isTabMenuOpen, setIsTabMenuOpen] = useState(false);
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const [activeMenuVehicleId, setActiveMenuVehicleId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [shareTarget, setShareTarget] = useState<{
    vehicle: Vehicle;
    action: VehicleShareModalAction;
  } | null>(null);
  const [copyingLinkVehicleId, setCopyingLinkVehicleId] = useState<number | null>(null);
  const [copiedLinkVehicleId, setCopiedLinkVehicleId] = useState<number | null>(null);
  const [inspectTarget, setInspectTarget] = useState<Vehicle | null>(null);
  const [loadingInspectVehicleId, setLoadingInspectVehicleId] = useState<number | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabMenuRef = useRef<HTMLDivElement>(null);

  const cacheKey = `${user?.id ?? "anon"}:${activeWorkspace.id}`;
  const cachedInit = vehicleWorkspaceCache.get(cacheKey) ?? null;

  const [vehicles, setVehicles] = useState<Vehicle[]>(cachedInit?.vehicles ?? []);
  const [stats, setStats] = useState<VehicleStats | null>(cachedInit?.stats ?? null);
  const [isLoading, setIsLoading] = useState(!cachedInit);
  const lastFetchAtRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);

  const currency = user?.preferred_currency || "INR";

  const loadVehicles = useCallback(
    async (isSilent = false) => {
      if (!isWorkspaceReady) return;
      const key = `${user?.id ?? "anon"}:${activeWorkspace.id}`;
      const seq = ++requestSeqRef.current;
      if (!isSilent && !vehicleWorkspaceCache.has(key)) {
        setIsLoading(true);
      }

      try {
        const res = await dedupeRequest(`vehicles_list:${key}`, () =>
          vehicleService.getVehicles(
            activeWorkspace.type === "family" ? activeWorkspace.id : "personal"
          )
        );
        if (seq !== requestSeqRef.current) return;
        lastFetchAtRef.current = Date.now();
        vehicleWorkspaceCache.set(key, res);
        setVehicles(res.vehicles || []);
        setStats(res.stats || null);
      } catch (err) {
        if (!isSilent) {
          console.error("Failed to load garage vehicles:", err);
          showToast("Failed to load vehicles");
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [isWorkspaceReady, activeWorkspace.id, activeWorkspace.type, user?.id, showToast]
  );

  useEffect(() => {
    const cached = vehicleWorkspaceCache.get(cacheKey) ?? null;
    setVehicles(cached?.vehicles ?? []);
    setStats(cached?.stats ?? null);
    setIsLoading(!cached);
  }, [cacheKey]);

  useEffect(() => {
    if (isWorkspaceReady) {
      loadVehicles();
    }
  }, [isWorkspaceReady, loadVehicles]);

  useEffect(() => {
    const unsub = listenQuickSync(["vehicles"], () => {
      if (Date.now() - lastFetchAtRef.current < 350) return;
      void loadVehicles(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadVehicles(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadVehicles]);

  // Close menus on outside click (ONLY attached while a menu is actually open)
  useEffect(() => {
    if (activeMenuVehicleId === null && !isTabMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (activeMenuVehicleId !== null) setActiveMenuVehicleId(null);
      if (tabMenuRef.current && !tabMenuRef.current.contains(e.target as Node)) {
        setIsTabMenuOpen(false);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [activeMenuVehicleId, isTabMenuOpen]);

  const tabVehicles = useMemo(() => {
    return vehicles.filter((v) =>
      activeTab === "archived" ? v.status === "archived" : v.status !== "archived"
    );
  }, [vehicles, activeTab]);

  const activeVehiclesCount = useMemo(
    () => vehicles.filter((v) => v.status !== "archived").length,
    [vehicles]
  );
  const archivedVehiclesCount = useMemo(
    () => vehicles.filter((v) => v.status === "archived").length,
    [vehicles]
  );

  // Dynamic class dropdown containing only classes user actually added
  const classOptions = useMemo<DropdownOption[]>(() => {
    const unique = Array.from(new Set(tabVehicles.map((v) => v.vehicle_class)));
    return [
      {
        value: "all",
        label: "All Classes",
        icon: (
          <div className="w-4 h-4 rounded-full bg-[#FCEEF1] text-[#881337] flex items-center justify-center shrink-0">
            <LucideLayers className="w-2.5 h-2.5" strokeWidth={2.2} />
          </div>
        ),
      },
      ...unique.map((cls) => ({
        value: cls,
        label: VEHICLE_CLASS_META[cls].label,
        icon: <ClassFilterIcon classKey={cls} />,
      })),
    ];
  }, [tabVehicles]);

  const statusOptions = useMemo<DropdownOption[]>(
    () => [
      {
        value: "all",
        label: "All Statuses",
        icon: <span className="w-2 h-2 rounded-full bg-slate-400 inline-block shrink-0" />,
      },
      {
        value: "expired",
        label: "Expired",
        icon: <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ring-2 ring-rose-500/20 shrink-0" />,
      },
      {
        value: "expiring_soon",
        label: "Expiring Soon",
        icon: <span className="w-2 h-2 rounded-full bg-amber-500 inline-block ring-2 ring-amber-500/20 shrink-0" />,
      },
      {
        value: "valid",
        label: "Valid",
        icon: <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block ring-2 ring-emerald-500/20 shrink-0" />,
      },
      {
        value: "incomplete",
        label: "Needs Dates",
        icon: <span className="w-2 h-2 rounded-full bg-[#881337] inline-block ring-2 ring-[#881337]/20 shrink-0" />,
      },
    ],
    []
  );

  useEffect(() => {
    if (classFilter !== "all" && tabVehicles.length > 0) {
      if (!tabVehicles.some((v) => v.vehicle_class === classFilter)) {
        setClassFilter("all");
      }
    }
  }, [tabVehicles, classFilter]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabVehicles.filter((v) => {
      if (classFilter !== "all" && v.vehicle_class !== classFilter) return false;
      if (statusFilter !== "all" && v.lifecycle.urgency_status !== statusFilter) return false;
      if (q) {
        const hay = [
          v.formatted_plate,
          v.registration_number,
          v.nickname,
          v.maker,
          v.model,
          v.variant,
          v.owner_name,
          v.rto_code,
          v.rto_office,
          v.state_name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tabVehicles, classFilter, statusFilter, searchQuery]);

  const activeFiltersCount = (classFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);

  const toggleSearchBar = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsFilterOpen(false);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      } else {
        setSearchQuery("");
      }
      return next;
    });
  };

  const toggleFilterBar = () => {
    setIsFilterOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsSearchOpen(false);
        setSearchQuery("");
      }
      return next;
    });
  };

  const handleArchiveToggle = async (v: Vehicle) => {
    setActiveMenuVehicleId(null);
    try {
      await vehicleService.archiveVehicle(v.id);
      showToast(v.status === "archived" ? "Vehicle restored to Garage" : "Vehicle archived");
      loadVehicles(true);
    } catch {
      showToast("Failed to update vehicle status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await vehicleService.deleteVehicle(deleteTarget.id);
      setDeleteTarget(null);
      showToast("Vehicle permanently removed");
      loadVehicles(true);
    } catch {
      showToast("Failed to delete vehicle");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyVehicleLink = async (v: Vehicle) => {
    if (copyingLinkVehicleId === v.id) return;
    setCopyingLinkVehicleId(v.id);
    try {
      const data = await vehicleService.createShareLink(v.id, {
        expires_in_minutes: 1440,
      });
      await navigator.clipboard?.writeText(data.share_url);
      setCopiedLinkVehicleId(v.id);
      const expLabel = new Date(data.expires_at).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      showToast(`Secure link copied (expires ${expLabel})`);
      setTimeout(() => {
        setCopiedLinkVehicleId((prev) => (prev === v.id ? null : prev));
      }, 2500);
    } catch {
      showToast("Failed to copy share link");
    } finally {
      setCopyingLinkVehicleId(null);
    }
  };

  const resetFilters = () => {
    setClassFilter("all");
    setStatusFilter("all");
    setSearchQuery("");
  };

  return (
    <DashboardLayout>
      <div className="relative flex flex-col">
        {/* Mobile Sticky 3D Vehicle Reminder Hero Carousel (matching EMI Management) */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <VehicleHeroCarousel3D
            vehicles={vehicles}
            isLoading={isLoading}
            variant="mobile-hero"
          />
        </div>

        {/* Scrolling Main Sheet */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Overlapping 3D Liquid Glass Action Orbs (Calendar beside + Add on right) */}
          <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-end gap-2.5 pointer-events-none">
            <button
              type="button"
              onClick={() => setIsMobileCalendarOpen(true)}
              aria-label="Open Vehicle Renewal Calendar"
              className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-wine text-white flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Calendar className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(42,5,16,0.45)]" />
            </button>

            <Link
              href="/vehicles/new"
              aria-label="Add Vehicle"
              className="pointer-events-auto w-14 h-14 rounded-full btn-liquid-glass-maroon text-white flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Plus className="relative z-10 w-7 h-7 stroke-[2.65] drop-shadow-[0_1.5px_2.5px_rgba(42,5,16,0.45)]" />
            </Link>
          </div>

          <div className="relative flex-1 bg-[#FDF6F7] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(74,13,29,0.22)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
            <TopRightFlowingWaves
              theme="maroon"
              gradientPrefix="vehicle-mobile"
              className="lg:hidden top-0 right-0 z-0"
            />

            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
                {/* Left Column */}
                <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 w-full">
                  {/* Page Heading + Active Workspace Pill (Exact match to EMI Management) */}
                  <div className="flex items-center justify-between gap-3 min-h-[32px] animate-emi-stat-in">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <h1 className="text-[22px] sm:text-2xl lg:text-[28px] font-black tracking-tight text-[#4A0D1D] truncate">
                        My Garage
                      </h1>

                      <span
                        className={cn(
                          "hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border shadow-2xs",
                          activeWorkspace.type === "personal"
                            ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#F7E5E9]"
                            : "bg-rose-50 text-[#6B0F2B] border-rose-200/80"
                        )}
                        title="Current Active Workspace Filter"
                      >
                        <MemberAvatarStack
                          members={activeWorkspace.members_preview}
                          count={activeWorkspace.members_count}
                          type={activeWorkspace.type}
                          size="sm"
                          theme="maroon"
                        />
                        <span>{activeWorkspace.name}</span>
                      </span>
                    </div>
                  </div>

                  {/* 4 Stat Cards Row */}
                  <VehicleStatCardRow stats={stats} currency={currency} isLoading={isLoading} />

                  {/* Row 2 & 3: Standalone Active Vehicles Section (Matched 1:1 with EMI Management) */}
                  <div className="pt-1 space-y-3">
                    {/* Unified Header Row: Section Title (Count) on Left + Search / Filter / ••• / Add Vehicle on Right */}
                    <div
                      style={{ animationDelay: "55ms" }}
                      className="relative z-30 flex items-center justify-between gap-2 animate-emi-stat-in"
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <h2 className="text-[19px] sm:text-xl font-black text-[#4A0D1D] tracking-tight truncate">
                          {activeTab === "active" ? "Active Vehicles" : "Archived Vehicles"}
                        </h2>
                        <span className="text-sm sm:text-base font-extrabold text-[#881337] shrink-0">
                          ({filteredVehicles.length})
                        </span>
                        {activeTab === "active" && <QuotaRemainingBadge module="vehicles" />}
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          {/* Search Toggle */}
                          <button
                            type="button"
                            onClick={toggleSearchBar}
                            title="Search vehicles"
                            aria-label="Search vehicles"
                            aria-expanded={isSearchOpen}
                            className={cn(
                              "w-9 h-9 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                              (isSearchOpen || searchQuery.trim() !== "") &&
                                "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                            )}
                          >
                            <Search className="w-4 h-4" />
                          </button>

                          {/* Filter Toggle */}
                          <button
                            type="button"
                            onClick={toggleFilterBar}
                            title="Filter vehicles"
                            aria-label="Filter vehicles"
                            className={cn(
                              "relative w-9 h-9 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                              (isFilterOpen || activeFiltersCount > 0) &&
                                "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                            )}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                            {activeFiltersCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#881337] text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                                {activeFiltersCount}
                              </span>
                            )}
                          </button>

                          {/* 3-Dot Tabs Popover (Exact match to EMI Management) */}
                          <div className="relative shrink-0" ref={tabMenuRef}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsTabMenuOpen((prev) => !prev);
                              }}
                              aria-label="Vehicle status options"
                              aria-expanded={isTabMenuOpen}
                              className={cn(
                                "w-9 h-9 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 shadow-2xs flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                                isTabMenuOpen &&
                                  "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9] ring-2 ring-[#881337]/15"
                              )}
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>

                            {isTabMenuOpen && (
                              <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 z-40 animate-in fade-in zoom-in-95 duration-150 origin-top-right">
                                <div className="absolute -top-1.5 right-3.5 w-3 h-3 bg-white border-t border-l border-slate-200/90 rotate-45 z-10" />
                                <div className="relative z-20 space-y-0.5">
                                  <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Vehicle Status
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
                                        ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold"
                                        : "text-slate-800 hover:text-[#881337] hover:bg-slate-50"
                                    )}
                                  >
                                    <div className="flex items-center gap-2">
                                      <LucideLayers className="w-3.5 h-3.5" strokeWidth={2} />
                                      <span>Active Vehicles</span>
                                    </div>
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                        activeTab === "active"
                                          ? "bg-[#881337] text-white"
                                          : "bg-slate-100 text-slate-600"
                                      )}
                                    >
                                      {activeVehiclesCount}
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
                                        ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold"
                                        : "text-slate-800 hover:text-[#881337] hover:bg-slate-50"
                                    )}
                                  >
                                    <div className="flex items-center gap-2">
                                      <Archive className="w-3.5 h-3.5" />
                                      <span>Archived Vehicles</span>
                                    </div>
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                        activeTab === "archived"
                                          ? "bg-[#881337] text-white"
                                          : "bg-slate-100 text-slate-600"
                                      )}
                                    >
                                      {archivedVehiclesCount}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Desktop / Tablet + Add Vehicle Button (Exact match to EMI Management) */}
                        <Link href="/vehicles/new" className="hidden sm:inline-block shrink-0">
                          <button
                            type="button"
                            className="h-9 px-4 rounded-full btn-gradient-maroon text-white text-xs font-bold shadow-md shadow-[#881337]/25 flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Add Vehicle</span>
                          </button>
                        </Link>
                      </div>
                    </div>

                    {/* Collapsible Pill Search Bar & Inline Pill Filters (Exact match to EMI Management) */}
                    {(isSearchOpen || searchQuery.trim() !== "" || isFilterOpen || activeFiltersCount > 0) && (
                      <div className="relative z-20 space-y-2.5 animate-emi-loan-in">
                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                          {(isSearchOpen || (!isFilterOpen && searchQuery.trim() !== "")) && (
                            <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
                              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                ref={searchInputRef}
                                type="text"
                                inputMode="search"
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck="false"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search registration number, model, RTO, or owner..."
                                className="w-full h-10 pl-9.5 pr-9 text-sm sm:text-xs font-medium text-[#4A0D1D] bg-white border border-[#F7E5E9] rounded-full focus:outline-none focus:border-[#881337] shadow-2xs transition-colors placeholder:text-slate-400"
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
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#4A0D1D] w-7 h-7 flex items-center justify-center rounded-full cursor-pointer touch-manipulation"
                                aria-label={searchQuery ? "Clear search" : "Close search"}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {!isSearchOpen && (isFilterOpen || activeFiltersCount > 0) && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <CustomDropdown
                                value={classFilter}
                                onChange={setClassFilter}
                                options={classOptions}
                                placeholder="All Classes"
                                triggerClassName="rounded-full border-slate-200/85 bg-white hover:bg-slate-50 h-10 px-3 text-xs font-semibold shadow-2xs"
                              />
                              <CustomDropdown
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={statusOptions}
                                placeholder="All Statuses"
                                triggerClassName="rounded-full border-slate-200/85 bg-white hover:bg-slate-50 h-10 px-3 text-xs font-semibold shadow-2xs"
                              />
                              {activeFiltersCount > 0 && (
                                <button
                                  type="button"
                                  onClick={resetFilters}
                                  className="h-10 inline-flex items-center gap-1 px-3 rounded-full text-xs font-bold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200/70 shadow-2xs transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Reset</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Main Grid Content */}
                  {isLoading ? (
                    <VehicleListSkeleton count={6} />
                  ) : filteredVehicles.length === 0 ? (
                    <div className="bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_4px_24px_-6px_rgba(74,13,29,0.08)] p-8 sm:p-12 text-center space-y-4 animate-emi-loan-in">
                      <div className="w-16 h-16 rounded-2xl bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center mx-auto">
                        <NavGarageIcon.Outline className="w-8 h-8" />
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h3 className="text-lg font-black text-[#4A0D1D]">
                          {activeTab === "archived"
                            ? "No archived vehicles"
                            : searchQuery || activeFiltersCount > 0
                            ? "No matching vehicles found"
                            : "Build your digital garage"}
                        </h3>
                        <p className="text-xs sm:text-sm font-medium text-[#8F5A66]">
                          {activeTab === "archived"
                            ? "Vehicles you archive or mark as sold appear here."
                            : searchQuery || activeFiltersCount > 0
                            ? "Try adjusting your search or filter selections."
                            : "Add your car, bike, or commercial taxi. Upload RC / Insurance / PUC to auto-fill details with AI Vision and track renewals, challans, and reminders."}
                        </p>
                      </div>

                      {activeTab === "active" && !searchQuery && activeFiltersCount === 0 ? (
                        <Link
                          href="/vehicles/new"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-maroon text-white text-sm font-extrabold shadow-[0_8px_22px_-4px_rgba(136,19,55,0.45)] hover:opacity-95 active:scale-95 transition-all"
                        >
                          <Plus className="w-4 h-4 stroke-[2.6]" />
                          <span>Add First Vehicle</span>
                        </Link>
                      ) : (
                        (searchQuery || activeFiltersCount > 0) && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FCEEF1] text-[#881337] border border-[#F7E5E9] text-xs font-extrabold cursor-pointer hover:bg-[#F5D5DC]/60"
                          >
                            Clear Filters
                          </button>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-3">
                      {filteredVehicles.map((vehicle, index) => (
                        <div
                          key={vehicle.id}
                          style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
                          className="animate-emi-loan-in min-w-0"
                        >
                        <VehicleCard
                          vehicle={vehicle}
                          currency={currency}
                          isMenuOpen={activeMenuVehicleId === vehicle.id}
                          onOpen={(v) => router.push(`/vehicles/${v.id}`)}
                          onOpenDocs={(v) => router.push(`/vehicles/${v.id}?tab=documents`)}
                          onToggleMenu={(id) =>
                            setActiveMenuVehicleId((prev) => (prev === id ? null : id))
                          }
                          onEdit={(v) => {
                            setActiveMenuVehicleId(null);
                            router.push(`/vehicles/new?edit=${v.id}`);
                          }}
                          onArchive={handleArchiveToggle}
                          onDelete={(v) => {
                            setActiveMenuVehicleId(null);
                            setDeleteTarget(v);
                          }}
                          isInspectLoading={loadingInspectVehicleId === vehicle.id}
                          onInspect={async (v) => {
                            setActiveMenuVehicleId(null);
                            if (v.documents_count === 0) return;
                            setLoadingInspectVehicleId(v.id);
                            try {
                              const full = await vehicleService.getVehicle(v.id);
                              setInspectTarget(full);
                            } catch {
                              showToast("Failed to load vehicle papers");
                            } finally {
                              setLoadingInspectVehicleId(null);
                            }
                          }}
                          isCopyingLink={copyingLinkVehicleId === vehicle.id}
                          isLinkCopied={copiedLinkVehicleId === vehicle.id}
                          onShareAction={(v, action) => {
                            setActiveMenuVehicleId(null);
                            if (action === "copy_link") {
                              handleCopyVehicleLink(v);
                            } else {
                              setShareTarget({ vehicle: v, action });
                            }
                          }}
                        />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Desktop Right Rail */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  {/* Maroon 3D Next Reminder Hero Carousel (matching EMI Management) */}
                  <VehicleHeroCarousel3D
                    vehicles={vehicles}
                    isLoading={isLoading}
                    variant="desktop-widget"
                  />

                  {/* Mini Expiry Calendar */}
                  <VehicleMiniCalendar vehicles={vehicles} isLoading={isLoading} />
                </div>
              </div>
            </div>
            {/* Mobile-Only Bottom-Left Flowing Wave (matching EMI Management) */}
            <BottomLeftFlowingWaves
              theme="maroon"
              gradientPrefix="vehicle-mobile"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>

      {/* Mobile Calendar Modal Sheet */}
      {isMobileCalendarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-scroll-lock="true"
          className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A0D1D]/45 backdrop-blur-xs animate-in fade-in duration-150 overscroll-none"
          onClick={() => setIsMobileCalendarOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#FDF6F7] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-[#F7E5E9] shadow-2xl p-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-3 animate-sheet-up max-h-[88dvh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pt-1">
              <h3 className="text-sm font-black text-[#4A0D1D]">Vehicle Renewal Calendar</h3>
              <button
                type="button"
                onClick={() => setIsMobileCalendarOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer"
                aria-label="Close calendar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <VehicleMiniCalendar vehicles={vehicles} isLoading={isLoading} />
          </div>
        </div>
      )}

      {/* Full-Screen MVD Inspection Mode Viewer */}
      {inspectTarget && (
        <VehicleInspectionViewer
          vehicle={inspectTarget}
          documents={(inspectTarget.documents || []).filter((d) => d.is_current !== false)}
          onClose={() => setInspectTarget(null)}
        />
      )}

      {/* Maroon Download / Share Papers Modal (Single Focused Action Button) */}
      <VehicleShareDownloadModal
        vehicle={shareTarget?.vehicle ?? null}
        action={shareTarget?.action ?? "download"}
        onClose={() => setShareTarget(null)}
      />

      {/* Maroon Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-[#FDF6F7] rounded-[24px] border border-[#F7E5E9] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-[#4A0D1D]">Delete Vehicle?</h3>
                <p className="text-xs font-medium text-[#8F5A66] mt-1">
                  This permanently removes{" "}
                  <strong className="text-[#4A0D1D]">{getVehicleDisplayTitle(deleteTarget)}</strong> (
                  {deleteTarget.formatted_plate}) along with its encrypted documents and challans.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full bg-white border border-[#F7E5E9] text-xs font-bold text-[#6B0F2B] hover:bg-[#FCEEF1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
