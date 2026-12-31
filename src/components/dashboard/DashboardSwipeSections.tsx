"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, AlertCircle, Clock } from "lucide-react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  RotateCcw,
  MoreHorizontal,
  Eye,
  Edit2,
} from "@/components/icons/SolarIcons";
import {
  NavGarageIcon,
  NavEmiIcon,
  NavSubscriptionsIcon,
  NavDocumentsIcon,
} from "@/components/icons/NavIcons";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { DocumentCard } from "@/components/documents/DocumentCard";
import { BankLogo } from "@/components/ui/BankLogo";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { SubscriptionDaysRing } from "@/components/subscriptions/SubscriptionDaysRing";
import { DASHBOARD_MODULE_META } from "@/components/dashboard/dashboardTypes";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { formatCurrency } from "@/lib/formatters";
import {
  computeSubscriptionDaysUntil,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
} from "@/lib/subscriptionBrands";
import type { GroupFeatureType } from "@/lib/groupFeatures";
import type { Vehicle } from "@/types/vehicle";
import type { EmiListItem } from "@/services/emiService";
import type { Subscription } from "@/types/subscription";
import type { VaultDocument } from "@/types/document";
import { cn } from "@/lib/utils";
import { useDocumentPrivacyBlur } from "@/hooks/useDocumentPrivacyBlur";
import { QuotaRemainingBadge } from "@/components/common/QuotaRemainingBadge";
import type { QuotaModuleKey } from "@/hooks/usePlanQuota";

const FEATURE_TO_QUOTA_KEY: Record<GroupFeatureType, QuotaModuleKey> = {
  vehicle: "vehicles",
  emi: "emis",
  subscription: "subscriptions",
  document: "documents",
};

function sortNewestFirst<T extends { id: number; created_at?: string | null }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (tb !== ta) return tb - ta;
    return b.id - a.id;
  });
}

interface SectionHeaderProps {
  module: GroupFeatureType;
  count: number;
  onAdd: () => void;
  onViewAll: () => void;
}

/**
 * Reusable section header with Title + Active Count + Icon-only (+) button + View All button.
 */
function DashboardSectionHeader({
  module,
  count,
  onAdd,
  onViewAll,
}: SectionHeaderProps) {
  const meta = DASHBOARD_MODULE_META[module];

  return (
    <div className="flex items-center justify-between gap-2 px-0.5">
      <div className="flex items-center gap-1.5 min-w-0">
        <h2 className="text-[17px] sm:text-[19px] font-black tracking-tight text-[#141210] truncate">
          {meta.title}
        </h2>
        <span
          className="text-[15px] sm:text-[16px] font-black leading-none shrink-0 tabular-nums"
          style={{ color: meta.dotColor }}
        >
          ({count})
        </span>
        <QuotaRemainingBadge module={FEATURE_TO_QUOTA_KEY[module]} compact />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onViewAll}
          className="h-9 sm:h-8 px-3 rounded-full bg-white hover:bg-[#F2EFE9] border border-[#E7E5E0] text-[11.5px] sm:text-[11px] font-bold text-[#1C1917] inline-flex items-center gap-0.5 shadow-2xs transition-all active:scale-95 cursor-pointer touch-manipulation"
        >
          <span>View</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add ${meta.label}`}
          title={`Add ${meta.label}`}
          className={cn(
            "w-9 h-9 sm:w-8 sm:h-8 rounded-full text-white flex items-center justify-center shadow-sm transition-all active:scale-90 cursor-pointer touch-manipulation",
            meta.addBtnClass
          )}
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
        </button>
      </div>
    </div>
  );
}

interface CardMoreMenuProps {
  theme: "emerald" | "violet";
  label: string;
  onView: () => void;
  onEdit: () => void;
  onMarkPaid: () => void;
  onDelete?: () => void;
}

function DashboardCardMoreMenu({
  theme,
  label,
  onView,
  onEdit,
  onMarkPaid,
  onDelete,
}: CardMoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isViolet = theme === "violet";

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 160;
      const menuH = onDelete ? 172 : 128;
      const left = Math.max(
        10,
        Math.min(window.innerWidth - menuW - 10, rect.right - menuW)
      );
      const top =
        rect.bottom + menuH + 12 > window.innerHeight
          ? Math.max(10, rect.top - menuH - 6)
          : rect.bottom + 6;
      setPos({ top, left });
    }
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (
        menuRef.current?.contains(ev.target as Node) ||
        triggerRef.current?.contains(ev.target as Node)
      ) {
        return;
      }
      setIsOpen(false);
    };
    const handleClose = () => setIsOpen(false);
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        aria-label={label}
        className={cn(
          "tap-target w-8.5 h-8.5 sm:w-6.5 sm:h-6.5 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-90 touch-manipulation",
          isOpen
            ? isViolet
              ? "bg-violet-100 text-[#5B21B6]"
              : "bg-emerald-100 text-[#02361B]"
            : isViolet
            ? "bg-slate-50 hover:bg-violet-50 text-slate-400 hover:text-[#5B21B6]"
            : "bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-[#02361B]"
        )}
      >
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>

      {isOpen &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{ top: pos.top, left: pos.left }}
            className={cn(
              "fixed z-[9999] w-[160px] bg-white rounded-[14px] border p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.22)] animate-in fade-in zoom-in-95 duration-150 select-none",
              isViolet ? "border-violet-100/90" : "border-emerald-100/90"
            )}
          >
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onView();
              }}
              className={cn(
                "w-full flex items-center gap-2 px-2.5 py-2 rounded-[9px] text-[11.5px] font-bold text-slate-700 cursor-pointer transition-colors text-left",
                isViolet ? "hover:bg-violet-50 hover:text-[#5B21B6]" : "hover:bg-emerald-50 hover:text-[#02361B]"
              )}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>View Details</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onEdit();
              }}
              className={cn(
                "w-full flex items-center gap-2 px-2.5 py-2 rounded-[9px] text-[11.5px] font-bold text-slate-700 cursor-pointer transition-colors text-left",
                isViolet ? "hover:bg-violet-50 hover:text-[#5B21B6]" : "hover:bg-emerald-50 hover:text-[#02361B]"
              )}
            >
              <Edit2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isViolet ? "Edit Plan" : "Edit EMI"}</span>
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onMarkPaid();
              }}
              className={cn(
                "w-full flex items-center gap-2 px-2.5 py-2 rounded-[9px] text-[11.5px] font-bold cursor-pointer transition-colors text-left",
                isViolet
                  ? "text-[#5B21B6] hover:bg-violet-50"
                  : "text-emerald-700 hover:bg-emerald-50"
              )}
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span>Mark Paid</span>
            </button>
            {onDelete && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onDelete();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[9px] text-[11.5px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors text-left"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

interface EmptyMiniCardProps {
  module: GroupFeatureType;
  message: string;
  onAdd: () => void;
}

const EMPTY_MODULE_STYLE: Record<
  GroupFeatureType,
  {
    cardClass: string;
    iconBoxClass: string;
    titleClass: string;
    subClass: string;
    ctaClass: string;
    title: string;
    description: string;
    ctaLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  vehicle: {
    cardClass: "border-[#F7E5E9] shadow-[0_4px_18px_-6px_rgba(74,13,29,0.07)]",
    iconBoxClass: "bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337]",
    titleClass: "text-[#4A0D1D]",
    subClass: "text-[#8F5A66]",
    ctaClass: "btn-gradient-maroon shadow-[0_6px_16px_-4px_rgba(136,19,55,0.4)]",
    title: "No vehicles yet",
    description: "Track RC, insurance, PUC & renewal alerts.",
    ctaLabel: "Add Vehicle",
    Icon: NavGarageIcon.Outline,
  },
  emi: {
    cardClass: "border-emerald-100/90 shadow-[0_4px_18px_-6px_rgba(2,54,27,0.07)]",
    iconBoxClass: "bg-emerald-50 border border-emerald-200/80 text-emerald-700",
    titleClass: "text-[#02361B]",
    subClass: "text-emerald-900/60",
    ctaClass: "btn-gradient-glow shadow-[0_6px_16px_-4px_rgba(16,185,129,0.4)]",
    title: "No EMIs yet",
    description: "Track loan schedules & monthly due reminders.",
    ctaLabel: "Add EMI",
    Icon: NavEmiIcon.Outline,
  },
  subscription: {
    cardClass: "border-violet-100/90 shadow-[0_4px_18px_-6px_rgba(46,16,101,0.07)]",
    iconBoxClass: "bg-violet-50 border border-violet-200/80 text-violet-700",
    titleClass: "text-[#1E1042]",
    subClass: "text-violet-950/60",
    ctaClass: "btn-gradient-violet shadow-[0_6px_16px_-4px_rgba(124,58,237,0.4)]",
    title: "No subscriptions yet",
    description: "Track OTT, cloud & recurring bills in one place.",
    ctaLabel: "Add Subscription",
    Icon: NavSubscriptionsIcon.Outline,
  },
  document: {
    cardClass: "border-[#FCE8B8] shadow-[0_4px_18px_-6px_rgba(120,53,15,0.07)]",
    iconBoxClass: "bg-[#FFF4DB] border border-[#F8DFAC] text-[#EA580C]",
    titleClass: "text-[#451A03]",
    subClass: "text-[#9A6340]",
    ctaClass: "btn-gradient-amber shadow-[0_6px_16px_-4px_rgba(234,88,12,0.4)]",
    title: "No documents yet",
    description: "Store IDs & certificates with AES-256 encryption.",
    ctaLabel: "Add Document",
    Icon: NavDocumentsIcon.Outline,
  },
};

function EmptyMiniCard({ module, onAdd }: EmptyMiniCardProps) {
  const style = EMPTY_MODULE_STYLE[module];
  const Icon = style.Icon;
  return (
    <div
      className={cn(
        "bg-white rounded-[20px] border px-5 py-6 sm:py-7 text-center space-y-2.5 animate-emi-loan-in select-none",
        style.cardClass
      )}
    >
      <div
        className={cn(
          "w-11 h-11 rounded-[14px] flex items-center justify-center mx-auto",
          style.iconBoxClass
        )}
      >
        <Icon className="w-5.5 h-5.5" />
      </div>

      <div className="space-y-0.5 max-w-sm mx-auto">
        <h3 className={cn("text-sm font-black", style.titleClass)}>
          {style.title}
        </h3>
        <p className={cn("text-[11.5px] font-medium leading-snug", style.subClass)}>
          {style.description}
        </p>
      </div>

      <div className="pt-0.5">
        <button
          type="button"
          onClick={onAdd}
          className={cn(
            "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-white text-xs font-extrabold hover:opacity-95 active:scale-95 transition-all cursor-pointer",
            style.ctaClass
          )}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{style.ctaLabel}</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Horizontal swipe row that keeps native touch swipe on mobile
 * and adds floating Left/Right arrow buttons on desktop when scrollable.
 */
function DesktopScrollRow({ children }: { children: React.ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;

    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    window.addEventListener("resize", updateScrollState);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, children]);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative group/row">
      {/* Desktop Left Edge Fade + Floating Arrow */}
      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#FDFBF7] to-transparent pointer-events-none z-10"
        />
      )}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByDirection("left")}
          aria-label="Scroll left"
          title="Previous"
          className="hidden lg:flex absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#FAF9F7] border border-[#E7E5E0] hover:border-[#D8D1C4] text-[#141210] shadow-[0_8px_22px_-4px_rgba(20,18,16,0.22)] items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 backdrop-blur-xs"
        >
          <ChevronLeft className="w-4.5 h-4.5 stroke-[2.5]" />
        </button>
      )}

      {/* Desktop Right Edge Fade + Floating Arrow */}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#FDFBF7] to-transparent pointer-events-none z-10"
        />
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByDirection("right")}
          aria-label="Scroll right"
          title="Next"
          className="hidden lg:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#FAF9F7] border border-[#E7E5E0] hover:border-[#D8D1C4] text-[#141210] shadow-[0_8px_22px_-4px_rgba(20,18,16,0.22)] items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 backdrop-blur-xs"
        >
          <ChevronRight className="w-4.5 h-4.5 stroke-[2.5]" />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className="flex gap-2.5 lg:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 scroll-px-3.5 sm:mx-0 sm:px-0 sm:scroll-px-0 pt-2 pb-5 lg:pb-7 -mt-2 -mb-4 lg:-mb-2 scroll-smooth"
      >
        {children}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   1. Garage Management Horizontal Swipe (2 full cards + peek of 3rd on mobile)
------------------------------------------------------------------------- */
interface GarageSwipeSectionProps {
  vehicles: Vehicle[];
  currency: string;
  isLoading: boolean;
  onAdd: () => void;
  onViewAll: () => void;
  onInspectVehicle: (v: Vehicle) => void;
  onDownloadOrShare?: (v: Vehicle, action: "download" | "share" | "copy_link") => void;
}

export function GarageSwipeSection({
  vehicles,
  currency,
  isLoading,
  onAdd,
  onViewAll,
  onInspectVehicle,
  onDownloadOrShare,
}: GarageSwipeSectionProps) {
  const router = useRouter();
  const activeVehicles = sortNewestFirst(
    vehicles.filter((v) => v.status !== "archived")
  );

  return (
    <section className="space-y-3">
      <DashboardSectionHeader
        module="vehicle"
        count={activeVehicles.length}
        onAdd={onAdd}
        onViewAll={onViewAll}
      />

      {isLoading ? (
        <div className="flex gap-2.5 lg:gap-4 overflow-hidden -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pt-1 pb-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-[62vw] max-w-[270px] sm:max-w-none sm:w-[235px] lg:w-[272px] shrink-0 rounded-[20px] bg-white border border-[#F7E5E9] shadow-[0_2px_18px_-4px_rgba(74,13,29,0.06)] animate-pulse overflow-hidden flex flex-col"
            >
              <div className="bg-gradient-to-b from-[#FCEEF1]/90 to-[#FDF6F7]/50 border-b border-[#F7E5E9] px-3 pt-3 pb-2.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="h-6 w-28 rounded-md bg-white/90 border border-[#ECCBD4]/70" />
                  <div className="w-6 h-6 rounded-full bg-white/80" />
                </div>
                <div className="h-20 w-full rounded-xl bg-white/55" />
              </div>
              <div className="p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-28 rounded bg-[#4A0D1D]/15" />
                    <div className="h-2.5 w-20 rounded bg-[#881337]/10" />
                  </div>
                  <div className="w-9 h-9 rounded-full bg-emerald-100/80 border-2 border-emerald-200/70 shrink-0" />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="h-10 rounded-xl bg-[#FCEEF1]/75 border border-[#F7E5E9]" />
                  <div className="h-10 rounded-xl bg-emerald-50/90 border border-emerald-100" />
                  <div className="h-10 rounded-xl bg-amber-50/90 border border-amber-100" />
                </div>
                <div className="flex items-center justify-between gap-1.5 pt-1">
                  <div className="h-7 w-24 rounded-full bg-amber-100/80 border border-amber-200/70" />
                  <div className="flex items-center gap-1.5">
                    <div className="w-7.5 h-7.5 rounded-full bg-[#FCEEF1]" />
                    <div className="w-7.5 h-7.5 rounded-full bg-[#FCEEF1]" />
                    <div className="w-7.5 h-7.5 rounded-full bg-[#881337]/25" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : activeVehicles.length === 0 ? (
        <EmptyMiniCard
          module="vehicle"
          message="No active vehicles here"
          onAdd={onAdd}
        />
      ) : (
        <DesktopScrollRow>
          {activeVehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className="w-[62vw] max-w-[270px] sm:max-w-none sm:w-[235px] lg:w-[272px] shrink-0 snap-start"
            >
              <VehicleCard
                vehicle={vehicle}
                currency={currency}
                isMenuOpen={false}
                onOpen={(v) => router.push(`/vehicles/${v.id}`)}
                onOpenDocs={(v) => router.push(`/vehicles/${v.id}?tab=documents`)}
                onToggleMenu={() => router.push(`/vehicles/${vehicle.id}`)}
                onEdit={(v) => router.push(`/vehicles/new?edit=${v.id}`)}
                onArchive={() => router.push(`/vehicles/${vehicle.id}`)}
                onDelete={() => router.push(`/vehicles/${vehicle.id}`)}
                onInspect={onInspectVehicle}
                onShareAction={onDownloadOrShare}
              />
            </div>
          ))}
        </DesktopScrollRow>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------
   2. EMI Management Horizontal Swipe (1 full card + peek of 2nd on mobile)
------------------------------------------------------------------------- */
interface EmiSwipeSectionProps {
  emis: EmiListItem[];
  currency: string;
  isLoading: boolean;
  onAdd: () => void;
  onViewAll: () => void;
  onMarkPaid: (loan: EmiListItem) => void;
  onDelete?: (loan: EmiListItem) => void;
}

export function EmiSwipeSection({
  emis,
  currency,
  isLoading,
  onAdd,
  onViewAll,
  onMarkPaid,
  onDelete,
}: EmiSwipeSectionProps) {
  const router = useRouter();
  const activeEmis = sortNewestFirst(emis.filter((e) => e.status === "active"));

  return (
    <section className="space-y-3">
      <DashboardSectionHeader
        module="emi"
        count={activeEmis.length}
        onAdd={onAdd}
        onViewAll={onViewAll}
      />

      {isLoading ? (
        <div className="flex gap-2.5 lg:gap-4 overflow-hidden -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pt-1 pb-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-[83vw] max-w-[360px] sm:w-[350px] shrink-0 h-[160px] rounded-[18px] bg-white border border-emerald-100/90 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.06)] animate-pulse p-3 flex gap-3"
            >
              <div className="w-[92px] h-full rounded-[14px] bg-gradient-to-b from-[#DCF7EA] to-[#EDF8F2] border border-emerald-100/80 shrink-0" />
              <div className="flex-1 flex flex-col justify-between py-0.5 min-w-0">
                <div className="space-y-1.5">
                  <div className="h-4 w-3/4 rounded bg-[#02361B]/15" />
                  <div className="h-3 w-1/2 rounded bg-emerald-700/10" />
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-emerald-100/90" />
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-16 rounded-full bg-[#E9F9EF]" />
                    <div className="h-7 w-24 rounded-full bg-emerald-200/80" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : activeEmis.length === 0 ? (
        <EmptyMiniCard
          module="emi"
          message="No active EMIs here"
          onAdd={onAdd}
        />
      ) : (
        <DesktopScrollRow>
          {activeEmis.map((loan) => {
            const isOverdue =
              loan.next_due_status === "overdue" ||
              (loan.days_remaining !== null &&
                loan.days_remaining !== undefined &&
                loan.days_remaining < 0);
            const isDueSoon =
              !isOverdue &&
              (loan.next_due_status === "due_soon" ||
                loan.next_due_status === "due_today" ||
                (loan.days_remaining !== null &&
                  loan.days_remaining !== undefined &&
                  loan.days_remaining <= 3));
            const visualTheme = getCategoryVisualTheme(loan.loan_category, loan.loan_name);

            return (
              <div
                key={loan.id}
                onClick={() => router.push(`/emis/${loan.id}`)}
                className="w-[83vw] max-w-[360px] sm:w-[350px] shrink-0 snap-start bg-white rounded-[18px] p-3 border border-emerald-100/90 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.07)] hover:border-emerald-200 transition-all cursor-pointer active:scale-[0.99] touch-manipulation flex items-stretch gap-3"
              >
                {/* Left Category Tile */}
                <div
                  style={{ background: visualTheme.heroGradient }}
                  className="w-[92px] shrink-0 rounded-[14px] px-2 py-2.5 flex flex-col items-center justify-center gap-2 overflow-hidden"
                >
                  <div className="w-full h-[58px] flex items-center justify-center overflow-hidden">
                    <img
                      src={visualTheme.imageUrl}
                      alt={loan.loan_category}
                      className={cn(
                        "max-h-full max-w-full object-contain pointer-events-none select-none",
                        visualTheme.isPhoto && "mix-blend-multiply scale-105"
                      )}
                      loading="lazy"
                    />
                  </div>
                  <div className="w-full text-center min-w-0">
                    <span
                      suppressHydrationWarning
                      className="font-black text-[#02361B] text-[14.5px] leading-tight block truncate"
                    >
                      {formatCurrency(loan.emi_amount, loan.currency || currency)}
                    </span>
                    <span className="text-[9.5px] font-medium text-slate-500 block leading-tight mt-0.5">
                      per month
                    </span>
                  </div>
                </div>

                {/* Right Details Column */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <Link
                        href={`/emis/${loan.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-bold text-slate-900 text-[13.5px] leading-snug truncate block hover:text-emerald-700 flex-1 min-w-0"
                      >
                        {loan.loan_name}
                      </Link>
                      <DashboardCardMoreMenu
                        theme="emerald"
                        label={`Actions for ${loan.loan_name}`}
                        onView={() => router.push(`/emis/${loan.id}`)}
                        onEdit={() => router.push(`/emis/${loan.id}?edit=1`)}
                        onMarkPaid={() => onMarkPaid(loan)}
                        onDelete={onDelete ? () => onDelete(loan) : undefined}
                      />
                    </div>

                    <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 truncate">
                      <BankLogo bankName={loan.lender_name} size="xs" />
                      <span className="font-semibold text-slate-600 truncate">
                        {loan.lender_name}
                      </span>
                      <span>•</span>
                      <span className="truncate">{loan.loan_category}</span>
                    </div>

                    {(loan.payment_method === "Auto Debit" || loan.debit_bank_name) && (
                      <div className="inline-flex items-center gap-1 text-[9.5px] font-semibold px-2 py-[2px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 max-w-full truncate">
                        <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">
                          Auto-Debit: {loan.debit_bank_name || loan.lender_name}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5 text-[10px] leading-none">
                      <span className="font-semibold text-slate-400 truncate">
                        {loan.paid_emis}/{loan.total_emis} EMIs
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-slate-700 shrink-0">
                        <Calendar className="w-3 h-3 text-sky-600 shrink-0" />
                        {loan.next_due_date || "—"}
                      </span>
                      <span className="font-bold text-slate-800 shrink-0 tabular-nums">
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
                        style={{ width: `${loan.progress_percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Bottom Pills */}
                  <div className="flex items-center justify-between gap-2">
                    {loan.days_remaining !== null && loan.days_remaining !== undefined ? (
                      <span
                        className={cn(
                          "h-7 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 rounded-full border shrink-0",
                          isOverdue
                            ? "bg-rose-100 text-rose-800 border-rose-200"
                            : isDueSoon
                            ? "bg-rose-50 text-rose-700 border-rose-200/80"
                            : "bg-amber-50 text-amber-800 border-amber-200/80"
                        )}
                      >
                        {isOverdue ? (
                          <AlertCircle className="w-3 h-3 shrink-0" />
                        ) : (
                          <Clock className="w-3 h-3 shrink-0" />
                        )}
                        {isOverdue
                          ? `${Math.abs(loan.days_remaining)}d overdue`
                          : `${loan.days_remaining}d left`}
                      </span>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkPaid(loan);
                      }}
                      className="tap-target-y h-9 sm:h-7 px-3.5 sm:px-3 rounded-full btn-gradient-glow text-white text-[11px] sm:text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 touch-manipulation"
                    >
                      <Check className="w-3 h-3 stroke-[2.8]" />
                      <span>Mark Paid</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </DesktopScrollRow>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------
   3. Subscriptions Horizontal Swipe (1 full card + peek of 2nd on mobile)
------------------------------------------------------------------------- */
interface SubscriptionSwipeSectionProps {
  subscriptions: Subscription[];
  currency: string;
  isLoading: boolean;
  onAdd: () => void;
  onViewAll: () => void;
  onRecordPayment: (sub: Subscription) => void;
  onDelete?: (sub: Subscription) => void;
}

export function SubscriptionSwipeSection({
  subscriptions,
  currency,
  isLoading,
  onAdd,
  onViewAll,
  onRecordPayment,
  onDelete,
}: SubscriptionSwipeSectionProps) {
  const router = useRouter();
  const activeSubs = sortNewestFirst(
    subscriptions.filter((s) => s.status === "active")
  );

  return (
    <section className="space-y-3">
      <DashboardSectionHeader
        module="subscription"
        count={activeSubs.length}
        onAdd={onAdd}
        onViewAll={onViewAll}
      />

      {isLoading ? (
        <div className="flex gap-2.5 lg:gap-4 overflow-hidden -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pt-1 pb-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-[83vw] max-w-[350px] sm:w-[340px] shrink-0 h-[126px] rounded-[18px] bg-white border border-violet-100/90 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.06)] animate-pulse p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EFE7FE] border border-violet-200/70 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-2/3 rounded bg-[#1E1042]/15" />
                  <div className="h-3 w-1/3 rounded bg-violet-700/10" />
                </div>
                <div className="w-10 h-10 rounded-full bg-[#EFE7FE] border-2 border-violet-200/80 shrink-0" />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-violet-100/60">
                <div className="h-4 w-24 rounded bg-[#1E1042]/15" />
                <div className="h-7 w-24 rounded-full bg-violet-200/80" />
              </div>
            </div>
          ))}
        </div>
      ) : activeSubs.length === 0 ? (
        <EmptyMiniCard
          module="subscription"
          message="No active subscriptions here"
          onAdd={onAdd}
        />
      ) : (
        <DesktopScrollRow>
          {activeSubs.map((sub) => {
            const subCurrency = sub.currency || currency;
            const days = computeSubscriptionDaysUntil(sub.next_payment_date);
            const brandTheme = getSubscriptionVisualTheme({
              name: sub.name,
              merchant: sub.merchant,
              categoryName: sub.category?.name,
              websiteUrl: sub.website_url,
            });
            const isOverdue = typeof days === "number" && days < 0;

            return (
              <div
                key={sub.id}
                onClick={() => router.push(`/subscriptions/${sub.id}`)}
                className="w-[83vw] max-w-[350px] sm:w-[340px] shrink-0 snap-start bg-white rounded-[18px] px-3.5 py-3 border border-violet-100/90 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.07)] hover:border-violet-200 transition-all cursor-pointer active:scale-[0.99] touch-manipulation"
              >
                {/* Row 1 */}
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
                        <span className="font-bold text-[#1E1042] text-[14px] leading-tight truncate">
                          {sub.name}
                        </span>
                        {sub.source === "myvello_billing" && (
                          <span className="text-[9px] font-bold px-1.5 py-[1px] rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            Free slot
                          </span>
                        )}
                        {isOverdue && (
                          <span className="text-[9px] font-bold px-1.5 py-[1px] rounded-full bg-rose-100 text-rose-700 border border-rose-200 shrink-0">
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
                        {sub.category?.name || brandTheme.shortLabel}
                      </p>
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
                    <DashboardCardMoreMenu
                      theme="violet"
                      label={`Actions for ${sub.name}`}
                      onView={() => router.push(`/subscriptions/${sub.id}`)}
                      onEdit={() => router.push(`/subscriptions/${sub.id}?edit=1`)}
                      onMarkPaid={() => onRecordPayment(sub)}
                      onDelete={onDelete ? () => onDelete(sub) : undefined}
                    />
                  </div>
                </div>

                {/* Row 2 */}
                <div className="mt-2.5 pt-2.5 border-t border-slate-100/90 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5 leading-none">
                      <span
                        suppressHydrationWarning
                        className="font-black text-[#1E1042] text-[15px] tracking-tight"
                      >
                        {formatCurrency(sub.amount, subCurrency)}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        {getBillingCycleLabel(sub.billing_cycle, true)}
                      </span>
                      {sub.source === "myvello_billing" &&
                        (sub.payment_method || "").toLowerCase().includes("admin") && (
                          <span className="inline-flex items-center px-1.5 py-[2px] rounded-full bg-amber-50 text-amber-700 border border-amber-200/90 text-[8.5px] font-extrabold leading-none whitespace-nowrap">
                            Admin Promo
                          </span>
                        )}
                    </div>
                    <div className="flex items-center gap-1 text-[10.5px] font-medium text-slate-500 mt-1">
                      <Calendar className="w-3 h-3 text-[#7C3AED] shrink-0" />
                      <span className="truncate">
                        Due {formatSubscriptionDate(sub.next_payment_date)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRecordPayment(sub);
                    }}
                    className="tap-target-y h-9 sm:h-7.5 px-3.5 sm:px-3 rounded-full btn-gradient-violet text-white text-[11px] sm:text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 touch-manipulation"
                  >
                    <Check className="w-3 h-3 stroke-[2.8]" />
                    <span>Mark Paid</span>
                  </button>
                </div>
              </div>
            );
          })}
        </DesktopScrollRow>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------
   4. Documents Vault Horizontal Swipe (2 full cards + peek of 3rd on mobile)
------------------------------------------------------------------------- */
interface DocumentsSwipeSectionProps {
  documents: VaultDocument[];
  isLoading: boolean;
  onAdd: () => void;
  onViewAll: () => void;
  onQuickView: (doc: VaultDocument) => void;
}

export function DocumentsSwipeSection({
  documents,
  isLoading,
  onAdd,
  onViewAll,
  onQuickView,
}: DocumentsSwipeSectionProps) {
  const router = useRouter();
  const activeDocs = sortNewestFirst(
    documents.filter((d) => d.status !== "archived")
  );
  const { isBlurred: isDocPrivacyBlurred } = useDocumentPrivacyBlur();

  return (
    <section className="space-y-3">
      <DashboardSectionHeader
        module="document"
        count={activeDocs.length}
        onAdd={onAdd}
        onViewAll={onViewAll}
      />

      {isLoading ? (
        <div className="flex gap-2.5 lg:gap-4 overflow-hidden -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pt-1 pb-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-[62vw] max-w-[270px] sm:max-w-none sm:w-[235px] lg:w-[272px] shrink-0 h-[282px] rounded-[20px] bg-white border border-amber-100/90 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.06)] animate-pulse overflow-hidden flex flex-col"
            >
              <div className="h-[136px] w-full bg-gradient-to-b from-[#FFF3EB] to-[#FFFBF2] border-b border-amber-100/80" />
              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-16 rounded-full bg-amber-100/90 border border-amber-200/70" />
                  <div className="h-4 w-3/4 rounded bg-[#451A03]/15" />
                  <div className="h-3 w-1/2 rounded bg-orange-700/10" />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <div className="h-7 flex-1 rounded-full bg-[#FFF3EB] border border-orange-200/70" />
                  <div className="h-7 flex-1 rounded-full bg-orange-200/80" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : activeDocs.length === 0 ? (
        <EmptyMiniCard
          module="document"
          message="No active documents here"
          onAdd={onAdd}
        />
      ) : (
        <DesktopScrollRow>
          {activeDocs.map((doc) => (
            <div
              key={doc.id}
              className="w-[62vw] max-w-[270px] sm:max-w-none sm:w-[235px] lg:w-[272px] shrink-0 snap-start"
            >
              <DocumentCard
                doc={doc}
                viewMode="grid"
                thumbnailHeightClassName="h-[136px]"
                isBlurred={isDocPrivacyBlurred}
                isMenuOpen={false}
                copiedId={null}
                downloadingId={null}
                animate={false}
                onOpen={(d) => router.push(`/documents/${d.id}`)}
                onQuickView={onQuickView}
                onShare={(d) => router.push(`/documents/${d.id}`)}
                onDownload={(d) => router.push(`/documents/${d.id}`)}
                onCopyNumber={() => {}}
                onToggleMenu={() => router.push(`/documents/${doc.id}`)}
                onEdit={(d) => router.push(`/documents/new?edit=${d.id}`)}
                onArchiveOrRestore={() => router.push(`/documents/${doc.id}`)}
                onDelete={() => router.push(`/documents/${doc.id}`)}
              />
            </div>
          ))}
        </DesktopScrollRow>
      )}
    </section>
  );
}
