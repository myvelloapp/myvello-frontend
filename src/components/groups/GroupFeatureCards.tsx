"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowRight } from "@/components/icons/SolarIcons";
import {
  GROUP_FEATURE_CONFIG,
  GROUP_FEATURE_ORDER,
  GroupFeatureType,
  formatGroupCountLabel,
} from "@/lib/groupFeatures";
import { cn } from "@/lib/utils";

export type GroupFilterTab = "all" | GroupFeatureType;

interface GroupFeatureCardsProps {
  counts: Record<GroupFeatureType, number>;
  activeFilter: GroupFilterTab;
  onSelectFeature: (feature: GroupFilterTab) => void;
}

/**
 * Top 3 feature category summary cards:
 * - Mobile: Horizontal peek swiper (2 full cards + partial 3rd card peek)
 * - Desktop (lg+): Clean 3-column grid
 */
export function GroupFeatureCards({
  counts,
  activeFilter,
  onSelectFeature,
}: GroupFeatureCardsProps) {
  const cardRefs = useRef<Partial<Record<GroupFeatureType, HTMLButtonElement | null>>>({});

  // Keep the active category card visible in the horizontal mobile swiper
  useEffect(() => {
    if (activeFilter === "all") return;
    const el = cardRefs.current[activeFilter];
    if (el && el.parentElement && el.parentElement.scrollWidth > el.parentElement.clientWidth) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeFilter]);

  return (
    <div
      className={cn(
        "flex gap-2.5 sm:gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar",
        "-mx-3.5 px-3.5 scroll-px-3.5 pt-1 pb-2 -mt-1 sm:mx-0 sm:px-0 sm:scroll-px-0 sm:pt-0.5 sm:pb-1.5",
        "lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:py-0 lg:mt-0"
      )}
    >
      {GROUP_FEATURE_ORDER.map((featureKey, idx) => {
        const meta = GROUP_FEATURE_CONFIG[featureKey];
        const count = counts[featureKey] ?? 0;
        const isSelected = activeFilter === featureKey;

        const selectedCardClasses =
          featureKey === "emi"
            ? "border-[#0B8F3B]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(11,143,59,0.22)]"
            : featureKey === "subscription"
            ? "border-violet-600/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(124,58,237,0.20)]"
            : featureKey === "vehicle"
            ? "border-[#881337]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(136,19,55,0.22)]"
            : "border-amber-500/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(217,119,6,0.20)]";

        const titleInkClass =
          featureKey === "emi"
            ? "text-[#02361B]"
            : featureKey === "subscription"
            ? "text-[#1E1042]"
            : featureKey === "vehicle"
            ? "text-[#4A0D1D]"
            : "text-[#451A03]";

        const selectedArrowClasses =
          featureKey === "emi"
            ? "bg-[#0B8F3B] text-white border-[#0B8F3B]"
            : featureKey === "subscription"
            ? "bg-violet-600 text-white border-violet-600"
            : featureKey === "vehicle"
            ? "bg-[#881337] text-white border-[#881337]"
            : "bg-amber-600 text-white border-amber-600";

        return (
          <button
            key={featureKey}
            ref={(el) => {
              cardRefs.current[featureKey] = el;
            }}
            type="button"
            onClick={() => onSelectFeature(isSelected ? "all" : featureKey)}
            aria-pressed={isSelected}
            style={{ animationDelay: `${idx * 65}ms` }}
            className={cn(
              "animate-emi-stat-in group relative shrink-0 w-[42.2vw] min-w-[158px] max-w-[235px] sm:w-[31.8%] sm:min-w-[210px] sm:max-w-none lg:w-full",
              "snap-start rounded-[18px] sm:rounded-[20px] border px-3 py-2 sm:px-4 sm:py-2.5 text-left overflow-hidden flex flex-col justify-between min-h-[84px] sm:min-h-[98px]",
              "transition-all cursor-pointer active:scale-[0.985] touch-manipulation select-none outline-none",
              featureKey === "emi"
                ? "focus-visible:outline-2 focus-visible:outline-emerald-600"
                : featureKey === "subscription"
                ? "focus-visible:outline-2 focus-visible:outline-violet-600"
                : featureKey === "vehicle"
                ? "focus-visible:outline-2 focus-visible:outline-[#881337]"
                : "focus-visible:outline-2 focus-visible:outline-amber-600",
              meta.cardBgClass,
              isSelected
                ? selectedCardClasses
                : cn(
                    "shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-6px_rgba(20,18,16,0.08)]",
                    meta.cardBorderClass,
                    meta.cardHoverBorderClass
                  )
            )}
          >
            {/* Top Header Row: Title + Top-Right Arrow */}
            <div className="relative z-10 w-full flex items-center justify-between gap-1.5">
              <h2 className={cn("text-[13.5px] sm:text-base font-black tracking-tight leading-tight truncate", titleInkClass)}>
                {meta.cardTitle}
              </h2>

              <span
                aria-hidden="true"
                className={cn(
                  "w-5.5 h-5.5 sm:w-6.5 sm:h-6.5 rounded-full border shadow-[0_2px_6px_rgba(20,18,16,0.08)] flex items-center justify-center shrink-0 transition-all group-hover:translate-x-0.5",
                  isSelected
                    ? selectedArrowClasses
                    : cn("bg-white/95 group-hover:bg-white border-white", titleInkClass)
                )}
              >
                <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.4]" />
              </span>
            </div>

            {/* Bottom Row: Bold Group Count on Left + Clean Transparent 3D Artwork on Right */}
            <div className="relative z-10 mt-1 sm:mt-1.5 flex items-end justify-between gap-1 w-full">
              <div className="pb-0.5 min-w-0">
                <span className={cn("text-[14.5px] sm:text-lg font-black tracking-tight block leading-none", titleInkClass)}>
                  {formatGroupCountLabel(count)}
                </span>
                <span
                  className={cn(
                    "inline-block mt-1 text-[9.5px] sm:text-[10.5px] font-bold leading-none",
                    featureKey === "emi"
                      ? "text-emerald-700"
                      : featureKey === "subscription"
                      ? "text-violet-700"
                      : featureKey === "vehicle"
                      ? "text-[#881337]"
                      : "text-amber-700"
                  )}
                >
                  {isSelected ? "Clear filter" : "View all"}
                </span>
              </div>

              <div
                style={{ animationDelay: `${idx * 65 + 95}ms` }}
                className="relative w-[52px] h-[44px] sm:w-[68px] sm:h-[54px] shrink-0 flex items-end justify-end pointer-events-none select-none -mr-0.5 -mb-1 sm:-mb-1.5 animate-emi-thumb-pop"
              >
                <div className="absolute inset-1 rounded-full bg-white/45 blur-md" />
                <Image
                  src={meta.artwork}
                  alt={meta.cardTitle}
                  width={68}
                  height={54}
                  unoptimized
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(2,54,27,0.12)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
