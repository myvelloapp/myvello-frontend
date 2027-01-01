"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import { Check, Plus, ChevronLeft, ChevronRight } from "@/components/icons/SolarIcons";
import { NavSubscriptionsIcon } from "@/components/icons/NavIcons";
import type { Subscription } from "@/types/subscription";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useCarouselSwipe } from "@/hooks/useCarouselSwipe";
import { cn } from "@/lib/utils";
import { HeroAmbientCometOverlay } from "@/components/dashboard/HeroAmbientCometOverlay";
import {
  computeSubscriptionDaysUntil,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
} from "@/lib/subscriptionBrands";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { compareHeroDays } from "@/lib/heroSort";

export interface SubscriptionHeroCarousel3DProps {
  subscriptions?: Subscription[];
  onRecordPayment?: (subscription: Subscription) => void;
  onAddNew?: () => void;
  isLoading?: boolean;
  variant?: "mobile-hero" | "desktop-widget";
}

export function SubscriptionHeroCarousel3D({
  subscriptions = [],
  onRecordPayment,
  onAddNew,
  isLoading,
  variant = "desktop-widget",
}: SubscriptionHeroCarousel3DProps) {
  const { user } = useAuth();
  const currency = user?.preferred_currency || "INR";
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasFannedOut, setHasFannedOut] = useState(false);
  const [isIntroComplete, setIsIntroComplete] = useState(false);

  // Method B: Active (fallback paused), Upcoming/Today soonest-first -> Expired behind -> No date last
  const sortedCards = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === "active");
    const source = active.length > 0 ? active : subscriptions.filter((s) => s.status === "paused");
    return [...source].sort((a, b) => {
      const da = computeSubscriptionDaysUntil(a.next_payment_date, a.days_until_due);
      const db = computeSubscriptionDaysUntil(b.next_payment_date, b.days_until_due);
      const cmp = compareHeroDays(da, db);
      return cmp !== 0 ? cmp : a.id - b.id;
    });
  }, [subscriptions]);

  const total = sortedCards.length;

  useEffect(() => {
    if (isLoading || total === 0 || hasFannedOut) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      const doneTimer = setTimeout(() => {
        setHasFannedOut(true);
        setIsIntroComplete(true);
      }, 0);
      return () => clearTimeout(doneTimer);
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

  const renderStatusPill = (sub: Subscription) => {
    if (sub.status === "paused") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full font-bold border bg-amber-50 text-amber-800 border-amber-200 px-3 py-1 text-[10.5px] leading-none">
          <ClockCircleIcon className="w-3 h-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
          <span>Paused</span>
        </span>
      );
    }

    const days = computeSubscriptionDaysUntil(sub.next_payment_date, sub.days_until_due);
    if (days === null) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full font-bold border bg-violet-50 text-[#5B21B6] border-violet-200 px-3 py-1 text-[10.5px] leading-none">
          <Check className="w-3 h-3 shrink-0" />
          <span>Active</span>
        </span>
      );
    }

    const isOverdue = days < 0;
    const isDueSoon = days >= 0 && days <= 5;

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-bold border px-3 py-1 text-[10.5px] leading-none",
          isOverdue
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : isDueSoon
            ? "bg-amber-100/90 text-amber-900 border-amber-200"
            : "bg-violet-50 text-[#5B21B6] border-violet-200/80"
        )}
      >
        <ClockCircleIcon className="w-3 h-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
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
    <div
      ref={swipeRef}
      className={cn(
        "relative overflow-hidden select-none touch-pan-y",
        isMobileHero
          ? "pt-[max(calc(env(safe-area-inset-top,0px)+4.75rem),5.35rem)] pb-7 px-2"
          : "rounded-[24px] pt-[5.35rem] pb-7 px-2 shadow-[0_12px_32px_-8px_rgba(46,16,101,0.32)] border border-violet-900/20"
      )}
    >
      {/* Isolated background layer with live violet metallic comet light pass */}
      <div
        aria-hidden="true"
        className="absolute -inset-[1px] z-0 isolate overflow-hidden pointer-events-none"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/subscription-categories/hero-carousel-bg.webp')" }}
        />
        <HeroAmbientCometOverlay variant="subscription" />
      </div>

      {/* Desktop-only centered heading matching EMI hero carousel */}
      {!isMobileHero && (
        <div className="absolute top-[34px] inset-x-0 z-20 flex items-center justify-center pointer-events-none">
          <h3 className="text-[21px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
            Next Renewal Due
          </h3>
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center min-h-[246px]">
        {isLoading ? (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-full flex items-center justify-center h-[228px]">
              <div
                aria-hidden="true"
                style={{
                  transform:
                    "perspective(820px) translateX(-72%) translateY(8px) scale(0.86) rotateY(-22deg)",
                }}
                className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/12 border border-white/20 animate-pulse"
              />
              <div
                aria-hidden="true"
                style={{
                  transform:
                    "perspective(820px) translateX(72%) translateY(8px) scale(0.86) rotateY(22deg)",
                }}
                className="absolute w-[158px] h-[206px] rounded-[24px] bg-white/12 border border-white/20 animate-pulse"
              />
              <div className="relative z-10 w-[158px] h-[206px] rounded-[24px] bg-white/22 backdrop-blur-xs border-2 border-white/35 shadow-[0_18px_26px_-10px_rgba(0,0,0,0.45)] p-3 flex flex-col items-center justify-between animate-pulse">
                <div className="w-16 h-16 rounded-[18px] bg-white/25 mt-1" />
                <div className="w-full flex flex-col items-center gap-1.5">
                  <div className="h-3 w-18 rounded-full bg-white/25" />
                  <div className="h-6 w-24 rounded-lg bg-white/35" />
                  <div className="h-2.5 w-20 rounded-full bg-white/20" />
                </div>
                <div className="h-5 w-20 rounded-full bg-white/25" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <div className="w-5 h-1.5 rounded-full bg-violet-300/70 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
            </div>
          </div>
        ) : total === 0 ? (
          <div className="w-full flex flex-col items-center justify-end gap-3 text-center px-4 h-[246px] pb-[50px]">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-white/12 border border-violet-300/35 flex items-center justify-center text-violet-200 mb-2.5">
                <NavSubscriptionsIcon.Outline className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-white">No Upcoming Renewals</p>
              <p className="text-[11px] text-violet-100/80 mt-1 max-w-[235px] leading-snug">
                Add your streaming, cloud, or productivity plans to track renewals in one place.
              </p>
            </div>
            {onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="h-9 px-4 rounded-full btn-gradient-violet text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Add Subscription
              </button>
            )}
          </div>
        ) : (
          <div className="relative w-full flex items-center justify-center h-[228px]">
            {!isMobileHero && total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous subscription"
                  className="tap-target-abs absolute left-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-violet-50 text-[#1E1042] border border-violet-200/90 shadow-[0_4px_14px_rgba(46,16,101,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next subscription"
                  className="tap-target-abs absolute right-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-violet-50 text-[#1E1042] border border-violet-200/90 shadow-[0_4px_14px_rgba(46,16,101,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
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
              const theme = getSubscriptionVisualTheme({
                name: card.name,
                merchant: card.merchant,
                categoryName: card.category?.name,
                websiteUrl: card.website_url,
              });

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
                <React.Fragment key={`${card.id}-${idx}`}>
                  {/* Contact Shadow beneath 3D Card */}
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
                        ? `radial-gradient(ellipse at center, rgba(16, 4, 38, 0.9) 0%, ${theme.rimColor}48 48%, rgba(0,0,0,0) 75%)`
                        : "radial-gradient(ellipse at center, rgba(16, 4, 38, 0.78) 0%, rgba(46, 16, 101, 0.35) 48%, rgba(0,0,0,0) 74%)",
                    }}
                    className="absolute pointer-events-none rounded-full blur-[5px] w-[205px] h-[22px]"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (isCenter) {
                        onRecordPayment?.(card);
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
                          onRecordPayment?.(card);
                        } else if (offset < 0) {
                          goPrev();
                        } else {
                          goNext();
                        }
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
                        ? `0 0 24px ${theme.rimColor}88, 0 18px 26px -10px rgba(0,0,0,0.62)`
                        : "0 14px 22px -8px rgba(0,0,0,0.52)",
                    }}
                    className={cn(
                      "absolute cursor-pointer flex flex-col items-center justify-between text-center w-[158px] h-[206px] rounded-[24px] px-2.5 pt-2.5 pb-3",
                      isCenter
                        ? "border-2 border-b-[4px]"
                        : "border-[1.5px] border-b-[3px]"
                    )}
                  >
                    {isCenter && fanReady && !isIntroComplete && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none z-20"
                      >
                        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent animate-emi-center-sheen" />
                      </div>
                    )}

                    {/* Original Brand Logo */}
                    <div className="w-full flex items-center justify-center shrink-0 h-[78px]">
                      <SubscriptionLogo
                        name={card.name}
                        merchant={card.merchant}
                        logoUrl={card.logo_url}
                        websiteUrl={card.website_url}
                        categoryName={card.category?.name}
                        size="hero"
                      />
                    </div>

                    {/* Brand / Service + Amount + Billing Cycle */}
                    <div className="w-full min-w-0 px-0.5">
                      <p
                        className="font-extrabold text-[#1E1042] truncate leading-tight text-[13px]"
                        title={card.name}
                      >
                        {getBillingCycleLabel(card.billing_cycle)}
                      </p>
                      <p
                        suppressHydrationWarning
                        className="font-black text-[#1E1042] tracking-tight truncate mt-0.5 text-[19px] leading-tight"
                      >
                        {formatCurrency(card.amount, card.currency || currency)}
                      </p>
                      <p className="text-[9.5px] font-semibold text-black/80 truncate mt-0.5">
                        {card.name}
                      </p>
                    </div>

                    {/* Bottom Status Pill */}
                    <div className="pt-0.5">{renderStatusPill(card)}</div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Pagination Dots (reserve slot when total === 1 so stage ring stays aligned) */}
        {total === 1 && <div aria-hidden="true" className="mt-3 h-1.5" />}
        {total > 1 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 max-w-[280px] mx-auto px-2">
            {sortedCards.map((c, idx) => {
              const isActive = idx === safeIdx;
              return (
                <button
                  key={`${c.id}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View ${c.name}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                    isActive
                      ? "w-5 bg-[#C084FC] shadow-[0_0_8px_rgba(192,132,252,0.75)]"
                      : "w-1.5 bg-white/40 hover:bg-white/65"
                  )}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
