"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  ArrowRight,
  Car,
  Bike,
  Truck,
} from "@/components/icons/SolarIcons";
import type { Vehicle } from "@/types/vehicle";
import { getVehicleDisplayTitle } from "@/lib/vehicles/presets";
import { buildVehicleThumbnailGradient } from "@/lib/vehicles/tintGradient";
import { cn } from "@/lib/utils";

interface CalendarEvent {
  id: string;
  vehicleId: number;
  title: string;
  plate: string;
  label: string;
  dateYmd: string;
  day: number;
  isOverdue: boolean;
  vehicleClass: string;
  imageUrl: string | null;
  dominantTint?: string | null;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatCalendarDateLabel(day: number, month: number, year: number): string {
  const dd = String(day).padStart(2, "0");
  const mon = SHORT_MONTHS[(month - 1 + 12) % 12] || "";
  return `${dd} ${mon}, ${year}`;
}

function VehicleThumbFallback({ vehicleClass }: { vehicleClass: string }) {
  if (vehicleClass === "two_wheeler") {
    return <Bike className="w-5 h-5 text-[#881337]" />;
  }
  if (vehicleClass === "commercial_goods") {
    return <Truck className="w-5 h-5 text-amber-700" />;
  }
  return <Car className="w-5 h-5 text-[#881337]" />;
}

export function VehicleMiniCalendarSkeleton() {
  return (
    <div className="bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(74,13,29,0.10)] border border-[#F7E5E9] overflow-hidden animate-pulse">
      {/* Curved Maroon Header Skeleton */}
      <div className="h-[68px] bg-gradient-to-r from-[#9F1239] via-[#881337] to-[#4A0D1D] px-4 flex items-center justify-between">
        <div className="w-8 h-8 rounded-full bg-white/15" />
        <div className="h-4.5 w-32 rounded-full bg-white/25" />
        <div className="w-8 h-8 rounded-full bg-white/15" />
      </div>

      {/* Calendar Body Skeleton */}
      <div className="px-4 pt-3 pb-4">
        <div className="grid grid-cols-7 gap-1 mb-2.5">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-3 w-6 mx-auto rounded bg-[#F7E5E9]/85" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 gap-x-1">
          {Array.from({ length: 35 }).map((_, idx) => (
            <div key={idx} className="h-8.5 w-8.5 mx-auto rounded-full bg-[#FCEEF1]/90" />
          ))}
        </div>

        {/* Scheduled Renewal Rows Skeleton */}
        <div className="mt-4 space-y-2">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="px-3.5 py-2.5 rounded-[18px] bg-[#FDF6F7]/90 border border-[#F7E5E9]/75 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-[#F0D5DC]/85 rounded w-28" />
                  <div className="h-2.5 bg-[#F7E5E9]/80 rounded w-24" />
                </div>
              </div>
              <div className="space-y-1 flex flex-col items-end shrink-0">
                <div className="h-3.5 bg-[#F7E5E9] rounded w-14" />
                <div className="h-2.5 bg-[#FCEEF1] rounded w-9" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VehicleMiniCalendar({
  vehicles,
  isLoading,
}: {
  vehicles: Vehicle[];
  isLoading?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `vehicleMiniCalGrad-${uid}`;
  const glowId = `vehicleMiniCalGlow-${uid}`;

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());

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
    const map: Record<number, CalendarEvent[]> = {};
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    vehicles.forEach((v) => {
      if (v.status !== "active") return;
      const dates: Array<{ label: string; date?: string | null }> = [
        { label: "Insurance", date: v.insurance_valid_upto },
        { label: "PUC", date: v.puc_valid_upto },
        { label: "RC Validity", date: v.rc_valid_upto },
      ];
      if (v.is_commercial) {
        dates.push(
          { label: "Fitness (FC)", date: v.fitness_valid_upto },
          { label: "Permit", date: v.permit_valid_upto },
          { label: "Road Tax", date: v.tax_valid_upto }
        );
      }

      if (Array.isArray(v.milestone_dates)) {
        v.milestone_dates.forEach((m) => {
          if (m?.label && m?.date) {
            dates.push({ label: m.label, date: m.date });
          }
        });
      }

      dates.forEach((d) => {
        if (!d.date) return;
        const dateYmd = String(d.date).trim().slice(0, 10);
        const parsed = new Date(`${dateYmd}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return;
        if (parsed.getFullYear() === year && parsed.getMonth() + 1 === month) {
          const day = parsed.getDate();
          if (!map[day]) map[day] = [];
          map[day].push({
            id: `${v.id}-${d.label}-${dateYmd}`,
            vehicleId: v.id,
            title: getVehicleDisplayTitle(v),
            plate: v.formatted_plate,
            label: d.label,
            dateYmd,
            day,
            isOverdue: parsed.getTime() < todayStart.getTime(),
            vehicleClass: v.vehicle_class,
            imageUrl: v.image_url || null,
            dominantTint: v.dominant_tint || null,
          });
        }
      });
    });

    return map;
  }, [vehicles, year, month]);

  if (isLoading) {
    return <VehicleMiniCalendarSkeleton />;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const startDayOffset = new Date(year, month - 1, 1).getDay();
  const displayedEvents = selectedDay ? eventsByDay[selectedDay] || [] : [];

  return (
    <div className="animate-emi-calendar-in bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(74,13,29,0.10)] border border-[#F7E5E9] overflow-hidden transition-all">
      {/* Curved Wave Maroon Month Header (Exact match to EMI MiniCalendar) */}
      <div className="relative px-4 pt-3.5 pb-5.5 text-white select-none">
        <svg
          viewBox="0 0 360 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={gradId} x1="4%" y1="10%" x2="96%" y2="85%">
              <stop offset="0%" stopColor="#BE123C" />
              <stop offset="38%" stopColor="#881337" />
              <stop offset="72%" stopColor="#6B0F2B" />
              <stop offset="100%" stopColor="#4A0D1D" />
            </linearGradient>
            <radialGradient id={glowId} cx="10%" cy="88%" r="42%" fx="8%" fy="88%">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.48" />
              <stop offset="50%" stopColor="#E11D48" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#881337" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${glowId}-depth`} cx="88%" cy="22%" r="35%">
              <stop offset="0%" stopColor="#2A0510" stopOpacity="0.44" />
              <stop offset="65%" stopColor="#4A0D1D" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#4A0D1D" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${gradId}-clip`}>
              <path d="M 0,0 L 360,0 L 360,75 C 346,65 330,61 312,61 C 274,61 228,73 176,73 C 124,73 78,60 46,60 C 26,60 12,66 0,75 Z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${gradId}-clip)`}>
            {/* Base diagonal maroon gradient */}
            <rect x="0" y="0" width="360" height="80" fill={`url(#${gradId})`} />
            {/* Left-bottom vibrant rose-maroon glow */}
            <rect x="0" y="0" width="360" height="80" fill={`url(#${glowId})`} />
            {/* Right-upper deep burgundy depth */}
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
            <CalendarIcon className="w-4.5 h-4.5 text-white/95 stroke-[2]" />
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
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#9E848B] mb-2">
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
            const isOverdue = dayItems.some((it) => it.isOverdue);
            const hasEvent = dayItems.length > 0;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                style={
                  isSelected
                    ? {
                        background:
                          "linear-gradient(145deg, #9F1239 0%, #6B0F2B 60%, #4A0D1D 100%)",
                      }
                    : undefined
                }
                className={cn(
                  "h-9 w-9 mx-auto rounded-full flex items-center justify-center text-[12.5px] transition-all relative cursor-pointer touch-manipulation active:scale-90",
                  isSelected
                    ? "text-white font-extrabold shadow-[0_4px_12px_-2px_rgba(74,13,29,0.45)]"
                    : isOverdue
                    ? "bg-rose-50 text-rose-700 font-bold ring-1 ring-rose-200/70"
                    : hasEvent
                    ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold hover:bg-[#F5D5DC]/85"
                    : "text-[#2A0E16] font-semibold hover:bg-[#FDF6F7]"
                )}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Bottom Selected Date Scheduled Renewals List */}
        {displayedEvents.length > 0 ? (
          <div className="mt-4 space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
            {displayedEvents.map((item) => {
              const thumbBg = buildVehicleThumbnailGradient(
                item.dominantTint,
                Boolean(item.imageUrl)
              ).background;
              return (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 rounded-[18px] bg-[#FDF6F7] border border-[#F7E5E9]/85 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Square Vehicle Thumbnail + Pastel Tint Gradient (Borderless) */}
                    <div
                      style={{ background: thumbBg }}
                      className="w-11 h-11 rounded-[12px] p-1 overflow-hidden shrink-0 flex items-center justify-center select-none"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="max-h-full max-w-full object-contain select-none pointer-events-none"
                          loading="lazy"
                        />
                      ) : (
                        <VehicleThumbFallback vehicleClass={item.vehicleClass} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-extrabold text-[#4A0D1D] truncate leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#8F5A66] truncate mt-0.5">
                        Due on {formatCalendarDateLabel(item.day, month, year)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        "text-[12.5px] font-black leading-snug",
                        item.isOverdue ? "text-rose-600" : "text-[#881337]"
                      )}
                    >
                      {item.label}
                    </p>
                    <Link
                      href={`/vehicles/${item.vehicleId}?tab=documents`}
                      className="text-[11.5px] font-extrabold text-[#881337] hover:text-[#4A0D1D] inline-flex items-center gap-0.5 mt-0.5 transition-colors"
                    >
                      <span>View</span>
                      <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 px-3.5 py-2.5 rounded-[16px] bg-[#FDF6F7] border border-[#F7E5E9]/75 text-center">
            <p className="text-[11.5px] font-semibold text-[#8F5A66]">
              {selectedDay !== null
                ? `No vehicle renewals on ${formatCalendarDateLabel(selectedDay, month, year)}`
                : (() => {
                    const monthTotal = Object.values(eventsByDay).reduce((sum, list) => sum + list.length, 0);
                    return monthTotal === 0
                      ? `No vehicle renewals in ${MONTH_NAMES[month - 1]} ${year}`
                      : `Select a highlighted date to view ${monthTotal} ${monthTotal === 1 ? "renewal" : "renewals"}`;
                  })()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
