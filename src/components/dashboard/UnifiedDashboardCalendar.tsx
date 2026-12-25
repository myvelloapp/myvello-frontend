"use client";

import React, { useState, useMemo, useId } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ArrowRight, Car, CreditCard, Repeat, FileText } from "@/components/icons/SolarIcons";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { cn } from "@/lib/utils";
import { useDocumentPrivacyBlur } from "@/hooks/useDocumentPrivacyBlur";
import {
  DASHBOARD_MODULE_META,
  formatShortDueDate,
  type DashboardDueItem,
} from "@/components/dashboard/dashboardTypes";
import type { GroupFeatureType } from "@/lib/groupFeatures";

interface UnifiedDashboardCalendarProps {
  items: DashboardDueItem[];
  activeModules: GroupFeatureType[];
  isLoading?: boolean;
  onSelectItem?: () => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Exact curved-wave MiniCalendar matching EMI / Garage / Subscriptions / Documents,
 * themed in Dashboard Obsidian + Metallic Gold with accurate 4-module color dots.
 */
export function UnifiedDashboardCalendar({
  items,
  activeModules,
  isLoading,
  onSelectItem,
}: UnifiedDashboardCalendarProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `dashMiniCalGrad-${uid}`;
  const glowId = `dashMiniCalGlow-${uid}`;

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());
  const { isBlurred: isDocPrivacyBlurred } = useDocumentPrivacyBlur();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  const navigateMonth = (delta: number) => {
    const target = new Date(year, month - 1 + delta, 1);
    const now = new Date();
    const isCurrentMonth =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth();
    setCurrentDate(target);
    setSelectedDay(isCurrentMonth ? now.getDate() : null);
  };

  const eventsByDay = useMemo(() => {
    const map: Record<number, DashboardDueItem[]> = {};
    for (const item of items) {
      if (!item.dueDateIso) continue;
      const d = new Date(
        item.dueDateIso.length === 10 ? `${item.dueDateIso}T00:00:00` : item.dueDateIso
      );
      if (Number.isNaN(d.getTime())) continue;
      if (d.getFullYear() === year && d.getMonth() + 1 === month) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(item);
      }
    }
    return map;
  }, [items, year, month]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(20,18,16,0.10)] border border-[#E7E5E0] overflow-hidden animate-pulse">
        <div className="h-[68px] bg-gradient-to-r from-[#292524] via-[#1C1917] to-[#0A0908]" />
        <div className="px-4 pt-3 pb-4 space-y-3">
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-3 w-7 mx-auto rounded bg-stone-200/80" />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-2 gap-x-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-8.5 w-8.5 mx-auto rounded-full bg-stone-100/90" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const startDayOffset = new Date(year, month - 1, 1).getDay();
  const displayedEvents = selectedDay ? eventsByDay[selectedDay] || [] : [];
  const selectedLabel = selectedDay
    ? `${selectedDay} ${SHORT_MONTHS[month - 1]}, ${year}`
    : `${MONTH_NAMES[month - 1]} ${year}`;

  return (
    <div className="animate-emi-calendar-in bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(20,18,16,0.10)] border border-[#E7E5E0] overflow-hidden transition-all">
      {/* Curved Wave Obsidian + Gold Month Header (Exact match to EMI/Garage MiniCalendar) */}
      <div className="relative px-4 pt-3.5 pb-5.5 text-white select-none">
        <svg
          viewBox="0 0 360 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={gradId} x1="4%" y1="10%" x2="96%" y2="85%">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="32%" stopColor="#6B3B0A" />
              <stop offset="68%" stopColor="#261A0E" />
              <stop offset="100%" stopColor="#090806" />
            </linearGradient>
            <radialGradient id={glowId} cx="10%" cy="88%" r="44%" fx="8%" fy="88%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.62" />
              <stop offset="48%" stopColor="#D97706" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#1C1917" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${glowId}-depth`} cx="88%" cy="22%" r="38%">
              <stop offset="0%" stopColor="#050403" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#0A0908" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0A0908" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${gradId}-clip`}>
              <path d="M 0,0 L 360,0 L 360,75 C 346,65 330,61 312,61 C 274,61 228,73 176,73 C 124,73 78,60 46,60 C 26,60 12,66 0,75 Z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${gradId}-clip)`}>
            <rect x="0" y="0" width="360" height="80" fill={`url(#${gradId})`} />
            <rect x="0" y="0" width="360" height="80" fill={`url(#${glowId})`} />
            <rect x="0" y="0" width="360" height="80" fill={`url(#${glowId}-depth)`} />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigateMonth(-1)}
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>

          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4.5 h-4.5 text-amber-300 stroke-[2]" />
            <span className="text-[15px] font-bold tracking-tight text-white">
              {MONTH_NAMES[month - 1]} {year}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigateMonth(1)}
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Next month"
          >
            <ChevronRight className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
        </div>
      </div>

      {/* Calendar Body */}
      <div className="px-4 pt-1 pb-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 mb-2">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center text-xs">
          {Array.from({ length: startDayOffset }).map((_, i) => (
            <div key={`blank-${i}`} className="h-9 w-9 mx-auto" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayItems = eventsByDay[day] || [];
            const isSelected = selectedDay === day;
            const hasEvent = dayItems.length > 0;
            const uniqueMods = Array.from(new Set(dayItems.map((it) => it.module)));

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                style={
                  isSelected
                    ? {
                        background:
                          "linear-gradient(145deg, #3A3224 0%, #1C1917 60%, #0A0908 100%)",
                        boxShadow: "0 4px 12px -2px rgba(20, 18, 16, 0.45)",
                      }
                    : undefined
                }
                className={cn(
                  "h-9 w-9 mx-auto rounded-full flex flex-col items-center justify-center font-bold transition-all cursor-pointer relative touch-manipulation active:scale-92",
                  isSelected
                    ? "text-white"
                    : hasEvent
                    ? "bg-[#F4F1EB] text-[#141210] hover:bg-[#EAE5DB]"
                    : "text-[#1C1917]/80 hover:bg-stone-100"
                )}
              >
                <span className="leading-none text-[12px] tabular-nums">{day}</span>
                {uniqueMods.length > 0 && (
                  <span className="absolute bottom-1 flex items-center gap-[2px]">
                    {uniqueMods.slice(0, 4).map((mod) => (
                      <span
                        key={mod}
                        className="w-[4px] h-[4px] rounded-full"
                        style={{
                          backgroundColor: isSelected
                            ? "#FBBF24"
                            : DASHBOARD_MODULE_META[mod].dotColor,
                        }}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Minimal 4-Module Legend Strip */}
        <div className="mt-3 pt-2.5 border-t border-[#F0EEEA] flex items-center justify-center gap-3 flex-wrap">
          {activeModules.map((mod) => (
            <span
              key={mod}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: DASHBOARD_MODULE_META[mod].dotColor }}
              />
              {DASHBOARD_MODULE_META[mod].shortTag}
            </span>
          ))}
        </div>

        {/* Selected Day Dues List / Exact Empty-State Pill */}
        <div className="mt-3 space-y-2">
          {displayedEvents.length === 0 ? (
            <div className="py-2.5 px-3 rounded-[16px] bg-[#FAF9F7] border border-[#ECEAE4] text-center text-[11.5px] font-semibold text-slate-500">
              No scheduled dues on {selectedLabel}
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
              {displayedEvents.map((ev) => {
                const meta = DASHBOARD_MODULE_META[ev.module];
                return (
                  <Link
                    key={ev.key}
                    href={ev.href}
                    onClick={onSelectItem}
                    style={{ borderColor: "#E7E5E0" }}
                    className="px-3.5 py-2.5 rounded-[18px] bg-[#FAF9F7] hover:bg-[#F2EFE9] border border-[#E7E5E0] flex items-center justify-between gap-2.5 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Real Rounded Square Thumbnail matching EMI/Garage Calendar Rows */}
                      <div
                        style={{ background: ev.gradientBg }}
                        className="w-11 h-11 rounded-[12px] overflow-hidden shrink-0 flex items-center justify-center border border-white/80 shadow-2xs"
                      >
                        {ev.docMeta ? (
                          <EncryptedThumbnail
                            documentId={ev.docMeta.documentId}
                            file={ev.docMeta.file}
                            presetType={ev.docMeta.presetType}
                            title={ev.docMeta.title}
                            isBlurred={isDocPrivacyBlurred}
                            className="w-full h-full"
                            iconClassName="w-4 h-4"
                          />
                        ) : ev.subMeta ? (
                          <SubscriptionLogo
                            name={ev.subMeta.name}
                            merchant={ev.subMeta.merchant}
                            logoUrl={ev.subMeta.logoUrl}
                            websiteUrl={ev.subMeta.websiteUrl}
                            categoryName={ev.subMeta.categoryName}
                            size="sm"
                          />
                        ) : ev.imageUrl ? (
                          <img
                            src={ev.imageUrl}
                            alt={ev.title}
                            className={cn(
                              "w-full h-full object-contain p-0.5 pointer-events-none select-none",
                              ev.isPhotoBlend && "mix-blend-multiply"
                            )}
                          />
                        ) : ev.module === "vehicle" ? (
                          <Car className="w-5 h-5 text-[#881337]" />
                        ) : ev.module === "emi" ? (
                          <CreditCard className="w-5 h-5 text-emerald-700" />
                        ) : ev.module === "subscription" ? (
                          <Repeat className="w-5 h-5 text-violet-700" />
                        ) : (
                          <FileText className="w-5 h-5 text-[#C2410C]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-extrabold text-[#141210] truncate leading-snug">
                          {ev.title}
                        </p>
                        <p className="text-[10.5px] font-medium text-slate-500 truncate mt-0.5">
                          Due on {ev.dueDateIso ? formatShortDueDate(ev.dueDateIso) : selectedLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end justify-center shrink-0">
                      <span
                        suppressHydrationWarning
                        className="text-[12.5px] font-black leading-tight tabular-nums"
                        style={{ color: meta.dotColor }}
                      >
                        {ev.primaryText}
                      </span>
                      <span
                        className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold mt-0.5 group-hover:translate-x-0.5 transition-transform"
                        style={{ color: meta.dotColor }}
                      >
                        <span>View</span>
                        <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
