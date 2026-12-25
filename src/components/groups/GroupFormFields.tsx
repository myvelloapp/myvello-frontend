"use client";

import React from "react";
import Image from "next/image";
import { Check } from "@/components/icons/SolarIcons";
import {
  GROUP_FEATURE_CONFIG,
  GROUP_FEATURE_ORDER,
  GROUP_NAME_SUGGESTIONS,
  GroupFeatureType,
} from "@/lib/groupFeatures";
import { cn } from "@/lib/utils";

const SELECTED_RING_CLASS: Record<GroupFeatureType, string> = {
  emi: "border-[#0B8F3B]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(11,143,59,0.22)]",
  subscription: "border-violet-600/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(124,58,237,0.20)]",
  document: "border-amber-500/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(217,119,6,0.20)]",
  vehicle: "border-[#881337]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(136,19,55,0.22)]",
};

const CHECK_BADGE_CLASS: Record<GroupFeatureType, { active: string; idle: string }> = {
  emi: {
    active: "bg-[#0B8F3B] border-[#0B8F3B] text-white shadow-xs",
    idle: "bg-white/95 border-emerald-300/90 text-transparent",
  },
  subscription: {
    active: "bg-violet-600 border-violet-600 text-white shadow-xs",
    idle: "bg-white/95 border-violet-300/90 text-transparent",
  },
  document: {
    active: "bg-amber-600 border-amber-600 text-white shadow-xs",
    idle: "bg-white/95 border-amber-300/90 text-transparent",
  },
  vehicle: {
    active: "bg-[#881337] border-[#881337] text-white shadow-xs",
    idle: "bg-white/95 border-[#E5A4B4] text-transparent",
  },
};

const PILL_THEME_CLASS: Record<
  GroupFeatureType,
  { active: string; idle: string; dot: string; caption: string }
> = {
  emi: {
    active: "bg-[#0B8F3B] border-[#0B8F3B] text-white font-bold shadow-xs",
    idle: "bg-[#F1FBF5] border-[#CBEFE0] text-[#0E6A39] hover:bg-[#E2F6EA]",
    dot: "bg-[#0B8F3B]",
    caption: "Loans & EMIs",
  },
  subscription: {
    active: "bg-violet-600 border-violet-600 text-white font-bold shadow-xs",
    idle: "bg-[#F7F3FF] border-[#E3D7FC] text-[#6B3FA0] hover:bg-[#ECE4FD]",
    dot: "bg-violet-600",
    caption: "Subscriptions",
  },
  document: {
    active: "bg-amber-600 border-amber-600 text-white font-bold shadow-xs",
    idle: "bg-[#FFFBF0] border-[#FCE8B8] text-[#946010] hover:bg-[#FEF0D2]",
    dot: "bg-amber-600",
    caption: "Documents",
  },
  vehicle: {
    active: "bg-[#881337] border-[#881337] text-white font-bold shadow-xs",
    idle: "bg-[#FDF6F7] border-[#F5D5DC] text-[#881337] hover:bg-[#FCEEF1]",
    dot: "bg-[#881337]",
    caption: "Garage & Vehicles",
  },
};

interface FeatureScopeSelectorProps {
  selectedFeatures: GroupFeatureType[];
  onToggleFeature: (feature: GroupFeatureType) => void;
  compact?: boolean;
  disabled?: boolean;
  busyFeature?: GroupFeatureType | null;
  showStatusText?: boolean;
}

/**
 * Multi-select feature scope cards matching My Groups frosted card aesthetics.
 */
export function FeatureScopeSelector({
  selectedFeatures,
  onToggleFeature,
  compact = false,
  disabled = false,
  busyFeature = null,
  showStatusText = false,
}: FeatureScopeSelectorProps) {
  return (
    <div className={cn("grid grid-cols-2 sm:grid-cols-4", compact ? "gap-2" : "gap-2.5 sm:gap-3.5")}>
      {GROUP_FEATURE_ORDER.map((featureKey, idx) => {
        const meta = GROUP_FEATURE_CONFIG[featureKey];
        const isSelected = selectedFeatures.includes(featureKey);
        const isBusy = busyFeature === featureKey;
        const checkColors = CHECK_BADGE_CLASS[featureKey];

        return (
          <button
            key={featureKey}
            type="button"
            disabled={disabled || Boolean(busyFeature)}
            onClick={() => onToggleFeature(featureKey)}
            aria-pressed={isSelected}
            style={{ animationDelay: `${idx * 65}ms` }}
            className={cn(
              "animate-emi-stat-in group relative text-left flex flex-col justify-between overflow-hidden",
              "transition-all select-none touch-manipulation outline-none focus-visible:outline-2 focus-visible:outline-emerald-600",
              "border-[1.5px]",
              disabled || Boolean(busyFeature)
                ? "cursor-default"
                : "cursor-pointer active:scale-[0.985]",
              !isSelected && showStatusText && "opacity-80 hover:opacity-100",
              compact
                ? "rounded-2xl p-2.5 min-h-[86px]"
                : "rounded-[18px] sm:rounded-[20px] p-2.5 sm:p-4 min-h-[104px] sm:min-h-[126px]",
              meta.cardBgClass,
              isSelected
                ? SELECTED_RING_CLASS[featureKey]
                : cn(
                    "shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-6px_rgba(2,54,27,0.07)]",
                    meta.cardBorderClass,
                    meta.cardHoverBorderClass
                  )
            )}
          >
            {/* Top Row: Transparent 3D Artwork + Circular Selection Indicator */}
            <div className="relative z-10 flex items-start justify-between gap-1 w-full">
              <div
                className={cn(
                  "relative shrink-0 flex items-center justify-start pointer-events-none select-none",
                  compact ? "w-9 h-8" : "w-11 h-9 sm:w-15 sm:h-13"
                )}
              >
                <div className="absolute inset-0.5 rounded-full bg-white/45 blur-md" />
                <Image
                  src={meta.artwork}
                  alt={meta.cardTitle}
                  width={64}
                  height={54}
                  unoptimized
                  style={{ animationDelay: `${idx * 65 + 95}ms` }}
                  className="animate-emi-thumb-pop relative z-10 w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(2,54,27,0.12)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <span
                aria-hidden="true"
                className={cn(
                  "rounded-full flex items-center justify-center border-[1.5px] transition-all shrink-0",
                  compact ? "w-4.5 h-4.5" : "w-5.5 h-5.5 sm:w-6.5 sm:h-6.5",
                  isSelected ? checkColors.active : checkColors.idle
                )}
              >
                {isBusy ? (
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check
                    className={cn(
                      "stroke-[3]",
                      compact ? "w-2.5 h-2.5" : "w-3 h-3 sm:w-3.5 sm:h-3.5"
                    )}
                  />
                )}
              </span>
            </div>

            {/* Bottom Text Row: Feature Title + Concise Subtitle */}
            <div className={cn("relative z-10 min-w-0 w-full", compact ? "mt-1.5" : "mt-2 sm:mt-3")}>
              <span
                className={cn(
                  "font-black text-[#02361B] tracking-tight block leading-tight truncate",
                  compact ? "text-[11.5px]" : "text-[12.5px] sm:text-[15.5px]"
                )}
              >
                {meta.cardTitle}
              </span>
              <span
                className={cn(
                  "font-medium tracking-[-0.01em] block leading-tight truncate mt-0.5",
                  compact ? "text-[9.5px]" : "text-[10px] sm:text-xs",
                  showStatusText && isSelected
                    ? "text-[#0E6A39] font-semibold"
                    : "text-slate-500"
                )}
              >
                {showStatusText
                  ? isSelected
                    ? "Active"
                    : disabled
                    ? "Inactive"
                    : "Tap to enable"
                  : PILL_THEME_CLASS[featureKey].caption}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

interface FeatureNameSuggestionsProps {
  selectedFeatures: GroupFeatureType[];
  currentName: string;
  onSelect: (preset: string) => void;
  compact?: boolean;
}

/**
 * Renders feature-tailored name pills; automatically stacks sections underneath each other
 * when multiple features are active.
 */
export function FeatureNameSuggestions({
  selectedFeatures,
  currentName,
  onSelect,
  compact = false,
}: FeatureNameSuggestionsProps) {
  const orderedSelected = GROUP_FEATURE_ORDER.filter((f) =>
    selectedFeatures.includes(f)
  );
  const activeFeatures: GroupFeatureType[] =
    orderedSelected.length > 0 ? orderedSelected : ["emi"];
  const isMulti = activeFeatures.length > 1;

  return (
    <div className={cn(isMulti ? "space-y-3" : "")}>
      {activeFeatures.map((featureKey) => {
        const meta = GROUP_FEATURE_CONFIG[featureKey];
        const theme = PILL_THEME_CLASS[featureKey];
        const presets = GROUP_NAME_SUGGESTIONS[featureKey];

        return (
          <div key={featureKey}>
            {isMulti && (
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", theme.dot)} />
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  {meta.cardTitle}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              {presets.map((preset) => {
                const isActive = currentName === preset;
                return (
                  <button
                    key={`${featureKey}-${preset}`}
                    type="button"
                    onClick={() => onSelect(preset)}
                    className={cn(
                      "rounded-full font-semibold border transition-all cursor-pointer active:scale-95 touch-manipulation",
                      compact
                        ? "px-2.5 py-1 text-[11px]"
                        : "px-3 py-1.5 text-xs",
                      isActive ? theme.active : theme.idle
                    )}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
