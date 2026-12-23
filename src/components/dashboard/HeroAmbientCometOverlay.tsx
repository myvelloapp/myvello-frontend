"use client";

import React, { useId } from "react";

export type HeroCometVariant = "emi" | "subscription" | "garage" | "document";

interface VariantConfig {
  viewBox: string;
  spotCx: number;
  spotCy: number;
  spotRx: number;
  spotRy: number;
  spotCenter: string;
  spotMid: string;
  tailColor: string;
  midColor: string;
  headColor: string;
  ringPath: string;
  rightArcPath: string;
  leftArcPath: string;
  cometLen: number;
  ringCometLen: number;
  strokeWidth: number;
}

const VARIANT_CONFIGS: Record<HeroCometVariant, VariantConfig> = {
  // EMI Management — Exact sampled bright neon green from user reference image
  emi: {
    viewBox: "0 0 1200 896",
    spotCx: 600,
    spotCy: 14,
    spotRx: 320,
    spotRy: 165,
    spotCenter: "#D1FDD9",
    spotMid: "#00DB5D",
    tailColor: "#02BA50",
    midColor: "#00DB5D",
    headColor: "#D1FDD9",
    ringPath:
      "M 16 710 C 125 752 340 775 600 775 C 860 775 1075 752 1184 710 C 1075 668 860 652 600 652 C 340 652 125 668 16 710 Z",
    rightArcPath: "M 1200 125 C 1055 186 900 278 680 438",
    leftArcPath: "M 0 455 C 102 528 240 594 490 640",
    cometLen: 265,
    ringCometLen: 300,
    strokeWidth: 16,
  },
  // Subscriptions — Electric Violet / Lilac
  subscription: {
    viewBox: "0 0 1452 1083",
    spotCx: 726,
    spotCy: 18,
    spotRx: 360,
    spotRy: 180,
    spotCenter: "#F5F3FF",
    spotMid: "#A78BFA",
    tailColor: "#7C3AED",
    midColor: "#C4B5FD",
    headColor: "#FAF5FF",
    ringPath:
      "M 12 850 C 160 898 410 921 726 921 C 1042 921 1292 898 1440 850 C 1292 798 1042 780 726 780 C 410 780 160 798 12 850 Z",
    rightArcPath: "M 1452 150 C 1275 224 1085 332 820 526",
    leftArcPath: "M 0 546 C 120 638 280 718 590 772",
    cometLen: 265,
    ringCometLen: 310,
    strokeWidth: 14,
  },
  // Garage Management — Metallic Crimson / Rose
  garage: {
    viewBox: "0 0 1200 896",
    spotCx: 600,
    spotCy: 14,
    spotRx: 300,
    spotRy: 150,
    spotCenter: "#FFF1F2",
    spotMid: "#FB7185",
    tailColor: "#E11D48",
    midColor: "#FDA4AF",
    headColor: "#FFF5F5",
    ringPath:
      "M 16 710 C 125 752 340 775 600 775 C 860 775 1075 752 1184 710 C 1075 668 860 652 600 652 C 340 652 125 668 16 710 Z",
    rightArcPath: "M 1200 125 C 1055 186 900 278 680 438",
    leftArcPath: "M 0 455 C 102 528 240 594 490 640",
    cometLen: 220,
    ringCometLen: 255,
    strokeWidth: 12,
  },
  // Documents Vault — Molten Amber / Warm Orange
  document: {
    viewBox: "0 0 1024 763",
    spotCx: 512,
    spotCy: 12,
    spotRx: 260,
    spotRy: 130,
    spotCenter: "#FFF7ED",
    spotMid: "#FB923C",
    tailColor: "#EA580C",
    midColor: "#FDBA74",
    headColor: "#FFFBF5",
    ringPath:
      "M 10 600 C 110 640 290 657 512 657 C 734 657 914 638 1014 598 C 914 562 734 554 512 554 C 290 554 110 566 10 600 Z",
    rightArcPath: "M 1024 106 C 900 158 765 234 580 370",
    leftArcPath: "M 0 385 C 86 450 202 508 420 546",
    cometLen: 185,
    ringCometLen: 215,
    strokeWidth: 10.5,
  },
};

/**
 * Shared silky-smooth metallic comet light pass overlay for module hero banners.
 * Uses unique per-instance SVG IDs (useId) so mobile & desktop instances never collide,
 * and cubic-Bezier perspective ring paths matched directly to each hero image.
 */
export function HeroAmbientCometOverlay({ variant }: { variant: HeroCometVariant }) {
  const cfg = VARIANT_CONFIGS[variant];
  const uid = useId().replace(/:/g, "");
  const idSpot = `heroSpot-${variant}-${uid}`;
  const idComet = `heroComet-${variant}-${uid}`;
  const idGlow = `heroGlow-${variant}-${uid}`;
  const idRightArc = `heroRArc-${variant}-${uid}`;
  const idLeftArc = `heroLArc-${variant}-${uid}`;
  const idRing = `heroRing-${variant}-${uid}`;
  const idMaskRight = `heroMaskR-${variant}-${uid}`;
  const idMaskLeft = `heroMaskL-${variant}-${uid}`;
  const idMaskRing = `heroMaskRing-${variant}-${uid}`;

  const halfH = Math.round(cfg.strokeWidth * 0.65);
  const fullH = halfH * 2;
  const rx = halfH;

  return (
    <svg
      viewBox={cfg.viewBox}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="hero-live-comet-layer absolute inset-0 w-full h-full pointer-events-none select-none mix-blend-screen"
    >
      <defs>
        <radialGradient id={idSpot} cx="50%" cy="0%" r="46%">
          <stop offset="0%" stopColor={cfg.spotCenter} stopOpacity="0.88" />
          <stop offset="38%" stopColor={cfg.spotMid} stopOpacity="0.38" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* Smooth asymmetric comet gradient: faded tail -> blazing metallic head */}
        <linearGradient id={idComet} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cfg.tailColor} stopOpacity="0" />
          <stop offset="32%" stopColor={cfg.tailColor} stopOpacity={variant === "emi" ? "0.48" : "0.32"} />
          <stop offset="68%" stopColor={cfg.midColor} stopOpacity={variant === "emi" ? "0.95" : "0.84"} />
          <stop offset="90%" stopColor={cfg.headColor} stopOpacity="1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <filter id={idGlow} x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation={variant === "emi" ? "6.8" : "4.8"} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <path id={idRightArc} d={cfg.rightArcPath} />
        <path id={idLeftArc} d={cfg.leftArcPath} />
        <path id={idRing} d={cfg.ringPath} />

        <mask id={idMaskRight}>
          <use
            href={`#${idRightArc}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={cfg.strokeWidth}
            strokeLinecap="round"
          />
        </mask>
        <mask id={idMaskLeft}>
          <use
            href={`#${idLeftArc}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={cfg.strokeWidth}
            strokeLinecap="round"
          />
        </mask>
        <mask id={idMaskRing}>
          <use
            href={`#${idRing}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={cfg.strokeWidth}
            strokeLinecap="round"
          />
        </mask>
      </defs>

      {/* Top breathing spotlight */}
      <ellipse
        cx={cfg.spotCx}
        cy={cfg.spotCy}
        rx={cfg.spotRx}
        ry={cfg.spotRy}
        fill={`url(#${idSpot})`}
        style={{
          transformOrigin: `${cfg.spotCx}px ${cfg.spotCy}px`,
          animation: "hero-spotlight-breathe 6.8s ease-in-out infinite",
        }}
      />

      {/* Right sweeping arc comet */}
      <g mask={`url(#${idMaskRight})`} filter={`url(#${idGlow})`}>
        <g>
          <rect
            x={-cfg.cometLen}
            y={-halfH}
            width={cfg.cometLen + 22}
            height={fullH}
            rx={rx}
            fill={`url(#${idComet})`}
          />
          <ellipse cx="4" cy="0" rx="12" ry="4.5" fill={cfg.headColor} opacity="0.95" />
          <animateMotion
            dur="5.8s"
            repeatCount="indefinite"
            rotate="auto"
            calcMode="spline"
            keyTimes="0;1"
            keySplines="0.32 0.02 0.45 0.98"
          >
            <mpath href={`#${idRightArc}`} />
          </animateMotion>
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            keyTimes="0;0.1;0.82;1"
            dur="5.8s"
            repeatCount="indefinite"
          />
        </g>
      </g>

      {/* Left sweeping arc comet (staggered) */}
      <g mask={`url(#${idMaskLeft})`} filter={`url(#${idGlow})`}>
        <g opacity="0">
          <rect
            x={-cfg.cometLen}
            y={-halfH}
            width={cfg.cometLen + 22}
            height={fullH}
            rx={rx}
            fill={`url(#${idComet})`}
          />
          <ellipse cx="4" cy="0" rx="12" ry="4.5" fill={cfg.headColor} opacity="0.95" />
          <animateMotion
            dur="6.8s"
            begin="1.8s"
            repeatCount="indefinite"
            rotate="auto"
            calcMode="spline"
            keyTimes="0;1"
            keySplines="0.32 0.02 0.45 0.98"
          >
            <mpath href={`#${idLeftArc}`} />
          </animateMotion>
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            keyTimes="0;0.12;0.8;1"
            dur="6.8s"
            begin="1.8s"
            repeatCount="indefinite"
          />
        </g>
      </g>

      {/* Bottom perspective stage ring continuous clockwise comet */}
      <g mask={`url(#${idMaskRing})`} filter={`url(#${idGlow})`}>
        <g>
          <rect
            x={-cfg.ringCometLen}
            y={-halfH}
            width={cfg.ringCometLen + 26}
            height={fullH}
            rx={rx}
            fill={`url(#${idComet})`}
          />
          <ellipse cx="5" cy="0" rx="14" ry="5" fill={cfg.headColor} opacity="0.98" />
          <animateMotion dur="6.5s" repeatCount="indefinite" rotate="auto">
            <mpath href={`#${idRing}`} />
          </animateMotion>
        </g>
      </g>
    </svg>
  );
}
