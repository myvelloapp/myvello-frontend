"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "@/components/icons/SolarIcons";
import type { VaultDocument } from "@/types/document";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { cn } from "@/lib/utils";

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

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface DocumentCalendarEvent {
  doc: VaultDocument;
  ymd: string;
  label: string;
  isOverdue: boolean;
  daysDiff: number;
}

function toYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function diffDaysFromYmd(targetYmd: string, todayYmd: string): number {
  const [ty, tm, td] = targetYmd.split("-").map(Number);
  const [ny, nm, nd] = todayYmd.split("-").map(Number);
  if (!ty || !tm || !td || !ny || !nm || !nd) return 0;
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const todayUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((targetUtc - todayUtc) / 86_400_000);
}

function formatCalendarDateLabel(day: number, month: number, year: number): string {
  const dd = String(day).padStart(2, "0");
  const mon = SHORT_MONTHS[(month - 1 + 12) % 12] || "";
  return `${dd} ${mon}, ${year}`;
}

function formatDayStatus(ev: DocumentCalendarEvent): { text: string; toneClass: string } {
  if (ev.isOverdue) {
    return {
      text: ev.label === "Expiry" ? "Expired" : "Overdue",
      toneClass: "text-rose-600",
    };
  }
  if (ev.daysDiff === 0) {
    return { text: "Today", toneClass: "text-[#EA580C]" };
  }
  if (ev.daysDiff === 1) {
    return { text: "Tomorrow", toneClass: "text-[#EA580C]" };
  }
  return {
    text: `${ev.daysDiff}d left`,
    toneClass: ev.daysDiff <= 30 ? "text-[#C2410C]" : "text-[#EA580C]",
  };
}

export function DocumentMiniCalendarSkeleton() {
  return (
    <div className="bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(74,20,3,0.10)] border border-amber-100/90 overflow-hidden animate-pulse">
      {/* Curved Orange Header Skeleton */}
      <div className="h-[68px] bg-gradient-to-r from-[#FF7A00] to-[#7A2002] px-4 flex items-center justify-between">
        <div className="w-8 h-8 rounded-full bg-white/15" />
        <div className="h-4.5 w-32 rounded-full bg-white/25" />
        <div className="w-8 h-8 rounded-full bg-white/15" />
      </div>

      {/* Calendar Body Skeleton */}
      <div className="px-4 pt-3 pb-4">
        <div className="grid grid-cols-7 gap-1 mb-2.5">
          {WEEKDAYS.map((day) => (
            <div key={day} className="h-3 w-6 mx-auto rounded bg-[#FFEDD5]/85" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 gap-x-1">
          {Array.from({ length: 35 }).map((_, idx) => (
            <div key={idx} className="h-8.5 w-8.5 mx-auto rounded-full bg-[#FFF0E0]/90" />
          ))}
        </div>

        {/* Scheduled Document Rows Skeleton */}
        <div className="mt-4 space-y-2">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="px-3.5 py-2.5 rounded-[18px] bg-[#FFF7ED]/80 border border-[#FFEDD5]/75 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-[#FCDCB8]/85 rounded w-28" />
                  <div className="h-2.5 bg-[#FFE9CF]/80 rounded w-24" />
                </div>
              </div>
              <div className="space-y-1 flex flex-col items-end shrink-0">
                <div className="h-3.5 bg-orange-200/70 rounded w-14" />
                <div className="h-2.5 bg-orange-100 rounded w-9" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface DocumentMiniCalendarProps {
  documents: VaultDocument[];
  isExternalLoading?: boolean;
  isBlurred?: boolean;
  onSelectEvent?: (doc: VaultDocument) => void;
}

export function DocumentMiniCalendar({
  documents,
  isExternalLoading = false,
  isBlurred = false,
  onSelectEvent,
}: DocumentMiniCalendarProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `doc-cal-grad-${uid}`;

  const [today] = useState(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  });

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => ({
    year: today.year,
    month: today.month,
  }));

  const [selectedDay, setSelectedDay] = useState<number | null>(today.day);

  const todayYmd = useMemo(
    () => toYmd(today.year, today.month, today.day),
    [today]
  );

  // Map YYYY-MM-DD -> deduplicated milestone events for active documents
  const eventMap = useMemo(() => {
    const map = new Map<string, DocumentCalendarEvent[]>();

    for (const doc of documents) {
      if (doc.status !== "active") continue;

      const milestones: Array<{ ymd: string; label: string }> = [];

      if (doc.expiry_date) {
        milestones.push({
          ymd: String(doc.expiry_date).slice(0, 10),
          label: "Expiry",
        });
      }
      if (doc.next_renewal_date) {
        milestones.push({
          ymd: String(doc.next_renewal_date).slice(0, 10),
          label: "Update Due",
        });
      }
      for (const custom of doc.custom_dates || []) {
        if (custom?.date) {
          milestones.push({
            ymd: String(custom.date).slice(0, 10),
            label: custom.label?.trim() || "Reminder",
          });
        }
      }

      const seenDocDates = new Set<string>();
      for (const item of milestones) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.ymd)) continue;
        if (seenDocDates.has(item.ymd)) continue;
        seenDocDates.add(item.ymd);

        const daysDiff = diffDaysFromYmd(item.ymd, todayYmd);
        const list = map.get(item.ymd) || [];
        list.push({
          doc,
          ymd: item.ymd,
          label: item.label,
          isOverdue: daysDiff < 0,
          daysDiff,
        });
        map.set(item.ymd, list);
      }
    }

    return map;
  }, [documents, todayYmd]);

  const monthMetrics = useMemo(() => {
    const daysInMonth = new Date(viewMonth.year, viewMonth.month, 0).getDate();
    const firstWeekday = new Date(viewMonth.year, viewMonth.month - 1, 1).getDay();
    return { daysInMonth, firstWeekday };
  }, [viewMonth]);

  if (isExternalLoading && documents.length === 0) {
    return <DocumentMiniCalendarSkeleton />;
  }

  const effectiveSelectedDay =
    selectedDay !== null ? Math.min(selectedDay, monthMetrics.daysInMonth) : null;
  const selectedYmd =
    effectiveSelectedDay !== null
      ? toYmd(viewMonth.year, viewMonth.month, effectiveSelectedDay)
      : null;
  const selectedEvents = selectedYmd ? eventMap.get(selectedYmd) || [] : [];
  const selectedFormattedDate =
    effectiveSelectedDay !== null
      ? formatCalendarDateLabel(
          effectiveSelectedDay,
          viewMonth.month,
          viewMonth.year
        )
      : "";
  const monthTitle = `${MONTH_NAMES[viewMonth.month - 1]} ${viewMonth.year}`;

  const goToPrevMonth = () => {
    const nextMonth = viewMonth.month === 1 ? 12 : viewMonth.month - 1;
    const nextYear = viewMonth.month === 1 ? viewMonth.year - 1 : viewMonth.year;
    setViewMonth({ year: nextYear, month: nextMonth });
    setSelectedDay(
      nextYear === today.year && nextMonth === today.month ? today.day : null
    );
  };

  const goToNextMonth = () => {
    const nextMonth = viewMonth.month === 12 ? 1 : viewMonth.month + 1;
    const nextYear = viewMonth.month === 12 ? viewMonth.year + 1 : viewMonth.year;
    setViewMonth({ year: nextYear, month: nextMonth });
    setSelectedDay(
      nextYear === today.year && nextMonth === today.month ? today.day : null
    );
  };

  return (
    <div className="animate-emi-calendar-in bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(74,20,3,0.10)] border border-amber-100/90 overflow-hidden transition-all">
      {/* Curved Wave Orange Month Header matching EMI MiniCalendar */}
      <div className="relative px-4 pt-3.5 pb-5.5 text-white select-none">
        {/* SVG Wavy Scalloped Shape with Single Clean Left-to-Right Orange Gradient */}
        <svg
          viewBox="0 0 360 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="25%" x2="100%" y2="75%">
              <stop offset="0%" stopColor="#FF7A00" />
              <stop offset="100%" stopColor="#7A2002" />
            </linearGradient>
          </defs>
          <path
            d="M 0,0 L 360,0 L 360,75 C 346,65 330,61 312,61 C 274,61 228,73 176,73 C 124,73 78,60 46,60 C 26,60 12,66 0,75 Z"
            fill={`url(#${gradId})`}
          />
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={goToPrevMonth}
            aria-label="Previous month"
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
          >
            <ChevronLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>

          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4.5 h-4.5 text-white/95 stroke-[2]" />
            <span className="text-[15px] font-bold tracking-tight text-white">
              {monthTitle}
            </span>
          </div>

          <button
            type="button"
            onClick={goToNextMonth}
            aria-label="Next month"
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
          >
            <ChevronRight className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
        </div>
      </div>

      {/* Calendar Body */}
      <div className="px-4 pt-1 pb-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#9E8778] mb-2">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center text-xs">
          {Array.from({ length: monthMetrics.firstWeekday }).map((_, idx) => (
            <div key={`blank-${idx}`} className="h-9 w-9 mx-auto" />
          ))}

          {Array.from({ length: monthMetrics.daysInMonth }, (_, i) => i + 1).map(
            (day) => {
              const ymd = toYmd(viewMonth.year, viewMonth.month, day);
              const dayEvents = eventMap.get(ymd) || [];
              const hasEvent = dayEvents.length > 0;
              const isOverdue = dayEvents.some((ev) => ev.isOverdue);
              const isSelected = effectiveSelectedDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  aria-label={`${formatCalendarDateLabel(
                    day,
                    viewMonth.month,
                    viewMonth.year
                  )}${
                    hasEvent
                      ? `, ${dayEvents.length} document milestone${
                          dayEvents.length === 1 ? "" : "s"
                        }`
                      : ""
                  }`}
                  aria-pressed={isSelected}
                  style={
                    isSelected
                      ? {
                          background:
                            "linear-gradient(145deg, #EA580C 0%, #C2410C 60%, #9A3412 100%)",
                        }
                      : undefined
                  }
                  className={cn(
                    "h-9 w-9 mx-auto rounded-full flex items-center justify-center text-[12.5px] transition-all relative cursor-pointer touch-manipulation active:scale-90",
                    isSelected
                      ? "text-white font-extrabold shadow-[0_4px_12px_-2px_rgba(194,65,12,0.45)]"
                      : isOverdue
                      ? "bg-rose-50 text-rose-700 font-bold ring-1 ring-rose-200/70"
                      : hasEvent
                      ? "bg-[#FFF0E0] text-[#7C2D12] font-bold hover:bg-[#FFE3C7]"
                      : "text-[#2A0E03] font-semibold hover:bg-[#FFF7ED]"
                  )}
                >
                  {day}
                </button>
              );
            }
          )}
        </div>

        {/* Bottom Selected Date Document Milestones List */}
        {selectedEvents.length > 0 ? (
          <div className="mt-4 space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
            {selectedEvents.map((ev) => {
              const statusInfo = formatDayStatus(ev);
              return (
                <div
                  key={`${ev.doc.id}-${ev.ymd}`}
                  className="px-3.5 py-2.5 rounded-[18px] bg-[#FFF7ED] border border-[#FFEDD5]/85 flex items-center justify-between gap-2.5 transition-colors hover:bg-[#FFEFDF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EncryptedThumbnail
                      documentId={ev.doc.id}
                      file={ev.doc.primary_file}
                      presetType={ev.doc.preset_type}
                      title={ev.doc.title}
                      isBlurred={isBlurred}
                      className="w-11 h-11 rounded-[12px] shrink-0"
                      iconClassName="w-4 h-4"
                      showPdfTag={false}
                    />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-extrabold text-[#2A0E03] truncate leading-snug">
                        {ev.doc.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#8C5A3C] truncate mt-0.5">
                        {ev.label} on {selectedFormattedDate}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className={cn("text-[12.5px] font-black leading-snug", statusInfo.toneClass)}>
                      {statusInfo.text}
                    </p>
                    <Link
                      href={`/documents/${ev.doc.id}`}
                      onClick={() => onSelectEvent?.(ev.doc)}
                      className="text-[11.5px] font-extrabold text-[#EA580C] hover:text-[#9A3412] inline-flex items-center gap-0.5 mt-0.5 transition-colors"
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
          <div className="mt-4 px-3.5 py-2.5 rounded-[16px] bg-[#FFF9F2] border border-[#FFEDD5]/75 text-center">
            <p className="text-[11.5px] font-semibold text-[#8C5A3C]">
              {effectiveSelectedDay !== null
                ? `No expiry or renewal on ${selectedFormattedDate}`
                : (() => {
                    const prefix = `${viewMonth.year}-${String(viewMonth.month).padStart(2, "0")}-`;
                    let monthTotal = 0;
                    eventMap.forEach((list, ymd) => {
                      if (ymd.startsWith(prefix)) monthTotal += list.length;
                    });
                    return monthTotal === 0
                      ? `No expiry or renewal in ${monthTitle}`
                      : `Select a highlighted date to view ${monthTotal} ${monthTotal === 1 ? "document" : "documents"}`;
                  })()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
