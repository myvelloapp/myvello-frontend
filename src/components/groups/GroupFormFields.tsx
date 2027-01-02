"use client";

import React from "react";
import Image from "next/image";
import { Check } from "@/components/icons/SolarIcons";
import {
  GROUP_FEATURE_CONFIG,
  GROUP_FEATURE_ORDER,
  GroupFeatureType,
  getGroupComboLabel,
  getGroupNameSuggestions,
} from "@/lib/groupFeatures";
import { cn } from "@/lib/utils";

const TITLE_INK_CLASS: Record<GroupFeatureType, string> = {
  emi: "text-[#02361B]",
  subscription: "text-[#1E1042]",
  document: "text-[#451A03]",
  vehicle: "text-[#4A0D1D]",
};

const CAPTION_COLOR_CLASS: Record<GroupFeatureType, string> = {
  emi: "text-[#5A7D6B]",
  subscription: "text-[#6B5B8A]",
  document: "text-[#8C6A4A]",
  vehicle: "text-[#7E525E]",
};

const SELECTED_RING_CLASS: Record<GroupFeatureType, string> = {
  emi: "border-[#0B8F3B]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(11,143,59,0.20)]",
  subscription: "border-violet-600/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(124,58,237,0.18)]",
  document: "border-amber-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(217,119,6,0.18)]",
  vehicle: "border-[#881337]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(136,19,55,0.20)]",
};

const CHECK_BADGE_CLASS: Record<GroupFeatureType, { active: string; idle: string }> = {
  emi: {
    active: "bg-[#0B8F3B] border-[#0B8F3B] text-white shadow-xs",
    idle: "bg-white/95 border-[#CBEFE0] text-transparent",
  },
  subscription: {
    active: "bg-violet-600 border-violet-600 text-white shadow-xs",
    idle: "bg-white/95 border-[#DFD2FB] text-transparent",
  },
  document: {
    active: "bg-amber-600 border-amber-600 text-white shadow-xs",
    idle: "bg-white/95 border-[#F8DFAC] text-transparent",
  },
  vehicle: {
    active: "bg-[#881337] border-[#881337] text-white shadow-xs",
    idle: "bg-white/95 border-[#F2CFD7] text-transparent",
  },
};

const PILL_THEME_CLASS: Record<
  GroupFeatureType,
  { active: string; idle: string; dot: string; caption: string }
> = {
  emi: {
    active: "bg-[#0B8F3B] border-[#0B8F3B] text-white font-bold shadow-xs",
    idle: "bg-[#F1FBF5] border-[#CBEFE0]/70 text-[#0E6A39] hover:bg-[#E2F6EA]",
    dot: "bg-[#0B8F3B]",
    caption: "Loans & EMIs",
  },
  subscription: {
    active: "bg-violet-600 border-violet-600 text-white font-bold shadow-xs",
    idle: "bg-[#F7F3FF] border-[#DFD2FB]/70 text-[#6B3FA0] hover:bg-[#ECE4FD]",
    dot: "bg-violet-600",
    caption: "Subscriptions",
  },
  document: {
    active: "bg-amber-600 border-amber-600 text-white font-bold shadow-xs",
    idle: "bg-[#FFFBF0] border-[#F8DFAC]/70 text-[#946010] hover:bg-[#FEF0D2]",
    dot: "bg-amber-600",
    caption: "Documents",
  },
  vehicle: {
    active: "bg-[#881337] border-[#881337] text-white font-bold shadow-xs",
    idle: "bg-[#FDF6F7] border-[#F2CFD7]/70 text-[#881337] hover:bg-[#FCEEF1]",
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
 * Multi-select feature scope cards matching My Groups soft-border card aesthetics.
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
              "transition-all select-none touch-manipulation outline-none border",
              featureKey === "emi"
                ? "focus-visible:outline-2 focus-visible:outline-emerald-600"
                : featureKey === "subscription"
                ? "focus-visible:outline-2 focus-visible:outline-violet-600"
                : featureKey === "vehicle"
                ? "focus-visible:outline-2 focus-visible:outline-[#881337]"
                : "focus-visible:outline-2 focus-visible:outline-amber-600",
              disabled || Boolean(busyFeature)
                ? "cursor-default"
                : "cursor-pointer active:scale-[0.985]",
              !isSelected && showStatusText && "opacity-80 hover:opacity-100",
              compact
                ? "rounded-2xl p-2.5 min-h-[86px]"
                : "rounded-[18px] sm:rounded-[20px] p-3 sm:p-4 min-h-[100px] sm:min-h-[124px]",
              meta.cardBgClass,
              isSelected
                ? SELECTED_RING_CLASS[featureKey]
                : cn(
                    "shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-8px_rgba(20,18,16,0.08)]",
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
                  className="animate-emi-thumb-pop relative z-10 w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(20,18,16,0.12)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <span
                aria-hidden="true"
                className={cn(
                  "rounded-full flex items-center justify-center border transition-all shrink-0",
                  compact ? "w-4.5 h-4.5" : "w-5.5 h-5.5 sm:w-6 sm:h-6",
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
                  "font-black tracking-tight block leading-tight truncate",
                  TITLE_INK_CLASS[featureKey],
                  compact ? "text-[11.5px]" : "text-[12.5px] sm:text-[15.5px]"
                )}
              >
                {meta.cardTitle}
              </span>
              <span
                className={cn(
                  "font-medium tracking-[-0.01em] block leading-tight truncate mt-0.5",
                  compact ? "text-[9.5px]" : "text-[10px] sm:text-xs",
                  CAPTION_COLOR_CLASS[featureKey],
                  showStatusText && isSelected && "font-semibold"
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
 * Smart combo-aware group name suggestions:
 * - Single module: displays tailored names in that module's pastel theme
 * - Multiple modules (pairs, triples, all 4): displays ONE unified combo-specific
 *   suggestion set with multi-dot header & warm Obsidian/Gold pills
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
  const presets = getGroupNameSuggestions(activeFeatures);
  const comboLabel = getGroupComboLabel(activeFeatures);
  const singleTheme = PILL_THEME_CLASS[activeFeatures[0]];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex items-center -space-x-0.5 shrink-0">
            {activeFeatures.map((featureKey) => (
              <span
                key={featureKey}
                className={cn(
                  "w-2 h-2 rounded-full ring-1 ring-white",
                  PILL_THEME_CLASS[featureKey].dot
                )}
              />
            ))}
          </div>
          <span className="text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#786852] truncate">
            {isMulti ? `${comboLabel} Suggestions` : "Suggested Names"}
          </span>
        </div>

        <span className="text-[10px] font-semibold text-[#8C7A63] shrink-0">
          Tap to use
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        {presets.map((preset) => {
          const isActive = currentName === preset;
          const activeClass = isMulti
            ? "bg-[#141210] border-[#141210] text-white font-bold shadow-xs"
            : singleTheme.active;
          const idleClass = isMulti
            ? "bg-white border-[#EAE3D7]/80 text-[#3F3528] hover:border-[#D8CBB8] hover:bg-[#FAF8F4]"
            : singleTheme.idle;

          return (
            <button
              key={`${activeFeatures.join("+")}-${preset}`}
              type="button"
              onClick={() => onSelect(preset)}
              className={cn(
                "rounded-full font-semibold border transition-all cursor-pointer active:scale-95 touch-manipulation",
                compact
                  ? "px-2.5 py-1 text-[11px]"
                  : "px-3 py-1.5 text-[11.5px] sm:text-xs",
                isActive ? activeClass : idleClass
              )}
            >
              {preset}
            </button>
          );
        })}
      </div>
    </div>
  );
}
