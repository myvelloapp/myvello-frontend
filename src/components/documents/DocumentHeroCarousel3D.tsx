"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCarouselSwipe } from "@/hooks/useCarouselSwipe";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import { ChevronLeft, ChevronRight, Plus } from "@/components/icons/SolarIcons";
import { NavDocumentsIcon } from "@/components/icons/NavIcons";
import type { VaultDocument } from "@/types/document";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { formatDocumentDate, getPresetMeta } from "@/lib/documents/presets";
import { cn } from "@/lib/utils";
import { HeroAmbientCometOverlay } from "@/components/dashboard/HeroAmbientCometOverlay";
import { compareHeroDays } from "@/lib/heroSort";

export interface DocumentHeroCarousel3DProps {
  documents?: VaultDocument[];
  onAddNew?: () => void;
  isLoading?: boolean;
  isBlurred?: boolean;
  variant?: "mobile-hero" | "desktop-widget";
}

export function DocumentHeroCarousel3D({
  documents = [],
  onAddNew,
  isLoading = false,
  isBlurred = false,
  variant = "desktop-widget",
}: DocumentHeroCarousel3DProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasFannedOut, setHasFannedOut] = useState(false);
  const [isIntroComplete, setIsIntroComplete] = useState(false);

  // Method B: Upcoming/Today soonest-first -> Expired behind -> Lifetime/no-expiry last (pinned tie-break)
  const sortedCards = useMemo(() => {
    const active = documents.filter((d) => d.status === "active");
    return [...active].sort((a, b) => {
      const cmp = compareHeroDays(a.lifecycle.days_until_due, b.lifecycle.days_until_due);
      if (cmp !== 0) return cmp;
      const pinCmp = (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0);
      return pinCmp !== 0 ? pinCmp : a.id - b.id;
    });
  }, [documents]);

  const total = sortedCards.length;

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
    const timer = setTimeout(() => setHasFannedOut(true), 45);
    return () => clearTimeout(timer);
  }, [isLoading, total, hasFannedOut]);

  useEffect(() => {
    if (!hasFannedOut || isIntroComplete) return;
    const timer = setTimeout(() => setIsIntroComplete(true), 760);
    return () => clearTimeout(timer);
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

  const formatCountdownText = (days: number | null | undefined, urgency: string): string => {
    if (urgency === "lifetime" || days === null || days === undefined) {
      return urgency === "lifetime" ? "Lifetime" : "Active";
    }
    if (days < 0) {
      const abs = Math.abs(days);
      if (abs >= 365) return `${Math.floor(abs / 365)}y overdue`;
      if (abs >= 30) return `${Math.floor(abs / 30)}mo overdue`;
      return `${abs}d overdue`;
    }
    if (days === 0) return "Due today";
    if (days === 1) return "1 day left";
    if (days >= 365) return `${Math.floor(days / 365)}y left`;
    if (days >= 60) return `${Math.floor(days / 30)}mo left`;
    return `${days} days left`;
  };

  const renderStatusPill = (doc: VaultDocument) => {
    const days = doc.lifecycle.days_until_due;
    const urgency = doc.lifecycle.urgency_status;
    const isOverdue = typeof days === "number" && days < 0;
    const isDueSoon = typeof days === "number" && days >= 0 && days <= 30;
    const isLifetime = urgency === "lifetime" || days === null || days === undefined;

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-bold border px-3 py-1 text-[10.5px] leading-none",
          isOverdue
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : isDueSoon
            ? "bg-amber-100/95 text-amber-900 border-amber-200"
            : isLifetime
            ? "bg-amber-50 text-[#9A3412] border-amber-200"
            : "bg-emerald-50 text-emerald-800 border-emerald-200"
        )}
      >
        <ClockCircleIcon className="w-3 h-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
        <span>{formatCountdownText(days, urgency)}</span>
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
          : "rounded-[24px] pt-[5.35rem] pb-7 px-2 shadow-[0_12px_32px_-8px_rgba(124,45,18,0.28)] border border-orange-900/15"
      )}
    >
      {/* Isolated background layer with live amber/orange metallic comet light pass */}
      <div
        aria-hidden="true"
        className="absolute -inset-[1px] z-0 isolate overflow-hidden pointer-events-none"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/document-categories/hero-carousel-bg.webp')" }}
        />
        <HeroAmbientCometOverlay variant="document" />
      </div>

      {/* Desktop centered heading matching EMI & Subscription Hero */}
      {!isMobileHero && (
        <div className="absolute top-[34px] inset-x-0 z-20 flex items-center justify-center pointer-events-none">
          <h3 className="text-[21px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(69,26,3,0.45)]">
            Priority Vault Cards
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
              <div className="w-5 h-1.5 rounded-full bg-orange-300/60 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
            </div>
          </div>
        ) : total === 0 ? (
          <div className="w-full flex flex-col items-center justify-end gap-3 text-center px-4 h-[246px] pb-[50px]">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-orange-400/30 flex items-center justify-center text-orange-200 mb-2.5">
                <NavDocumentsIcon.Outline className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-white">No Documents Added Yet</p>
              <p className="text-[11px] text-amber-100/80 mt-1 max-w-[230px] leading-snug">
                Upload Aadhaar, Driving Licence, Passport, or Certificates — encrypted &amp; tracked.
              </p>
            </div>
            {onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="h-9 px-4 rounded-full btn-gradient-amber text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Add Document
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
                  aria-label="Previous document"
                  className="tap-target-abs absolute left-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-amber-50 text-[#451A03] border border-amber-200/90 shadow-[0_4px_14px_rgba(120,53,15,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next document"
                  className="tap-target-abs absolute right-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-amber-50 text-[#451A03] border border-amber-200/90 shadow-[0_4px_14px_rgba(120,53,15,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </>
            )}

            {sortedCards.map((doc, idx) => {
              const offset = getCircularOffset(idx);
              const absOffset = Math.abs(offset);
              if (absOffset > 3) return null;

              const isCenter = offset === 0;
              const preset = getPresetMeta(doc.preset_type);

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
              const rimColor = "#FB923C";

              return (
                <React.Fragment key={`${doc.id}-${idx}`}>
                  {/* Contact Shadow beneath 3D Card matching EMI Hero Carousel */}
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
                        ? `radial-gradient(ellipse at center, rgba(18, 6, 0, 0.88) 0%, ${rimColor}45 48%, rgba(0,0,0,0) 75%)`
                        : "radial-gradient(ellipse at center, rgba(18, 6, 0, 0.78) 0%, rgba(28, 10, 0, 0.34) 48%, rgba(0,0,0,0) 74%)",
                    }}
                    className="absolute pointer-events-none rounded-full blur-[5px] w-[205px] h-[22px]"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (isCenter) {
                        router.push(`/documents/${doc.id}`);
                      } else if (offset < 0) {
                        goPrev();
                      } else {
                        goNext();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (isCenter) router.push(`/documents/${doc.id}`);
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
                      background: "linear-gradient(180deg, #FFFFFF 0%, #FFF7ED 100%)",
                      borderTopColor: isCenter ? rimColor : `${rimColor}75`,
                      borderLeftColor: isCenter ? rimColor : `${rimColor}75`,
                      borderRightColor: isCenter ? rimColor : `${rimColor}75`,
                      borderBottomColor: rimColor,
                      boxShadow: isCenter
                        ? `0 0 22px ${rimColor}88, 0 18px 26px -10px rgba(0,0,0,0.62)`
                        : "0 14px 22px -8px rgba(0,0,0,0.52)",
                    }}
                    className={cn(
                      "absolute cursor-pointer flex flex-col items-center justify-between text-center w-[158px] h-[206px] rounded-[24px] px-2.5 pt-2.5 pb-3",
                      isCenter
                        ? "border-2 border-b-[4px]"
                        : "border-[1.5px] border-b-[3px]"
                    )}
                  >
                    {/* One-time subtle sheen sweep across centered card */}
                    {isCenter && fanReady && !isIntroComplete && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none z-20"
                      >
                        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent animate-emi-center-sheen" />
                      </div>
                    )}

                    {/* Real Document Thumbnail Preview inside exact 78px stage */}
                    <div className="relative w-full h-[78px] rounded-[14px] overflow-hidden border border-amber-100 shrink-0">
                      <EncryptedThumbnail
                        documentId={doc.id}
                        file={doc.primary_file}
                        presetType={doc.preset_type}
                        title={doc.title}
                        isBlurred={isBlurred}
                        className="w-full h-full"
                        iconClassName="w-5 h-5"
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-white/92 text-[#9A3412] text-[8px] font-black shadow-2xs">
                        {preset.shortLabel}
                      </span>
                    </div>

                    {/* Reminder Label + Target Date + Document Title (matching Garage 1:1) */}
                    <div className="w-full min-w-0 px-0.5">
                      <p
                        className="font-extrabold text-[#451A03] truncate leading-tight text-[13px]"
                        title={doc.title}
                      >
                        {doc.lifecycle.target_date_label || preset.shortLabel}
                      </p>
                      <p
                        suppressHydrationWarning
                        className="font-black text-[#451A03] tracking-tight truncate mt-0.5 text-[19px] leading-tight"
                      >
                        {doc.lifecycle.target_date
                          ? formatDocumentDate(doc.lifecycle.target_date)
                          : doc.holder_name || preset.shortLabel}
                      </p>
                      <p className="text-[9.5px] font-semibold text-black/80 truncate mt-0.5">
                        {doc.title}
                      </p>
                    </div>

                    {/* Bottom Status Pill */}
                    <div className="pt-0.5">{renderStatusPill(doc)}</div>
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
                  aria-label={`View document ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                    isDotActive
                      ? "w-5 bg-[#FB923C] shadow-[0_0_8px_rgba(251,146,60,0.85)]"
                      : "w-1.5 bg-orange-400/35 hover:bg-orange-400/60"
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
