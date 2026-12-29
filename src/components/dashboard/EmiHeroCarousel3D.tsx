"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import { Check, Plus, Calendar, ChevronLeft, ChevronRight } from "@/components/icons/SolarIcons";
import { NavEmiIcon } from "@/components/icons/NavIcons";
import { NextEmiHeroData } from "@/services/emiService";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useCarouselSwipe } from "@/hooks/useCarouselSwipe";
import { cn } from "@/lib/utils";
import { HeroAmbientCometOverlay } from "@/components/dashboard/HeroAmbientCometOverlay";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { MarkAsPaidModal } from "@/components/common/MarkAsPaidModal";
import { compareHeroDays } from "@/lib/heroSort";

export interface EmiHeroCarousel3DProps {
  cards?: NextEmiHeroData[];
  heroData?: NextEmiHeroData | null;
  onPaymentRecorded?: () => void;
  isLoading?: boolean;
  variant?: "mobile-hero" | "desktop-widget";
}

export function EmiHeroCarousel3D({
  cards,
  heroData,
  onPaymentRecorded,
  isLoading,
  variant = "desktop-widget",
}: EmiHeroCarousel3DProps) {
  const { user } = useAuth();
  const currency = user?.preferred_currency || "INR";
  const [activeIndex, setActiveIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasFannedOut, setHasFannedOut] = useState(false);
  const [isIntroComplete, setIsIntroComplete] = useState(false);

  // Method B: Upcoming/Today soonest-first -> Overdue behind -> Missing dates last
  const sortedCards = useMemo(() => {
    const raw = cards && cards.length > 0 ? cards : heroData ? [heroData] : [];
    return [...raw].sort((a, b) => {
      const cmp = compareHeroDays(a.days_remaining, b.days_remaining);
      return cmp !== 0 ? cmp : a.emi_id - b.emi_id;
    });
  }, [cards, heroData]);

  const total = sortedCards.length;

  // Trigger A-Tech 3D Deck Fan-Out cleanly; guarded by state (not pre-timer ref) so cleanup/StrictMode can never strand cards un-fanned
  useEffect(() => {
    if (isLoading || total === 0 || hasFannedOut) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setHasFannedOut(true);
      setIsIntroComplete(true);
      return;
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
  const activeCard = total > 0 ? sortedCards[safeIdx] : null;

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

  const renderStatusPill = (card: NextEmiHeroData, compact = false) => {
    const days = card.days_remaining ?? 0;
    const isOverdue = days < 0;
    const isDueSoon = days >= 0 && days <= 5;

    if ((card.status as string) === "paid") {
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-200",
            compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[11px]"
          )}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
          Paid
        </span>
      );
    }

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-bold border",
          isOverdue
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : isDueSoon
            ? "bg-amber-100/90 text-amber-900 border-amber-200"
            : "bg-slate-100 text-slate-700 border-slate-200",
          compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[10.5px] leading-none"
        )}
      >
        <ClockCircleIcon
          className={cn(compact ? "w-2.5 h-2.5 shrink-0" : "w-3 h-3 shrink-0")}
          strokeWidth={2.1}
          aria-hidden="true"
        />
        <span>
          {isOverdue
            ? `${Math.abs(days)}d overdue`
            : days === 0
            ? "Due today"
            : days === 1
            ? "1 day left"
            : `${days} days left`}
        </span>
      </span>
    );
  };

  return (
    <>
      <div
        ref={swipeRef}
        className={cn(
          "relative overflow-hidden select-none touch-pan-y",
          isMobileHero
            ? "pt-[max(calc(env(safe-area-inset-top,0px)+4.75rem),5.35rem)] pb-7 px-2"
            : "rounded-[24px] pt-[5.35rem] pb-7 px-2 shadow-[0_12px_32px_-8px_rgba(2,54,27,0.22)] border border-emerald-900/15"
        )}
      >
        {/* Isolated background layer with live emerald metallic comet light pass */}
        <div
          aria-hidden="true"
          className="absolute -inset-[1px] z-0 isolate overflow-hidden pointer-events-none"
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/emi-categories/hero-carousel-bg.webp')" }}
          />
          <HeroAmbientCometOverlay variant="emi" />
        </div>

        {/* Desktop-only centered heading positioned right above cards without shifting cards or bg */}
        {!isMobileHero && (
          <div className="absolute top-[34px] inset-x-0 z-20 flex items-center justify-center pointer-events-none">
            <h3 className="text-[21px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
              Next EMI Payment
            </h3>
          </div>
        )}

        {/* Subtle glowing radial light under active center card */}
        <div className="relative z-10 flex flex-col items-center min-h-[246px]">
          {isLoading ? (
            <div className="w-full flex flex-col items-center">
              {/* 3D Fanned Deck Skeleton matching exact h-[228px] stage + pagination dots */}
              <div className="relative w-full flex items-center justify-center h-[228px]">
                <div
                  aria-hidden="true"
                  style={{
                    transform: "perspective(820px) translateX(-72%) translateY(8px) scale(0.86) rotateY(-22deg)",
                  }}
                  className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/12 border border-white/20 animate-pulse"
                />
                <div
                  aria-hidden="true"
                  style={{
                    transform: "perspective(820px) translateX(72%) translateY(8px) scale(0.86) rotateY(22deg)",
                  }}
                  className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/12 border border-white/20 animate-pulse"
                />
                <div className="relative z-10 w-[158px] h-[206px] rounded-[24px] bg-white/22 backdrop-blur-xs border-2 border-white/35 shadow-[0_18px_26px_-10px_rgba(0,0,0,0.45)] p-3 flex flex-col items-center justify-between animate-pulse">
                  <div className="w-20 h-16 rounded-2xl bg-white/25 mt-1" />
                  <div className="w-full flex flex-col items-center gap-1.5">
                    <div className="h-3 w-16 rounded-full bg-white/25" />
                    <div className="h-6 w-24 rounded-lg bg-white/35" />
                    <div className="h-2.5 w-20 rounded-full bg-white/20" />
                  </div>
                  <div className="h-5 w-20 rounded-full bg-white/25" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-center gap-1.5">
                <div className="w-5 h-1.5 rounded-full bg-emerald-300/60 animate-pulse" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
              </div>
            </div>
          ) : total === 0 ? (
            <div className="w-full flex flex-col items-center justify-end gap-3 text-center px-4 h-[246px] pb-[50px]">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-emerald-400/30 flex items-center justify-center text-emerald-300 mb-2.5">
                  <NavEmiIcon.Outline className="w-6 h-6" />
                </div>
                <p className="text-sm font-black text-white">No Upcoming EMIs Due</p>
                <p className="text-[11px] text-emerald-100/75 mt-1 max-w-[260px] leading-snug">
                  All caught up! Add a loan to track monthly schedules automatically.
                </p>
              </div>
              <Link
                href="/emis/new"
                className="h-9 px-4 rounded-full btn-gradient-glow text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Add New EMI
              </Link>
            </div>
          ) : (
            <div className="relative w-full flex items-center justify-center h-[228px]">
              {/* Desktop Left/Right Arrow Controls (Light Pill, vertically centered on side cards' edge) */}
              {!isMobileHero && total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous EMI"
                    className="tap-target-abs absolute left-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-emerald-50 text-[#02361B] border border-emerald-100/90 shadow-[0_4px_14px_rgba(2,54,27,0.24)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                  >
                    <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next EMI"
                    className="tap-target-abs absolute right-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-emerald-50 text-[#02361B] border border-emerald-100/90 shadow-[0_4px_14px_rgba(2,54,27,0.24)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                  >
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </>
              )}

              {sortedCards.map((card, idx) => {
                const offset = getCircularOffset(idx);
                const absOffset = Math.abs(offset);
                if (absOffset > 3) return null;

                const isCenter = offset === 0;
                const theme = getCategoryVisualTheme(
                  card.loan_category || "",
                  card.loan_name
                );

                // Convex 3D drum coverflow without preserve-3d on parent so z-index strictly stacks
                // front center card over ±1, ±1 over ±2, ±2 over ±3 with zero Z-plane clipping.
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
                  : `perspective(820px) translateX(0%) translateY(12px) scale(${isCenter ? 0.84 : 0.76}) rotateY(0deg)`;
                const cardOpacity = fanReady ? opacity : isCenter ? 0.92 : 0.28;
                const cardBlur = fanReady ? blurPx : "none";
                const cardDelay = !isIntroComplete ? `${absOffset * 45}ms` : "0ms";
                const cardTransition = !isIntroComplete
                  ? `transform 600ms cubic-bezier(0.22, 1.24, 0.36, 1) ${cardDelay}, opacity 420ms ease-out ${cardDelay}, filter 450ms ease-out ${cardDelay}`
                  : "transform 300ms ease-out 0ms, opacity 300ms ease-out 0ms, filter 300ms ease-out 0ms";

                return (
                  <React.Fragment key={`${card.emi_id}-${card.schedule_id}-${idx}`}>
                    {/* Standing Floor / Contact Shadow directly beneath each 3D Card */}
                    <div
                      aria-hidden="true"
                      style={{
                        transform: fanReady
                          ? `translateX(${translateX}) scale(${scale})`
                          : "translateX(0%) scale(0.45)",
                        bottom: shadowBottom,
                        zIndex: zIndex - 1,
                        opacity: fanReady
                          ? isCenter
                            ? 0.9
                            : absOffset === 1
                            ? 0.72
                            : absOffset === 2
                            ? 0.48
                            : 0.25
                          : 0,
                        transition: cardTransition,
                        background: isCenter
                          ? `radial-gradient(ellipse at center, rgba(0, 6, 3, 0.88) 0%, ${theme.rimColor}40 48%, rgba(0,0,0,0) 75%)`
                          : "radial-gradient(ellipse at center, rgba(0, 6, 3, 0.78) 0%, rgba(0, 14, 7, 0.34) 48%, rgba(0,0,0,0) 74%)",
                      }}
                      className="absolute pointer-events-none rounded-full blur-[5px] w-[205px] h-[22px]"
                    />

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (isCenter) {
                          if (card.schedule_id > 0) setIsModalOpen(true);
                        } else if (offset < 0) {
                          goPrev();
                        } else {
                          goNext();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (isCenter) {
                            if (card.schedule_id > 0) setIsModalOpen(true);
                          }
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
                        background: theme.heroGradient,
                        borderTopColor: isCenter ? theme.rimColor : `${theme.rimColor}75`,
                        borderLeftColor: isCenter ? theme.rimColor : `${theme.rimColor}75`,
                        borderRightColor: isCenter ? theme.rimColor : `${theme.rimColor}75`,
                        borderBottomColor: theme.rimColor,
                        boxShadow: isCenter
                          ? `0 0 22px ${theme.rimColor}88, 0 18px 26px -10px rgba(0,0,0,0.62)`
                          : "0 14px 22px -8px rgba(0,0,0,0.52)",
                      }}
                      className={cn(
                        "absolute cursor-pointer flex flex-col items-center justify-between text-center w-[158px] h-[206px] rounded-[24px] px-2.5 pt-2.5 pb-3",
                        isCenter
                          ? "border-2 border-b-[4px]"
                          : "border-[1.5px] border-b-[3px]"
                      )}
                    >
                      {/* One-time subtle sheen sweep across centered card right after Fan-Out settles */}
                      {isCenter && fanReady && !isIntroComplete && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none z-20"
                        >
                          <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent animate-emi-center-sheen" />
                        </div>
                      )}

                      {/* Category 3D Asset */}
                      <div className="w-full flex items-center justify-center shrink-0 overflow-hidden h-[78px]">
                        <img
                          src={theme.imageUrl}
                          alt={card.loan_name}
                          className={cn(
                            "max-h-full max-w-full object-contain pointer-events-none select-none",
                            theme.isPhoto && "mix-blend-multiply scale-105"
                          )}
                        />
                      </div>

                      {/* Title + Amount */}
                      <div className="w-full min-w-0 px-0.5">
                        <p
                          className="font-extrabold text-[#0E1E16] capitalize truncate leading-tight text-[13px]"
                          title={card.loan_name}
                        >
                          {card.loan_category || theme.shortLabel}
                        </p>
                        <p
                          suppressHydrationWarning
                          className="font-black text-[#0B1B13] tracking-tight truncate mt-0.5 text-[19px] leading-tight"
                        >
                          {formatCurrency(card.amount, currency)}
                        </p>
                        <p className="text-[9.5px] font-semibold text-black/80 truncate mt-0.5">
                          {card.loan_name}
                        </p>
                      </div>

                      {/* Bottom Status Pill */}
                      <div className="pt-0.5">{renderStatusPill(card, false)}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Pagination Indicators (reserve slot when total === 1 so stage ring stays aligned) */}
          {total === 1 && <div aria-hidden="true" className="mt-3 h-1.5" />}
          {total > 1 && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 max-w-[280px] mx-auto px-2">
              {sortedCards.map((_, idx) => {
                const isDotActive = idx === safeIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View EMI ${idx + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                      isDotActive
                        ? "w-5 bg-[#22F07A] shadow-[0_0_8px_rgba(34,240,122,0.85)]"
                        : "w-1.5 bg-emerald-500/35 hover:bg-emerald-500/60"
                    )}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mark As Paid Modal triggered by tapping the centered active card */}
      <MarkAsPaidModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        emi={
          activeCard
            ? {
                id: activeCard.emi_id,
                loanName: activeCard.loan_name,
                bankName: activeCard.lender_name,
                emiAmount: activeCard.amount,
                nextDueDate: activeCard.due_date,
                scheduleId: activeCard.schedule_id,
              }
            : null
        }
        onSuccess={() => onPaymentRecorded?.()}
      />
    </>
  );
}
