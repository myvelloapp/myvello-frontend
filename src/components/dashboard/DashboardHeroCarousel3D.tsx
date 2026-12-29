"use client";

import React, { useState, useMemo, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { useCarouselSwipe } from "@/hooks/useCarouselSwipe";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import {
  ChevronLeft,
  ChevronRight,
  Car,
  CreditCard,
  Plus,
  Repeat,
  FileText,
  Sparkles,
} from "@/components/icons/SolarIcons";
import { CalendarCheckIcon as CalendarCheckLinear } from "@solar-icons/react/linear";
import { cn } from "@/lib/utils";
import { useDocumentPrivacyBlur } from "@/hooks/useDocumentPrivacyBlur";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import {
  DASHBOARD_MODULE_META,
  formatCountdownPill,
  type DashboardDueItem,
} from "@/components/dashboard/dashboardTypes";

export interface DashboardHeroCarousel3DProps {
  items: DashboardDueItem[];
  isLoading?: boolean;
  variant?: "mobile-hero" | "desktop-widget";
  topBar?: React.ReactNode;
  userName?: string | null;
  onAddNew?: () => void;
}

export function getDashboardHeroWindowCount(items: DashboardDueItem[]): number {
  return items.filter(
    (item) => item.daysUntilDue !== null && item.daysUntilDue <= 30
  ).length;
}

function ModuleFallbackIcon({ module }: { module: DashboardDueItem["module"] }) {
  if (module === "vehicle") return <Car className="w-9 h-9 text-[#881337]" />;
  if (module === "emi") return <CreditCard className="w-9 h-9 text-emerald-700" />;
  if (module === "subscription") return <Repeat className="w-9 h-9 text-violet-700" />;
  return <FileText className="w-9 h-9 text-[#C2410C]" />;
}

export function getGreetingAndDate(): { greeting: string; dateLabel: string } {
  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? "Good Morning"
      : hour < 17
      ? "Good Afternoon"
      : "Good Evening";
  const dateLabel = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return { greeting, dateLabel };
}

/**
 * Unified Obsidian + Metallic Gold 3D carousel using exact EmiHeroCarousel3D dimensions.
 * Sorting rule:
 *   1. Front: Due today (0), 1-day overdue (-1), and upcoming within 30 days (1..30)
 *   2. End: Older overdue items (< -1 day) pushed to the very last so they never hide upcoming dues
 */
export function DashboardHeroCarousel3D({
  items,
  isLoading,
  variant = "mobile-hero",
  topBar,
  userName,
  onAddNew,
}: DashboardHeroCarousel3DProps) {
  const router = useRouter();
  const { isBlurred: isDocPrivacyBlurred } = useDocumentPrivacyBlur();
  const uid = useId().replace(/:/g, "");
  const idSpot = `heroLiveSpot-${uid}`;
  const idCometGrad = `heroCometGrad-${uid}`;
  const idCometGlow = `heroCometGlow-${uid}`;
  const idSweep = `heroSweepPath-${uid}`;
  const idRightArc = `heroRightArcPath-${uid}`;
  const idRing = `heroRingPath-${uid}`;
  const idMaskSweep = `heroMaskSweep-${uid}`;
  const idMaskRight = `heroMaskRightArc-${uid}`;
  const idMaskRing = `heroMaskRing-${uid}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasFannedOut, setHasFannedOut] = useState(false);
  const [isIntroComplete, setIsIntroComplete] = useState(false);

  const { greeting, dateLabel } = useMemo(() => getGreetingAndDate(), []);
  const displayName = userName?.trim() || "there";

  // 30-day rolling window with 1-day overdue priority & older overdue pushed to the very end
  const filteredCards = useMemo(() => {
    const windowItems = items.filter(
      (item) => item.daysUntilDue !== null && item.daysUntilDue <= 30
    );

    const priorityFront = windowItems
      .filter((item) => (item.daysUntilDue ?? 999) >= -1)
      .sort((a, b) => (a.daysUntilDue ?? 999) - (b.daysUntilDue ?? 999));

    const olderOverdue = windowItems
      .filter((item) => (item.daysUntilDue ?? 999) < -1)
      // Most recent overdue first among the pushed-back items
      .sort((a, b) => (b.daysUntilDue ?? -9999) - (a.daysUntilDue ?? -9999));

    return [...priorityFront, ...olderOverdue];
  }, [items]);

  const total = filteredCards.length;

  useEffect(() => {
    if (isLoading || total === 0 || hasFannedOut) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      const raf = requestAnimationFrame(() => {
        setHasFannedOut(true);
        setIsIntroComplete(true);
      });
      return () => cancelAnimationFrame(raf);
    }

    const fanTimer = setTimeout(() => setHasFannedOut(true), 45);
    return () => clearTimeout(fanTimer);
  }, [isLoading, total, hasFannedOut]);

  useEffect(() => {
    if (!hasFannedOut || isIntroComplete) return;
    const doneTimer = setTimeout(() => setIsIntroComplete(true), 760);
    return () => clearTimeout(doneTimer);
  }, [hasFannedOut, isIntroComplete]);

  const safeIdx = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const isMobileHero = variant === "mobile-hero";

  const goNext = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const goPrev = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const swipeRef = useCarouselSwipe<HTMLDivElement>({
    onNext: goNext,
    onPrev: goPrev,
    enabled: total > 1,
  });

  const getCircularOffset = (idx: number): number => {
    if (total <= 1) return 0;
    let diff = idx - safeIdx;
    if (total >= 3) {
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
    }
    return diff;
  };

  return (
    <div
      ref={swipeRef}
      className={cn(
        "relative overflow-hidden select-none touch-pan-y bg-[#0A0908]",
        isMobileHero
          ? "pt-[max(calc(env(safe-area-inset-top,0px)+7.5rem),7.8rem)] pb-7 px-2"
          : "rounded-[24px] pt-[6.2rem] pb-7 px-2 border border-[#E7E5E0] shadow-[0_14px_34px_-12px_rgba(10,9,8,0.45)]"
      )}
    >
      {/* Isolated background layer so mix-blend-screen NEVER bleeds over carousel cards */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 isolate overflow-hidden pointer-events-none select-none"
      >
        {/* Background artwork provided by user */}
        <img
          src="/images/dashboard/hero-carousel-bg.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none opacity-95"
        />
        {/* Subtle dark gradient veil BELOW the live light pass so top & bottom comets share identical full brightness */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0A0908]/55 via-transparent to-[#0A0908]/65 pointer-events-none"
        />
        {/* Live smooth metallic gold comet light pass (masked gradient + animateMotion, unique IDs per instance so desktop & mobile never collide) */}
        <svg
          viewBox="0 0 1452 1083"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          className="hero-live-comet-layer absolute inset-0 w-full h-full pointer-events-none select-none mix-blend-screen"
        >
          <defs>
            <radialGradient id={idSpot} cx="50%" cy="0%" r="46%">
              <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.92" />
              <stop offset="38%" stopColor="#FCD34D" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>

            {/* Smooth asymmetric comet gradient: faded amber tail (left) -> blazing white-gold head (right) */}
            <linearGradient id={idCometGrad} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
              <stop offset="38%" stopColor="#F59E0B" stopOpacity="0.32" />
              <stop offset="72%" stopColor="#FCD34D" stopOpacity="0.82" />
              <stop offset="92%" stopColor="#FFFBEB" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Soft glow filter for blazing metallic aura */}
            <filter id={idCometGlow} x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="5.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Exact pixel-locked paths fitted to edited dashboard/hero-carousel-bg.webp (1452x1083) */}
            <path
              id={idSweep}
              d="M 0 556 C 483.7 912.1 967.3 899.8 1451 574"
            />
            <path
              id={idRightArc}
              d="M 1451 154 C 1149.7 289.4 800.6 480.1 658 805"
            />
            <path
              id={idRing}
              d="M 0 851 C 479.8 787.5 970.1 787.8 1450 850 Q 1580 871 1451 892 C 972.2 965.2 481 960.3 1 901 Q -130 876 0 851 Z"
            />

            {/* Masks lock each smooth comet strictly onto the exact golden curves */}
            <mask id={idMaskSweep}>
              <use href={`#${idSweep}`} fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
            </mask>
            <mask id={idMaskRight}>
              <use href={`#${idRightArc}`} fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
            </mask>
            <mask id={idMaskRing}>
              <use href={`#${idRing}`} fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
            </mask>
          </defs>

          {/* Top center breathing metallic spotlight (exact center x=720) */}
          <ellipse
            cx="720"
            cy="18"
            rx="360"
            ry="180"
            fill={`url(#${idSpot})`}
            className="animate-hero-spotlight"
          />

          {/* Pure round Left -> Right sweeping comet (zero flat center line) */}
          <g mask={`url(#${idMaskSweep})`} filter={`url(#${idCometGlow})`}>
            <g>
              <rect x="-260" y="-9" width="285" height="18" rx="9" fill={`url(#${idCometGrad})`} />
              <ellipse cx="4" cy="0" rx="14" ry="5" fill="#FFFDF2" opacity="0.96" />
              <animateMotion dur="6.2s" repeatCount="indefinite" rotate="auto" calcMode="spline" keyTimes="0;1" keySplines="0.32 0.02 0.45 0.98">
                <mpath href={`#${idSweep}`} />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;0.95;0.38;0.95;1;0" keyTimes="0;0.08;0.34;0.5;0.66;0.92;1" dur="6.2s" repeatCount="indefinite" />
            </g>
          </g>

          {/* Tall upper-right sweeping golden arc comet (restored) */}
          <g mask={`url(#${idMaskRight})`} filter={`url(#${idCometGlow})`}>
            <g opacity="0">
              <rect x="-240" y="-9" width="265" height="18" rx="9" fill={`url(#${idCometGrad})`} />
              <ellipse cx="4" cy="0" rx="14" ry="5" fill="#FFFDF2" opacity="0.95" />
              <animateMotion dur="5.6s" begin="1.4s" repeatCount="indefinite" rotate="auto" calcMode="spline" keyTimes="0;1" keySplines="0.32 0.02 0.45 0.98">
                <mpath href={`#${idRightArc}`} />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.84;1" dur="5.6s" begin="1.4s" repeatCount="indefinite" />
            </g>
          </g>

          {/* Bottom elliptical stage ring — continuous silky clockwise metallic comet */}
          <g mask={`url(#${idMaskRing})`} filter={`url(#${idCometGlow})`}>
            <g>
              <rect x="-280" y="-9" width="310" height="18" rx="9" fill={`url(#${idCometGrad})`} />
              <ellipse cx="6" cy="0" rx="16" ry="5.5" fill="#FFFDF2" opacity="0.98" />
              <animateMotion dur="6.5s" repeatCount="indefinite" rotate="auto">
                <mpath href={`#${idRing}`} />
              </animateMotion>
            </g>
          </g>
        </svg>
      </div>

      {/* Optional Mobile Top Bar inside Hero Banner (matches Header.tsx exact geometry) */}
      {isMobileHero && topBar && (
        <div className="fixed top-0 left-0 right-0 z-30 min-h-18 sm:min-h-18 pt-[max(env(safe-area-inset-top,0px),0.625rem)] pb-1.5 sm:pt-0 sm:pb-0 px-3.5 sm:px-6 flex items-center justify-between select-none pointer-events-none">
          {topBar}
        </div>
      )}

      {/* Mobile: Left Greeting + Date + 30-Day Due Pill | Desktop: Centered Due / Overdue heading matching EmiHeroCarousel3D */}
      {isMobileHero ? (
        <div className="absolute inset-x-0 z-20 flex flex-col items-center text-center px-4 sm:px-6 pointer-events-none top-[max(calc(env(safe-area-inset-top,0px)+4.55rem),4.65rem)]">
          <p className="text-[16px] sm:text-[17px] font-black tracking-tight text-white leading-tight truncate max-w-full drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
            {greeting}, <span className="text-amber-300">{displayName}</span>
          </p>
          <p className="text-[11px] sm:text-[11.5px] font-medium text-amber-100/80 leading-tight mt-1 truncate max-w-full">
            <span>{dateLabel}</span>
            <span className="text-amber-300/60 mx-1.5">&bull;</span>
            <span className="text-amber-200/80">
              {isLoading ? "Loading..." : `${total} Due / Overdue • Next 30 Days`}
            </span>
          </p>
        </div>
      ) : (
        <div className="absolute top-[37px] inset-x-0 z-20 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
          <h3 className="text-[21px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] leading-tight">
            {isLoading ? "Upcoming Dues" : `${total} Due / Overdue`}
          </h3>
          <p className="text-[11.5px] font-semibold text-amber-200/90 mt-0.5 tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
            Next 30 Days
          </p>
        </div>
      )}

      <div className="relative z-10 w-full min-h-[246px]">

        {isLoading ? (
          <div className="w-full flex flex-col items-center justify-center pt-1 pb-1">
            <div className="relative w-full h-[228px] flex items-center justify-center">
              <div
                style={{
                  transform:
                    "perspective(820px) translateX(-72%) translateY(8px) scale(0.86) rotateY(-22deg)",
                }}
                className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/10 border border-amber-200/20 animate-pulse"
              />
              <div
                style={{
                  transform:
                    "perspective(820px) translateX(72%) translateY(8px) scale(0.86) rotateY(22deg)",
                }}
                className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/10 border border-amber-200/20 animate-pulse"
              />
              <div className="relative z-10 w-[158px] h-[206px] rounded-[24px] bg-white/18 backdrop-blur-xs border-2 border-amber-200/35 shadow-[0_18px_26px_-10px_rgba(0,0,0,0.6)] p-3 flex flex-col items-center justify-between animate-pulse">
                <div className="h-4 w-16 rounded-full bg-white/25" />
                <div className="w-20 h-[78px] rounded-2xl bg-white/20" />
                <div className="w-full flex flex-col items-center gap-1.5">
                  <div className="h-3 w-24 rounded-full bg-white/25" />
                  <div className="h-5 w-20 rounded-lg bg-white/35" />
                </div>
                <div className="h-5 w-20 rounded-full bg-amber-300/25" />
              </div>
            </div>
          </div>
        ) : total === 0 ? (
          <div className="w-full flex flex-col items-center justify-end gap-3 text-center px-6 h-[246px] pb-[54px] sm:pb-[58px]">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-amber-300 mb-2.5 shadow-[0_0_24px_rgba(245,158,11,0.2)]">
                <CalendarCheckLinear className="w-6 h-6" strokeWidth={1.65} />
              </div>
              <p className="text-sm font-black text-white tracking-tight">
                All Clear for the Next 30 Days
              </p>
              <p className="text-[11px] text-amber-100/75 mt-1 max-w-[260px] leading-snug">
                No dues in the next 30 days. New upcoming items will appear here automatically.
              </p>
            </div>
            {onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="h-9 px-4 rounded-full btn-gradient-obsidian text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Add Record
              </button>
            )}
          </div>
        ) : (
          <div className="relative w-full flex items-center justify-center h-[228px]">
            {/* Desktop Left/Right Arrows */}
            {!isMobileHero && total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous due item"
                  className="tap-target-abs absolute left-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-amber-50 text-[#141210] border border-amber-200/70 shadow-lg flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next due item"
                  className="tap-target-abs absolute right-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-amber-50 text-[#141210] border border-amber-200/70 shadow-lg flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </>
            )}

            {filteredCards.map((item, idx) => {
              const offset = getCircularOffset(idx);
              const absOffset = Math.abs(offset);
              if (absOffset > 3) return null;

              const isCenter = offset === 0;
              const isOverdue = (item.daysUntilDue ?? 0) < 0;
              const meta = DASHBOARD_MODULE_META[item.module];
              const rimColor = item.rimColor || item.borderColor;

              const translateX =
                offset === 0
                  ? "0%"
                  : offset === -1
                  ? "-72%"
                  : offset === 1
                  ? "72%"
                  : offset === -2
                  ? "-116%"
                  : offset === 2
                  ? "116%"
                  : offset < 0
                  ? "-146%"
                  : "146%";
              const translateY =
                absOffset === 0 ? "0px" : absOffset === 1 ? "8px" : absOffset === 2 ? "16px" : "22px";
              const scale =
                absOffset === 0 ? 1 : absOffset === 1 ? 0.86 : absOffset === 2 ? 0.72 : 0.6;
              const rotateY =
                offset === 0
                  ? "0deg"
                  : offset === -1
                  ? "-22deg"
                  : offset === 1
                  ? "22deg"
                  : offset === -2
                  ? "-34deg"
                  : offset === 2
                  ? "34deg"
                  : offset < 0
                  ? "-44deg"
                  : "44deg";
              const zIndex =
                absOffset === 0 ? 40 : absOffset === 1 ? 30 : absOffset === 2 ? 20 : 10;
              const opacity = 1;
              const blurPx =
                absOffset <= 1
                  ? "none"
                  : absOffset === 2
                  ? "blur(2.5px) brightness(0.92)"
                  : "blur(5px) brightness(0.8)";
              const shadowBottom =
                absOffset === 0
                  ? "2px"
                  : absOffset === 1
                  ? "8px"
                  : absOffset === 2
                  ? "14px"
                  : "20px";

              const fanReady = hasFannedOut;
              const cardTransform = fanReady
                ? `perspective(820px) translateX(${translateX}) translateY(${translateY}) scale(${scale}) rotateY(${rotateY})`
                : `perspective(820px) translateX(0%) translateY(12px) scale(${
                    isCenter ? 0.84 : 0.76
                  }) rotateY(0deg)`;
              const cardOpacity = fanReady ? opacity : isCenter ? 0.92 : 0.28;
              const cardBlur = fanReady ? blurPx : "none";
              const cardDelay = !isIntroComplete ? `${absOffset * 45}ms` : "0ms";
              const cardTransition = !isIntroComplete
                ? `transform 600ms cubic-bezier(0.22, 1.24, 0.36, 1) ${cardDelay}, opacity 420ms ease-out ${cardDelay}, filter 450ms ease-out ${cardDelay}`
                : "transform 300ms ease-out 0ms, opacity 300ms ease-out 0ms, filter 300ms ease-out 0ms";

              return (
                <React.Fragment key={item.key}>
                  {/* Grounded Elliptical Shadow Matching EmiHeroCarousel3D */}
                  <div
                    aria-hidden="true"
                    style={{
                      bottom: shadowBottom,
                      transform: fanReady
                        ? `translateX(${translateX}) scale(${scale * 0.96})`
                        : "translateX(0%) scale(0.75)",
                      zIndex: zIndex - 1,
                      opacity: fanReady
                        ? absOffset === 0
                          ? 0.95
                          : absOffset === 1
                          ? 0.72
                          : absOffset === 2
                          ? 0.48
                          : 0.25
                        : 0,
                      transition: cardTransition,
                      background: isCenter
                        ? `radial-gradient(ellipse at center, rgba(0, 0, 0, 0.88) 0%, ${rimColor}40 48%, rgba(0,0,0,0) 75%)`
                        : "radial-gradient(ellipse at center, rgba(0, 0, 0, 0.78) 0%, rgba(10,9,8,0.34) 48%, rgba(0,0,0,0) 74%)",
                    }}
                    className="absolute pointer-events-none rounded-full blur-[5px] w-[205px] h-[22px]"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (isCenter) router.push(item.href);
                      else if (offset < 0) goPrev();
                      else goNext();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (isCenter) router.push(item.href);
                        else if (offset < 0) goPrev();
                        else goNext();
                      }
                    }}
                    style={{
                      transform: cardTransform,
                      zIndex,
                      opacity: cardOpacity,
                      filter: cardBlur,
                      transition: cardTransition,
                      background: item.gradientBg,
                      borderTopColor: isCenter ? rimColor : `${rimColor}75`,
                      borderLeftColor: isCenter ? rimColor : `${rimColor}75`,
                      borderRightColor: isCenter ? rimColor : `${rimColor}75`,
                      borderBottomColor: rimColor,
                      boxShadow: isCenter
                        ? `0 0 22px ${rimColor}88, 0 18px 26px -10px rgba(0,0,0,0.62)`
                        : "0 14px 22px -8px rgba(0,0,0,0.52)",
                    }}
                    className={cn(
                      "absolute cursor-pointer flex flex-col items-center justify-between text-center w-[158px] h-[206px] rounded-[24px] px-2.5 pt-2.5 pb-3 overflow-hidden",
                      isCenter
                        ? "border-2 border-b-[4px]"
                        : "border-[1.5px] border-b-[3px]"
                    )}
                  >
                    {/* Center Card Sheen Sweep */}
                    {isCenter && fanReady && !isIntroComplete && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none z-20"
                      >
                        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent animate-emi-center-sheen" />
                      </div>
                    )}

                    {/* Artwork / Real Encrypted Doc Thumbnail / Real Sub Logo */}
                    <div className="w-full h-[78px] flex items-center justify-center shrink-0 overflow-hidden relative">
                      <span
                        className={cn(
                          "absolute top-0 left-0 inline-flex items-center gap-1 px-1.5 py-[2px] rounded-full text-[8.5px] font-extrabold border leading-none z-10 shadow-2xs",
                          meta.badgeClass
                        )}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        {meta.shortTag}
                      </span>

                      {item.docMeta ? (
                        <div className="relative w-full h-full rounded-[14px] overflow-hidden border border-amber-100">
                          <EncryptedThumbnail
                            documentId={item.docMeta.documentId}
                            file={item.docMeta.file}
                            presetType={item.docMeta.presetType}
                            title={item.docMeta.title}
                            isBlurred={isDocPrivacyBlurred}
                            className="w-full h-full"
                            iconClassName="w-5 h-5"
                          />
                        </div>
                      ) : item.subMeta ? (
                        <SubscriptionLogo
                          name={item.subMeta.name}
                          merchant={item.subMeta.merchant}
                          logoUrl={item.subMeta.logoUrl}
                          websiteUrl={item.subMeta.websiteUrl}
                          categoryName={item.subMeta.categoryName}
                          size="lg"
                        />
                      ) : item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className={cn(
                            "max-h-full max-w-full object-contain pointer-events-none select-none",
                            item.isPhotoBlend && "mix-blend-multiply scale-105"
                          )}
                        />
                      ) : (
                        <ModuleFallbackIcon module={item.module} />
                      )}
                    </div>

                    {/* Reminder Label + Primary Value + Item Title (matching Garage 1:1) */}
                    <div className="w-full min-w-0 px-0.5">
                      <p className="font-extrabold text-[#1C1917] truncate leading-tight text-[13px]">
                        {item.secondaryLabel}
                      </p>
                      <p
                        suppressHydrationWarning
                        className="font-black text-[#141210] tracking-tight truncate mt-0.5 text-[19px] leading-tight"
                      >
                        {item.primaryText}
                      </p>
                      <p className="text-[9.5px] font-semibold text-black/80 truncate mt-0.5">
                        {item.title}
                      </p>
                    </div>

                    {/* Status Pill */}
                    <div className="pt-0.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full font-bold border px-3 py-1 text-[10.5px] leading-none shrink-0",
                          isOverdue
                            ? "bg-rose-100 text-rose-800 border-rose-200"
                            : (item.daysUntilDue ?? 99) <= 7
                            ? "bg-amber-100 text-amber-900 border-amber-200"
                            : "bg-stone-100 text-stone-800 border-stone-200"
                        )}
                      >
                        <ClockCircleIcon
                          className="w-3 h-3 shrink-0"
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                        <span>{formatCountdownPill(item.daysUntilDue)}</span>
                      </span>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Gold Pagination Dots (reserve slot when total === 1 so stage ring stays aligned) */}
        {total === 1 && <div aria-hidden="true" className="mt-3 h-1.5" />}
        {total > 1 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 max-w-[280px] mx-auto px-2">
            {filteredCards.slice(0, 12).map((card, idx) => {
              const isDotActive = idx === safeIdx;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View due item ${idx + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                    isDotActive
                      ? "w-5 bg-[#F59E0B] shadow-[0_0_10px_rgba(245,158,11,0.9)]"
                      : "w-1.5 bg-amber-100/35 hover:bg-amber-100/60"
                  )}
                />
              );
            })}
            {total > 12 && (
              <span className="text-[9px] font-bold text-amber-200/80 ml-1">
                +{total - 12}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
