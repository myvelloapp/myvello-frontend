"use client";

import React, { useState, useEffect, useCallback, useId, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ArrowRight } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { emiService, CalendarEventItem } from "@/services/emiService";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";

interface MiniCalendarProps {
  onSelectEvent?: (event: CalendarEventItem) => void;
  isExternalLoading?: boolean;
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Lightweight workspace+month cache so switching tabs/groups renders calendar events instantly
const calendarEventCache = new Map<string, CalendarEventItem[]>();

function formatCalendarDateLabel(day: number, month: number, year: number): string {
  const dd = String(day).padStart(2, "0");
  const mon = SHORT_MONTHS[(month - 1 + 12) % 12] || "";
  return `${dd} ${mon}, ${year}`;
}

export function MiniCalendarSkeleton() {
  return (
    <div className="bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(2,54,27,0.09)] border border-emerald-100/90 overflow-hidden animate-pulse">
      {/* Curved Emerald Header Skeleton */}
      <div className="h-[68px] bg-gradient-to-r from-[#00AD50] via-[#009345] to-[#003B1A] px-4 flex items-center justify-between">
        <div className="w-8 h-8 rounded-full bg-white/15" />
        <div className="h-4.5 w-32 rounded-full bg-white/25" />
        <div className="w-8 h-8 rounded-full bg-white/15" />
      </div>

      {/* Calendar Body Skeleton */}
      <div className="px-4 pt-3 pb-4">
        <div className="grid grid-cols-7 gap-1 mb-2.5">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-3 w-6 mx-auto rounded bg-[#E0F3E7]/80" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 gap-x-1">
          {Array.from({ length: 35 }).map((_, idx) => (
            <div key={idx} className="h-8.5 w-8.5 mx-auto rounded-full bg-[#E9F7EE]/90" />
          ))}
        </div>

        {/* Scheduled EMI Rows Skeleton */}
        <div className="mt-4 space-y-2">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="px-3.5 py-2.5 rounded-[18px] bg-[#EFF9F3]/80 border border-[#E0F3E7]/70 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-[#D4ECDE]/85 rounded w-28" />
                  <div className="h-2.5 bg-[#E0F3E7]/80 rounded w-24" />
                </div>
              </div>
              <div className="space-y-1 flex flex-col items-end shrink-0">
                <div className="h-3.5 bg-emerald-200/70 rounded w-14" />
                <div className="h-2.5 bg-emerald-100 rounded w-9" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MiniCalendar({ onSelectEvent: _onSelectEvent, isExternalLoading = false }: MiniCalendarProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `miniCalHeaderGrad-${uid}`;
  const glowId = `miniCalHeaderGlow-${uid}`;
  const { user } = useAuth();
  const { activeWorkspace, isWorkspaceReady } = useWorkspace();
  const currency = user?.preferred_currency || "INR";
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;
  const familyFilter = activeWorkspace.id === "all" ? undefined : activeWorkspace.id;
  const cacheKey = `${user?.id ?? "anon"}:${year}-${month}-${familyFilter ?? "all"}`;

  const [events, setEvents] = useState<CalendarEventItem[]>(
    () => calendarEventCache.get(cacheKey) || []
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => !calendarEventCache.has(cacheKey)
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const latestFetchSeqRef = useRef(0);
  const prevWorkspaceIdRef = useRef(activeWorkspace.id);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  const navigateMonth = (delta: number) => {
    const target = new Date(year, month - 1 + delta, 1);
    const now = new Date();
    const isCurrentMonth =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth();
    setCurrentDate(target);
    setSelectedDay(isCurrentMonth ? now.getDate() : null);
  };

  const handlePrevMonth = () => navigateMonth(-1);

  const handleNextMonth = () => navigateMonth(1);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const loadCalendarEvents = useCallback(async (forceRefresh = false) => {
    if (!isWorkspaceReady) {
      return;
    }

    // Skip redundant network calls while this calendar instance is hidden (e.g. desktop sidebar hidden on mobile)
    if (rootRef.current && rootRef.current.offsetParent === null) {
      return;
    }

    const key = cacheKey;
    if (!forceRefresh && inFlightRef.current?.key === key) {
      return inFlightRef.current.promise;
    }

    const cached = calendarEventCache.get(key);
    if (cached && !forceRefresh) {
      setEvents(cached);
      setIsLoading(false);
    } else if (!cached) {
      // Clear previous month's day-indexed events so they never flash on the new month grid
      setEvents([]);
      setIsLoading(true);
    }

    const fetchSeq = ++latestFetchSeqRef.current;

    const promise = (async () => {
      try {
        const data = await emiService.getCalendarEvents(year, month, familyFilter);
        if (fetchSeq !== latestFetchSeqRef.current) return;
        const list = data.items || [];
        calendarEventCache.set(key, list);
        setEvents(list);
      } catch {
        if (fetchSeq === latestFetchSeqRef.current && !cached) {
          setEvents([]);
        }
      } finally {
        if (inFlightRef.current?.key === key) {
          inFlightRef.current = null;
        }
        if (fetchSeq === latestFetchSeqRef.current) {
          setIsLoading(false);
        }
      }
    })();

    inFlightRef.current = { key, promise };
    return promise;
  }, [isWorkspaceReady, year, month, familyFilter, cacheKey]);

  useEffect(() => {
    if (!isWorkspaceReady) return;
    if (prevWorkspaceIdRef.current !== activeWorkspace.id) {
      prevWorkspaceIdRef.current = activeWorkspace.id;
      const now = new Date();
      const cached = calendarEventCache.get(cacheKey);
      setEvents(cached || []);
      setIsLoading(!cached);
      setSelectedDay(year === now.getFullYear() && month === now.getMonth() + 1 ? now.getDate() : null);
    }
    loadCalendarEvents();
  }, [isWorkspaceReady, activeWorkspace.id, year, month, cacheKey, loadCalendarEvents]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleRefresh = () => {
      // Coalesce burst events (emis + calendar) into a single calendar fetch
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        calendarEventCache.clear();
        loadCalendarEvents(true);
      }, 120);
    };
    const mql =
      typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)") : null;
    const handleMediaChange = () => {
      loadCalendarEvents();
    };

    window.addEventListener("myvello:refresh_emis", handleRefresh);
    window.addEventListener("myvello:refresh_calendar", handleRefresh);
    mql?.addEventListener("change", handleMediaChange);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("myvello:refresh_emis", handleRefresh);
      window.removeEventListener("myvello:refresh_calendar", handleRefresh);
      mql?.removeEventListener("change", handleMediaChange);
    };
  }, [loadCalendarEvents]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const startDayOffset = new Date(year, month - 1, 1).getDay();

  const eventsByDay = events.reduce<Record<number, CalendarEventItem[]>>((acc, item) => {
    if (!acc[item.day]) acc[item.day] = [];
    acc[item.day].push(item);
    return acc;
  }, {});

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Show only the EMIs scheduled for the currently selected date
  const displayedEvents = selectedDay ? eventsByDay[selectedDay] || [] : [];

  if (isExternalLoading) {
    return <MiniCalendarSkeleton />;
  }

  return (
    <div
      ref={rootRef}
      className="animate-emi-calendar-in bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(2,54,27,0.09)] border border-emerald-100/90 overflow-hidden transition-all"
    >
      {/* Curved Wave Emerald Month Header matching Mockup */}
      <div className="relative px-4 pt-3.5 pb-5.5 text-white select-none">
        {/* SVG Wavy Scalloped Shape & Dimensional Multi-Layer Emerald Gradient */}
        <svg
          viewBox="0 0 360 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={gradId} x1="4%" y1="10%" x2="96%" y2="85%">
              <stop offset="0%" stopColor="#00AD50" />
              <stop offset="38%" stopColor="#009345" />
              <stop offset="72%" stopColor="#00652E" />
              <stop offset="100%" stopColor="#003B1A" />
            </linearGradient>
            <radialGradient id={glowId} cx="10%" cy="88%" r="42%" fx="8%" fy="88%">
              <stop offset="0%" stopColor="#1CD974" stopOpacity="0.52" />
              <stop offset="50%" stopColor="#00B657" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#009345" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${glowId}-depth`} cx="88%" cy="22%" r="35%">
              <stop offset="0%" stopColor="#002D13" stopOpacity="0.38" />
              <stop offset="65%" stopColor="#00441F" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#00441F" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${gradId}-clip`}>
              <path d="M 0,0 L 360,0 L 360,75 C 346,65 330,61 312,61 C 274,61 228,73 176,73 C 124,73 78,60 46,60 C 26,60 12,66 0,75 Z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${gradId}-clip)`}>
            {/* Base diagonal emerald gradient */}
            <rect x="0" y="0" width="360" height="80" fill={`url(#${gradId})`} />
            {/* Left-bottom vibrant emerald glow */}
            <rect x="0" y="0" width="360" height="80" fill={`url(#${glowId})`} />
            {/* Right-upper deep forest emerald depth */}
            <rect x="0" y="0" width="360" height="80" fill={`url(#${glowId}-depth)`} />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>

          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4.5 h-4.5 text-white/95 stroke-[2]" />
            <span className="text-[15px] font-bold tracking-tight text-white">
              {monthNames[month - 1]} {year}
            </span>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/95 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Next month"
          >
            <ChevronRight className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
        </div>
      </div>

      {/* Calendar Body */}
      <div className="px-4 pt-1 pb-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#8C9E96] mb-2">
          {weekdays.map((d) => (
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

            const isOverdue = dayItems.some((it) => it.status === "overdue");
            const hasEvent = dayItems.length > 0;

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setSelectedDay(day);
                }}
                style={
                  isSelected
                    ? {
                        background:
                          "linear-gradient(145deg, #00823E 0%, #005C2A 60%, #00461F 100%)",
                      }
                    : undefined
                }
                className={cn(
                  "h-9 w-9 mx-auto rounded-full flex items-center justify-center text-[12.5px] transition-all relative cursor-pointer touch-manipulation active:scale-90",
                  isSelected
                    ? "text-white font-extrabold shadow-[0_4px_12px_-2px_rgba(0,92,42,0.45)]"
                    : isOverdue
                    ? "bg-rose-50 text-rose-700 font-bold ring-1 ring-rose-200/70"
                    : hasEvent
                    ? "bg-[#E9F7EE] text-[#053319] font-bold hover:bg-[#DAF2E3]"
                    : "text-[#0F2418] font-semibold hover:bg-[#EFF9F3]"
                )}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Bottom Selected Date Scheduled EMIs List */}
        {isLoading && events.length === 0 ? (
          <div className="mt-4 space-y-2 animate-pulse">
            {[1, 2].map((row) => (
              <div
                key={row}
                className="px-3.5 py-2.5 rounded-[18px] bg-[#EFF9F3]/80 border border-[#E0F3E7]/70 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 bg-[#D4ECDE]/85 rounded w-28" />
                    <div className="h-2.5 bg-[#E0F3E7]/80 rounded w-24" />
                  </div>
                </div>
                <div className="space-y-1 flex flex-col items-end shrink-0">
                  <div className="h-3.5 bg-emerald-200/70 rounded w-14" />
                  <div className="h-2.5 bg-emerald-100 rounded w-9" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedEvents.length > 0 ? (
          <div className="mt-4 space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
            {displayedEvents.map((item) => {
              const theme = getCategoryVisualTheme(
                item.category || item.loan_name,
                item.loan_name
              );
              return (
                <div
                  key={item.schedule_id || `${item.emi_id}-${item.day}`}
                  className="px-3.5 py-2.5 rounded-[18px] bg-[#EFF9F3] border border-[#E0F3E7]/80 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Square Category Image + Banner Gradient (Borderless) */}
                    <div
                      style={{ background: theme.heroGradient }}
                      className="w-11 h-11 rounded-[12px] p-1 overflow-hidden shrink-0 flex items-center justify-center select-none"
                    >
                      <img
                        src={theme.imageUrl}
                        alt={item.category || item.loan_name}
                        className={cn(
                          "max-h-full max-w-full object-contain select-none pointer-events-none",
                          theme.isPhoto && "mix-blend-multiply scale-105"
                        )}
                        loading="lazy"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-extrabold text-[#0B1F13] truncate leading-snug">
                        {item.loan_name}
                      </p>
                      <p className="text-[11px] font-medium text-[#789085] truncate mt-0.5">
                        Due on {formatCalendarDateLabel(item.day, month, year)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      suppressHydrationWarning
                      className="text-[13px] font-black text-[#00A34D] leading-snug"
                    >
                      {formatCurrency(item.amount, currency)}
                    </p>
                    <Link
                      href={`/emis/${item.emi_id}`}
                      onClick={() => _onSelectEvent?.(item)}
                      className="text-[11.5px] font-extrabold text-[#00A34D] hover:text-[#007A39] inline-flex items-center gap-0.5 mt-0.5 transition-colors"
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
          <div className="mt-4 px-3.5 py-2.5 rounded-[16px] bg-[#F5FBF7] border border-[#E0F3E7]/75 text-center">
            <p className="text-[11.5px] font-semibold text-[#5D7A6C]">
              {selectedDay !== null
                ? `No EMIs scheduled on ${formatCalendarDateLabel(selectedDay, month, year)}`
                : events.length === 0
                ? `No EMIs scheduled in ${monthNames[month - 1]} ${year}`
                : `Select a highlighted date to view ${events.length} ${events.length === 1 ? "EMI" : "EMIs"}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
