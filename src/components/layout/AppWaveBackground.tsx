"use client";

import React, { memo } from "react";
import { cn } from "@/lib/utils";

interface FlowingWavesProps {
  className?: string;
  gradientPrefix?: string;
  theme?: "emerald" | "violet" | "amber" | "maroon" | "obsidian";
}

const WAVE_PALETTES = {
  emerald: {
    g4: ["#C5EAD9", "#E2F6EE", "#EDF8F2"],
    g3: ["#B7E5D1", "#D4F2E5", "#EBF9F3"],
    g2: ["#AEE1CB", "#C9EEDD", "#E2F7EE"],
    g1: ["#9DDDC2", "#BEE8D5"],
  },
  violet: {
    g4: ["#DDD2FC", "#ECE5FD", "#F3EFFC"],
    g3: ["#D1C2FA", "#E4DBFC", "#F3EFFC"],
    g2: ["#C5B3F8", "#DCD0FB", "#EDE8FC"],
    g1: ["#B59EF5", "#CFC1F9"],
  },
  amber: {
    g4: ["#FEF0D3", "#FFF7E8", "#FFFCF5"],
    g3: ["#FDE8BE", "#FEF3DC", "#FFFCF5"],
    g2: ["#FCE0AA", "#FDECD0", "#FFF7E8"],
    g1: ["#FAD79B", "#FDE8C4"],
  },
  maroon: {
    g4: ["#F9DCE2", "#FBECEF", "#FDF6F7"],
    g3: ["#F4CAD4", "#F8E1E6", "#FDF6F7"],
    g2: ["#EDB7C4", "#F5D7DF", "#FBECEF"],
    g1: ["#E5A4B4", "#F2CBD5"],
  },
  obsidian: {
    g4: ["#F7ECD0", "#FBF5E6", "#FDFBF7"],
    g3: ["#F3E4BE", "#F9EFD7", "#FDFBF7"],
    g2: ["#EEDBA9", "#F5E9C9", "#FBF6EA"],
    g1: ["#E7CE8E", "#F0DFAF"],
  },
} as const;

/**
 * Top-right organic flowing wave artwork supporting Emerald (EMI) and Violet (Subscriptions) themes.
 * Uses an explicit deterministic gradientPrefix so SVG gradient IDs match SSR and never collide.
 */
export function TopRightFlowingWaves({
  className,
  gradientPrefix = "global",
  theme = "emerald",
}: FlowingWavesProps) {
  const palette = WAVE_PALETTES[theme];
  const g1 = `${gradientPrefix}-trWaveGrad1`;
  const g2 = `${gradientPrefix}-trWaveGrad2`;
  const g3 = `${gradientPrefix}-trWaveGrad3`;
  const g4 = `${gradientPrefix}-trWaveGrad4`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute top-0 right-0 w-[85vw] sm:w-[65vw] lg:w-[50vw] max-w-[950px] aspect-[650/360] pointer-events-none select-none transform-gpu",
        className
      )}
    >
      <svg
        viewBox="0 0 650 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={g4} x1="100%" y1="0%" x2="0%" y2="70%">
            <stop offset="0%" stopColor={palette.g4[0]} stopOpacity="0.62" />
            <stop offset="60%" stopColor={palette.g4[1]} stopOpacity="0.34" />
            <stop offset="100%" stopColor={palette.g4[2]} stopOpacity="0.0" />
          </linearGradient>

          <linearGradient id={g3} x1="100%" y1="0%" x2="10%" y2="60%">
            <stop offset="0%" stopColor={palette.g3[0]} stopOpacity="0.72" />
            <stop offset="55%" stopColor={palette.g3[1]} stopOpacity="0.48" />
            <stop offset="100%" stopColor={palette.g3[2]} stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id={g2} x1="100%" y1="10%" x2="25%" y2="50%">
            <stop offset="0%" stopColor={palette.g2[0]} stopOpacity="0.82" />
            <stop offset="50%" stopColor={palette.g2[1]} stopOpacity="0.56" />
            <stop offset="100%" stopColor={palette.g2[2]} stopOpacity="0.16" />
          </linearGradient>

          <linearGradient id={g1} x1="100%" y1="15%" x2="40%" y2="40%">
            <stop offset="0%" stopColor={palette.g1[0]} stopOpacity="0.88" />
            <stop offset="100%" stopColor={palette.g1[1]} stopOpacity="0.46" />
          </linearGradient>
        </defs>

        {/* Outermost soft sweep (Layer 4) */}
        <path
          d="M0 0 
             C110 70, 200 215, 330 225 
             C440 235, 530 205, 600 270 
             C625 295, 640 330, 650 360 
             L650 0 Z"
          fill={`url(#${g4})`}
        />

        {/* Middle wave ribbon (Layer 3) */}
        <path
          d="M100 0 
             C190 55, 260 150, 370 158 
             C470 165, 540 135, 605 185 
             C628 205, 642 235, 650 265 
             L650 0 Z"
          fill={`url(#${g3})`}
        />

        {/* Deeper crest (Layer 2) */}
        <path
          d="M210 0 
             C290 40, 360 100, 460 105 
             C540 110, 590 90, 625 125 
             C638 140, 646 155, 650 170 
             L650 0 Z"
          fill={`url(#${g2})`}
        />

        {/* Deepest corner wave accent (Layer 1) */}
        <path
          d="M370 0 
             C440 25, 500 60, 570 65 
             C610 70, 635 80, 650 105 
             L650 0 Z"
          fill={`url(#${g1})`}
        />
      </svg>
    </div>
  );
}

/**
 * Bottom-left organic flowing wave artwork supporting Emerald (EMI) and Violet (Subscriptions) themes.
 * Uses an explicit deterministic gradientPrefix so SVG gradient IDs match SSR and never collide.
 */
export function BottomLeftFlowingWaves({
  className,
  gradientPrefix = "global",
  theme = "emerald",
}: FlowingWavesProps) {
  const palette = WAVE_PALETTES[theme];
  const g1 = `${gradientPrefix}-blWaveGrad1`;
  const g2 = `${gradientPrefix}-blWaveGrad2`;
  const g3 = `${gradientPrefix}-blWaveGrad3`;
  const g4 = `${gradientPrefix}-blWaveGrad4`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute bottom-0 left-0 w-[85vw] sm:w-[65vw] lg:w-[50vw] max-w-[850px] aspect-[550/340] pointer-events-none select-none transform-gpu",
        className
      )}
    >
      <svg
        viewBox="0 0 550 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={g4} x1="0%" y1="100%" x2="70%" y2="0%">
            <stop offset="0%" stopColor={palette.g4[0]} stopOpacity="0.62" />
            <stop offset="60%" stopColor={palette.g4[1]} stopOpacity="0.34" />
            <stop offset="100%" stopColor={palette.g4[2]} stopOpacity="0.0" />
          </linearGradient>

          <linearGradient id={g3} x1="5%" y1="100%" x2="65%" y2="20%">
            <stop offset="0%" stopColor={palette.g3[0]} stopOpacity="0.72" />
            <stop offset="55%" stopColor={palette.g3[1]} stopOpacity="0.48" />
            <stop offset="100%" stopColor={palette.g3[2]} stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id={g2} x1="0%" y1="95%" x2="50%" y2="40%">
            <stop offset="0%" stopColor={palette.g2[0]} stopOpacity="0.82" />
            <stop offset="50%" stopColor={palette.g2[1]} stopOpacity="0.56" />
            <stop offset="100%" stopColor={palette.g2[2]} stopOpacity="0.16" />
          </linearGradient>

          <linearGradient id={g1} x1="0%" y1="90%" x2="40%" y2="60%">
            <stop offset="0%" stopColor={palette.g1[0]} stopOpacity="0.88" />
            <stop offset="100%" stopColor={palette.g1[1]} stopOpacity="0.46" />
          </linearGradient>
        </defs>

        {/* Outermost soft sweep (Layer 4) */}
        <path
          d="M0 0 
             C60 65, 150 170, 240 190 
             C330 210, 420 190, 500 270 
             C530 300, 545 325, 550 340 
             L0 340 Z"
          fill={`url(#${g4})`}
        />

        {/* Middle wave ribbon (Layer 3) */}
        <path
          d="M0 90 
             C60 140, 140 230, 220 250 
             C295 270, 370 250, 430 310 
             C450 325, 465 335, 470 340 
             L0 340 Z"
          fill={`url(#${g3})`}
        />

        {/* Deeper crest (Layer 2) */}
        <path
          d="M0 180 
             C55 220, 120 285, 180 300 
             C240 315, 295 305, 345 340 
             L0 340 Z"
          fill={`url(#${g2})`}
        />

        {/* Deepest corner wave accent (Layer 1) */}
        <path
          d="M0 270 
             C50 300, 95 330, 150 340 
             L0 340 Z"
          fill={`url(#${g1})`}
        />
      </svg>
    </div>
  );
}

interface AppWaveBackgroundProps {
  hideMobileTopWave?: boolean;
  theme?: "emerald" | "violet" | "amber" | "maroon" | "obsidian";
}

/**
 * Organic Wave Ambient Background
 * Pure code vector implementation replicating the soft flowing mint/sage, lavender/violet, or warm orange/amber wave aesthetic.
 * Fixed in the background, hardware-accelerated, zero network weight, perfectly crisp on all viewports.
 */
function AppWaveBackgroundComponent({
  hideMobileTopWave = false,
  theme = "emerald",
}: AppWaveBackgroundProps) {
  const isViolet = theme === "violet";
  const isAmber = theme === "amber";
  const isMaroon = theme === "maroon";
  const isObsidian = theme === "obsidian";
  const prefix = isViolet
    ? "global-violet"
    : isAmber
    ? "global-amber"
    : isMaroon
    ? "global-maroon"
    : isObsidian
    ? "global-obsidian"
    : "global";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "fixed inset-0 pointer-events-none z-0 overflow-hidden select-none",
        isViolet
          ? "bg-[#F3EFFC]"
          : isAmber
          ? "bg-[#FFFCF5]"
          : isMaroon
          ? "bg-[#FDF6F7]"
          : isObsidian
          ? "bg-[#FDFBF7]"
          : "bg-[#EDF8F2]"
      )}
    >
      {/* Ambient Radial Soft Glow in Center */}
      <div
        className={cn(
          "absolute inset-0 opacity-85",
          isViolet
            ? "bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FAF8FF_0%,#F3EFFC_100%)]"
            : isAmber
            ? "bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FFFFFF_0%,#FFFCF5_100%)]"
            : isMaroon
            ? "bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FFFBFB_0%,#FDF6F7_100%)]"
            : isObsidian
            ? "bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FFFFFF_0%,#FDFBF7_100%)]"
            : "bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#F6FCF9_0%,#EDF8F2_100%)]"
        )}
      />

      {/* TOP-RIGHT FLOWING WAVES */}
      <TopRightFlowingWaves
        theme={theme}
        gradientPrefix={prefix}
        className={hideMobileTopWave ? "hidden lg:block" : undefined}
      />

      {/* BOTTOM-LEFT FLOWING WAVES */}
      <BottomLeftFlowingWaves
        theme={theme}
        gradientPrefix={prefix}
      />
    </div>
  );
}

export const AppWaveBackground = memo(AppWaveBackgroundComponent);
