"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCarouselSwipe } from "@/hooks/useCarouselSwipe";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import {
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Car,
  Bike,
  Truck,
} from "@/components/icons/SolarIcons";
import { NavGarageIcon } from "@/components/icons/NavIcons";
import { cn } from "@/lib/utils";
import { HeroAmbientCometOverlay } from "@/components/dashboard/HeroAmbientCometOverlay";
import type { Vehicle } from "@/types/vehicle";
import { formatVehicleDate, getVehicleDisplayTitle } from "@/lib/vehicles/presets";
import { buildVehicleThumbnailGradient } from "@/lib/vehicles/tintGradient";
import { compareHeroDays } from "@/lib/heroSort";

export interface VehicleHeroCarousel3DProps {
  vehicles: Vehicle[];
  isLoading?: boolean;
  variant?: "mobile-hero" | "desktop-widget";
}

function VehicleFallbackIcon({ vehicleClass }: { vehicleClass: string }) {
  if (vehicleClass === "two_wheeler") {
    return <Bike className="w-10 h-10 text-[#881337]" />;
  }
  if (vehicleClass === "commercial_goods") {
    return <Truck className="w-10 h-10 text-amber-700" />;
  }
  return <Car className="w-10 h-10 text-[#881337]" />;
}

export function VehicleHeroCarousel3D({
  vehicles,
  isLoading,
  variant = "desktop-widget",
}: VehicleHeroCarousel3DProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasFannedOut, setHasFannedOut] = useState(false);
  const [isIntroComplete, setIsIntroComplete] = useState(false);

  // Method B: Upcoming/Today soonest-first -> Expired behind -> Missing dates last
  const sortedCards = useMemo(() => {
    const active = vehicles.filter((v) => v.status !== "archived");
    return [...active].sort((a, b) => {
      const cmp = compareHeroDays(a.lifecycle.days_until_due, b.lifecycle.days_until_due);
      return cmp !== 0 ? cmp : a.id - b.id;
    });
  }, [vehicles]);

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

  const formatCountdownText = (days: number | null | undefined) => {
    if (days === null || days === undefined) return "Add dates";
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

  const renderStatusPill = (vehicle: Vehicle) => {
    const days = vehicle.lifecycle.days_until_due;
    const isOverdue = typeof days === "number" && days < 0;
    const isDueSoon = typeof days === "number" && days >= 0 && days <= 30;
    const isMissingDates = days === null || days === undefined;

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-bold border px-3 py-1 text-[10.5px] leading-none",
          isOverdue
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : isDueSoon
            ? "bg-amber-100/95 text-amber-900 border-amber-200"
            : isMissingDates
            ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
            : "bg-emerald-50 text-emerald-800 border-emerald-200"
        )}
      >
        <ClockCircleIcon className="w-3 h-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
        <span>{formatCountdownText(days)}</span>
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
          : "rounded-[24px] pt-[5.35rem] pb-7 px-2 shadow-[0_12px_32px_-8px_rgba(74,13,29,0.28)] border border-[#4A0D1D]/20"
      )}
    >
      {/* Isolated background layer with live crimson/rose metallic comet light pass */}
      <div
        aria-hidden="true"
        className="absolute -inset-[1px] z-0 isolate overflow-hidden pointer-events-none"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/garage-categories/hero-carousel-bg.webp')" }}
        />
        <HeroAmbientCometOverlay variant="garage" />
      </div>

      {/* Desktop-only centered heading positioned right above cards without shifting cards or bg */}
      {!isMobileHero && (
        <div className="absolute top-[34px] inset-x-0 z-20 flex items-center justify-center pointer-events-none">
          <h3 className="text-[21px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
            Next Reminder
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
                <div className="w-24 h-16 rounded-2xl bg-white/25 mt-1" />
                <div className="w-full flex flex-col items-center gap-1.5">
                  <div className="h-3 w-16 rounded-full bg-white/25" />
                  <div className="h-5 w-24 rounded-lg bg-white/35" />
                  <div className="h-2.5 w-20 rounded-full bg-white/20" />
                </div>
                <div className="h-5 w-20 rounded-full bg-white/25" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <div className="w-5 h-1.5 rounded-full bg-rose-300/60 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-white/25 animate-pulse" />
            </div>
          </div>
        ) : total === 0 ? (
          <div className="w-full flex flex-col items-center justify-end gap-3 text-center px-4 h-[246px] pb-[50px]">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-rose-300/35 flex items-center justify-center text-rose-200 mb-2.5">
                <NavGarageIcon.Outline className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-white">No Vehicle Reminders Yet</p>
              <p className="text-[11px] text-rose-100/80 mt-1 max-w-[260px] leading-snug">
                Add a vehicle to track RC, Insurance, PUC &amp; FC renewals automatically.
              </p>
            </div>
            <Link
              href="/vehicles/new"
              className="h-9 px-4 rounded-full btn-gradient-maroon text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              Add Vehicle
            </Link>
          </div>
        ) : (
          <div className="relative w-full flex items-center justify-center h-[228px]">
            {/* Desktop Left/Right Arrow Controls */}
            {!isMobileHero && total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous vehicle reminder"
                  className="tap-target-abs absolute left-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-[#FCEEF1] text-[#4A0D1D] border border-[#F7E5E9] shadow-[0_4px_14px_rgba(74,13,29,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next vehicle reminder"
                  className="tap-target-abs absolute right-[1px] top-[calc(50%+8px)] -translate-y-1/2 z-50 w-7.5 h-7.5 rounded-full bg-white/95 hover:bg-[#FCEEF1] text-[#4A0D1D] border border-[#F7E5E9] shadow-[0_4px_14px_rgba(74,13,29,0.28)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </>
            )}

            {sortedCards.map((vehicle, idx) => {
              const offset = getCircularOffset(idx);
              const absOffset = Math.abs(offset);
              if (absOffset > 3) return null;

              const isCenter = offset === 0;
              const gradientStyle = buildVehicleThumbnailGradient(
                vehicle.dominant_tint,
                Boolean(vehicle.image_url)
              );
              const rimColor = gradientStyle.borderColor;
              const cardBg = gradientStyle.background;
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
                absOffset === 0
                  ? "0px"
                  : absOffset === 1
                  ? "8px"
                  : absOffset === 2
                  ? "16px"
                  : "22px";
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

              const targetHref =
                vehicle.compliance && !vehicle.compliance.is_complete
                  ? `/vehicles/${vehicle.id}?tab=documents`
                  : `/vehicles/${vehicle.id}`;

              return (
                <React.Fragment key={vehicle.id}>
                  {/* Standing Floor / Contact Shadow */}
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
                        ? `radial-gradient(ellipse at center, rgba(16, 2, 6, 0.88) 0%, ${rimColor}40 48%, rgba(0,0,0,0) 75%)`
                        : "radial-gradient(ellipse at center, rgba(16, 2, 6, 0.78) 0%, rgba(46, 6, 18, 0.34) 48%, rgba(0,0,0,0) 74%)",
                    }}
                    className="absolute pointer-events-none rounded-full blur-[5px] w-[205px] h-[22px]"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (isCenter) {
                        router.push(targetHref);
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
                          router.push(targetHref);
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
                      background: cardBg,
                      borderTopColor: isCenter ? rimColor : `${rimColor}80`,
                      borderLeftColor: isCenter ? rimColor : `${rimColor}80`,
                      borderRightColor: isCenter ? rimColor : `${rimColor}80`,
                      borderBottomColor: rimColor,
                      boxShadow: isCenter
                        ? `0 0 22px ${rimColor}75, 0 18px 26px -10px rgba(0,0,0,0.62)`
                        : "0 14px 22px -8px rgba(0,0,0,0.52)",
                    }}
                    className={cn(
                      "absolute cursor-pointer flex flex-col items-center justify-between text-center w-[158px] h-[206px] rounded-[24px] px-2.5 pt-2.5 pb-3",
                      isCenter
                        ? "border-2 border-b-[4px]"
                        : "border-[1.5px] border-b-[3px]"
                    )}
                  >
                    {/* Subtle sheen sweep on centered card */}
                    {isCenter && fanReady && !isIntroComplete && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none z-20"
                      >
                        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent animate-emi-center-sheen" />
                      </div>
                    )}

                    {/* Vehicle Cutout Image or Class Icon */}
                    <div className="w-full flex items-center justify-center shrink-0 overflow-hidden h-[78px]">
                      {vehicle.image_url ? (
                        <img
                          src={vehicle.image_url}
                          alt={getVehicleDisplayTitle(vehicle)}
                          className="max-h-full max-w-full object-contain pointer-events-none select-none mix-blend-multiply"
                        />
                      ) : (
                        <VehicleFallbackIcon vehicleClass={vehicle.vehicle_class} />
                      )}
                    </div>

                    {/* Reminder Label + Due Date + Vehicle Name */}
                    <div className="w-full min-w-0 px-0.5">
                      <p
                        className="font-extrabold text-[#4A0D1D] truncate leading-tight text-[13px]"
                        title={getVehicleDisplayTitle(vehicle)}
                      >
                        {vehicle.lifecycle.target_date_label || "Renewal"}
                      </p>
                      <p
                        suppressHydrationWarning
                        className="font-black text-[#2A0510] tracking-tight truncate mt-0.5 text-[19px] leading-tight"
                      >
                        {vehicle.lifecycle.target_date
                          ? formatVehicleDate(vehicle.lifecycle.target_date)
                          : vehicle.formatted_plate}
                      </p>
                      <p className="text-[9.5px] font-semibold text-black/80 truncate mt-0.5">
                        {getVehicleDisplayTitle(vehicle)}
                      </p>
                    </div>

                    {/* Bottom Status Pill */}
                    <div className="pt-0.5">{renderStatusPill(vehicle)}</div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Pagination Indicators (reserve slot when total === 1 so card stays seated identically on stage ring) */}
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
                  aria-label={`View vehicle reminder ${idx + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                    isDotActive
                      ? "w-5 bg-[#FB7185] shadow-[0_0_8px_rgba(251,113,133,0.85)]"
                      : "w-1.5 bg-rose-300/35 hover:bg-rose-300/60"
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
