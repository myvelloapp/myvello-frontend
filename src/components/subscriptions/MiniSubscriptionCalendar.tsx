"use client";

import React, { useState, useEffect, useCallback, useId, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ArrowRight } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { subscriptionService } from "@/services/subscriptionService";
import type { SubscriptionCalendarData } from "@/types/subscription";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";

type CalendarSubItem = SubscriptionCalendarData["days"][string][number];

interface MiniSubscriptionCalendarProps {
  onSelectSubscriptionId?: (subscriptionId: number) => void;
  isExternalLoading?: boolean;
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const subCalendarCache = new Map<string, SubscriptionCalendarData["days"]>();

function formatCalendarDateLabel(day: number, month: number, year: number): string {
  const dd = String(day).padStart(2, "0");
  const mon = SHORT_MONTHS[(month - 1 + 12) % 12] || "";
  return `${dd} ${mon}, ${year}`;
}

export function MiniSubscriptionCalendarSkeleton() {
  return (
    <div className="bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(46,16,101,0.12)] border border-violet-100/90 overflow-hidden animate-pulse">
      <div className="h-[68px] bg-gradient-to-r from-[#8B5CF6] via-[#6D28D9] to-[#3B0764] px-4 flex items-center justify-between">
        <div className="w-8 h-8 rounded-full bg-white/15" />
        <div className="h-4.5 w-32 rounded-full bg-white/25" />
        <div className="w-8 h-8 rounded-full bg-white/15" />
      </div>

      <div className="px-4 pt-3 pb-4">
        <div className="grid grid-cols-7 gap-1 mb-2.5">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-3 w-6 mx-auto rounded bg-[#E5DDFD]/85" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 gap-x-1">
          {Array.from({ length: 35 }).map((_, idx) => (
            <div key={idx} className="h-8.5 w-8.5 mx-auto rounded-full bg-[#EFEAFE]/90" />
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="px-3.5 py-2.5 rounded-[18px] bg-[#F5F1FE]/90 border border-[#E5DDFD]/80 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-[#DCD2FC]/85 rounded w-28" />
                  <div className="h-2.5 bg-[#E8E1FD]/80 rounded w-24" />
                </div>
              </div>
              <div className="space-y-1 flex flex-col items-end shrink-0">
                <div className="h-3.5 bg-violet-200/70 rounded w-14" />
                <div className="h-2.5 bg-violet-100 rounded w-9" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MiniSubscriptionCalendar({
  onSelectSubscriptionId,
  isExternalLoading = false,
}: MiniSubscriptionCalendarProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `miniSubCalGrad-${uid}`;
  const glowId = `miniSubCalGlow-${uid}`;
  const { user } = useAuth();
  const { activeWorkspace, isWorkspaceReady } = useWorkspace();
  const currency = user?.preferred_currency || "INR";

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;
  const monthParam = `${year}-${String(month).padStart(2, "0")}`;
  const workspaceType = activeWorkspace?.type || "personal";
  const familyId = workspaceType === "family" ? activeWorkspace.id : undefined;
  const cacheKey = `${user?.id ?? "anon"}:${monthParam}-${workspaceType}-${familyId ?? "personal"}`;

  const [daysMap, setDaysMap] = useState<SubscriptionCalendarData["days"]>(
    () => subCalendarCache.get(cacheKey) || {}
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => !subCalendarCache.has(cacheKey)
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

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const loadCalendar = useCallback(
    async (forceRefresh = false) => {
      if (!isWorkspaceReady) return;
      if (rootRef.current && rootRef.current.offsetParent === null) return;

      const key = cacheKey;
      if (!forceRefresh && inFlightRef.current?.key === key) {
        return inFlightRef.current.promise;
      }

      const cached = subCalendarCache.get(key);
      if (cached && !forceRefresh) {
        setDaysMap(cached);
        setIsLoading(false);
      } else if (!cached) {
        setIsLoading(true);
      }

      const fetchSeq = ++latestFetchSeqRef.current;

      const promise = (async () => {
        try {
          const data = await subscriptionService.getCalendar({
            month: monthParam,
            workspace_type: workspaceType,
            family_id: familyId,
          });
          if (fetchSeq !== latestFetchSeqRef.current) return;
          const rawDays = data?.days;
          const map = rawDays && !Array.isArray(rawDays) ? rawDays : {};
          subCalendarCache.set(key, map);
          setDaysMap(map);
        } catch {
          if (fetchSeq === latestFetchSeqRef.current && !cached) {
            setDaysMap({});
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
    },
    [isWorkspaceReady, monthParam, workspaceType, familyId, cacheKey]
  );

  useEffect(() => {
    if (!isWorkspaceReady) return;
    const workspaceChanged = prevWorkspaceIdRef.current !== activeWorkspace.id;
    if (workspaceChanged) {
      prevWorkspaceIdRef.current = activeWorkspace.id;
    }
    queueMicrotask(() => {
      if (workspaceChanged) {
        const now = new Date();
        const cached = subCalendarCache.get(cacheKey);
        setDaysMap(cached || {});
        setIsLoading(!cached);
        setSelectedDay(
          year === now.getFullYear() && month === now.getMonth() + 1 ? now.getDate() : null
        );
      }
      void loadCalendar();
    });
  }, [isWorkspaceReady, activeWorkspace.id, year, month, cacheKey, loadCalendar]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleRefresh = () => {
      // Coalesce burst events (subscriptions + calendar) into a single fetch
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        subCalendarCache.clear();
        loadCalendar(true);
      }, 120);
    };
    const mql =
      typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)") : null;
    const handleMediaChange = () => {
      loadCalendar();
    };

    window.addEventListener("myvello:refresh_subscriptions", handleRefresh);
    window.addEventListener("myvello:refresh_subscription_calendar", handleRefresh);
    mql?.addEventListener("change", handleMediaChange);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("myvello:refresh_subscriptions", handleRefresh);
      window.removeEventListener("myvello:refresh_subscription_calendar", handleRefresh);
      mql?.removeEventListener("change", handleMediaChange);
    };
  }, [loadCalendar]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const startDayOffset = new Date(year, month - 1, 1).getDay();

  // Bucket events by day of month
  const eventsByDay = Object.entries(daysMap).reduce<Record<number, CalendarSubItem[]>>(
    (acc, [isoDate, list]) => {
      const parts = isoDate.slice(0, 10).split("-");
      const dayNum = Number(parts[2]);
      if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
        acc[dayNum] = [...(acc[dayNum] || []), ...list];
      }
      return acc;
    },
    {}
  );

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const effectiveSelectedDay = selectedDay !== null ? Math.min(selectedDay, daysInMonth) : null;
  const displayedEvents = effectiveSelectedDay ? eventsByDay[effectiveSelectedDay] || [] : [];
  const todayStartMs = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime();

  if (isExternalLoading) {
    return <MiniSubscriptionCalendarSkeleton />;
  }

  return (
    <div
      ref={rootRef}
      className="animate-emi-calendar-in bg-white rounded-[22px] shadow-[0_12px_34px_-8px_rgba(46,16,101,0.12)] border border-violet-100/90 overflow-hidden transition-all"
    >
      {/* Wavy Scalloped Violet-Indigo Header matching EMI MiniCalendar */}
      <div className="relative px-4 pt-3.5 pb-5.5 text-white select-none">
        <svg
          viewBox="0 0 360 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={gradId} x1="4%" y1="10%" x2="96%" y2="85%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="38%" stopColor="#7C3AED" />
              <stop offset="72%" stopColor="#5B21B6" />
              <stop offset="100%" stopColor="#3B0764" />
            </linearGradient>
            <radialGradient id={glowId} cx="10%" cy="88%" r="42%" fx="8%" fy="88%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6D28D9" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${glowId}-depth`} cx="88%" cy="22%" r="35%">
              <stop offset="0%" stopColor="#1E0845" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#3B0764" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#3B0764" stopOpacity="0" />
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
            <CalendarIcon className="w-4.5 h-4.5 text-white/95 stroke-[2]" />
            <span className="text-[15px] font-bold tracking-tight text-white">
              {monthNames[month - 1]} {year}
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
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#8F84A8] mb-2">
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
            const isSelected = effectiveSelectedDay === day;
            const hasEvent = dayItems.length > 0;
            const dayMs = new Date(year, month - 1, day).getTime();
            const isOverdue = dayItems.some(
              (it) => it.status !== "paused" && (it.status === "overdue" || dayMs < todayStartMs)
            );

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                style={
                  isSelected
                    ? {
                        background:
                          "linear-gradient(145deg, #7C3AED 0%, #5B21B6 60%, #3B0764 100%)",
                      }
                    : undefined
                }
                className={cn(
                  "h-9 w-9 mx-auto rounded-full flex items-center justify-center text-[12.5px] transition-all relative cursor-pointer touch-manipulation active:scale-90",
                  isSelected
                    ? "text-white font-extrabold shadow-[0_4px_12px_-2px_rgba(91,33,182,0.48)]"
                    : isOverdue
                    ? "bg-rose-50 text-rose-700 font-bold ring-1 ring-rose-200/70"
                    : hasEvent
                    ? "bg-[#EFEAFE] text-[#2E1065] font-bold hover:bg-[#E4DCFC]"
                    : "text-[#1E1042] font-semibold hover:bg-[#F5F1FE]"
                )}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Bottom Selected Date Scheduled Subscriptions List */}
        {isLoading && Object.keys(daysMap).length === 0 ? (
          <div className="mt-4 space-y-2 animate-pulse">
            {[1, 2].map((row) => (
              <div
                key={row}
                className="px-3.5 py-2.5 rounded-[18px] bg-[#F5F1FE]/90 border border-[#E5DDFD]/80 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-[12px] bg-white/90 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 bg-[#DCD2FC]/85 rounded w-28" />
                    <div className="h-2.5 bg-[#E8E1FD]/80 rounded w-24" />
                  </div>
                </div>
                <div className="space-y-1 flex flex-col items-end shrink-0">
                  <div className="h-3.5 bg-violet-200/70 rounded w-14" />
                  <div className="h-2.5 bg-violet-100 rounded w-9" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedEvents.length > 0 ? (
          <div className="mt-4 space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
            {displayedEvents.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="px-3.5 py-2.5 rounded-[18px] bg-[#F5F1FE] border border-[#E5DDFD]/85 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SubscriptionLogo
                    name={item.name}
                    merchant={item.merchant}
                    categoryName={item.category?.name}
                    logoUrl={item.logo_url}
                    websiteUrl={item.website_url}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-extrabold text-[#1E1042] truncate leading-snug">
                      {item.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#6B5B8A] truncate mt-0.5">
                      Due on {formatCalendarDateLabel(effectiveSelectedDay || 1, month, year)}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    suppressHydrationWarning
                    className="text-[13px] font-black text-[#6D28D9] leading-snug"
                  >
                    {formatCurrency(item.amount, item.currency || currency)}
                  </p>
                  <Link
                    href={`/subscriptions/${item.id}`}
                    onClick={() => onSelectSubscriptionId?.(item.id)}
                    className="text-[11.5px] font-extrabold text-[#6D28D9] hover:text-[#4C1D95] inline-flex items-center gap-0.5 mt-0.5 transition-colors cursor-pointer"
                  >
                    <span>View</span>
                    <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 px-3.5 py-2.5 rounded-[16px] bg-[#F7F4FE] border border-[#E5DDFD]/75 text-center">
            <p className="text-[11.5px] font-semibold text-[#6B5B8A]">
              {selectedDay !== null
                ? `No renewals scheduled on ${formatCalendarDateLabel(selectedDay, month, year)}`
                : (() => {
                    const monthTotal = Object.values(eventsByDay).reduce((sum, list) => sum + list.length, 0);
                    return monthTotal === 0
                      ? `No renewals scheduled in ${monthNames[month - 1]} ${year}`
                      : `Select a highlighted date to view ${monthTotal} ${monthTotal === 1 ? "renewal" : "renewals"}`;
                  })()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
