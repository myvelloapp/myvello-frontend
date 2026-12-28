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
  sweepPath: string;
  rightArcPath: string;
  cometLen: number;
  ringCometLen: number;
  strokeWidth: number;
}

// Individually least-squares fitted paths for each edited 1452x1083 WebP hero banner
const SHARED_VIEWBOX = "0 0 1452 1083";

const VARIANT_CONFIGS: Record<HeroCometVariant, VariantConfig> = {
  // EMI Management — Exact sampled bright neon green
  emi: {
    viewBox: SHARED_VIEWBOX,
    spotCx: 736,
    spotCy: 18,
    spotRx: 360,
    spotRy: 180,
    spotCenter: "#D1FDD9",
    spotMid: "#00DB5D",
    tailColor: "#02BA50",
    midColor: "#00DB5D",
    headColor: "#D1FDD9",
    sweepPath: "M 0 555 C 483.7 924.9 967.3 892.7 1451 575",
    rightArcPath: "M 1451 145 C 1134.1 287.3 807.7 484.4 675 809",
    ringPath:
      "M 0 856 C 478.8 789.4 971.1 790.4 1450 856 Q 1580 876 1451 896 C 972.2 965.7 480.4 964.2 1 901 Q -130 879 0 856 Z",
    cometLen: 270,
    ringCometLen: 315,
    strokeWidth: 16,
  },
  // Subscriptions — Electric Violet / Lilac
  subscription: {
    viewBox: SHARED_VIEWBOX,
    spotCx: 728,
    spotCy: 18,
    spotRx: 360,
    spotRy: 180,
    spotCenter: "#F5F3FF",
    spotMid: "#A78BFA",
    tailColor: "#7C3AED",
    midColor: "#C4B5FD",
    headColor: "#FAF5FF",
    sweepPath: "M 0 558 C 483.7 903.1 967.3 898.4 1451 575",
    rightArcPath: "M 1451 151 C 1145.6 293.7 796.1 474.3 663 805",
    ringPath:
      "M 0 850 C 479.5 784.5 969.9 790.2 1450 848 Q 1580 871 1451 893 C 971.5 959 480.8 962.3 1 897 Q -130 874 0 850 Z",
    cometLen: 265,
    ringCometLen: 310,
    strokeWidth: 14,
  },
  // Garage Management — Metallic Crimson / Rose
  garage: {
    viewBox: SHARED_VIEWBOX,
    spotCx: 716,
    spotCy: 18,
    spotRx: 360,
    spotRy: 180,
    spotCenter: "#FFF1F2",
    spotMid: "#FB7185",
    tailColor: "#E11D48",
    midColor: "#FDA4AF",
    headColor: "#FFF5F5",
    sweepPath: "M 0 557 C 483.7 912.9 967.3 898 1451 572",
    rightArcPath: "M 1451 149 C 1132 287.2 810.7 483.1 665 805",
    ringPath:
      "M 0 852 C 479.3 785.2 970.4 788.4 1450 851 Q 1580 877 1451 903 C 970.5 959.7 481.6 961.4 1 906 Q -130 879 0 852 Z",
    cometLen: 265,
    ringCometLen: 310,
    strokeWidth: 14,
  },
  // Documents Vault — Molten Amber / Warm Orange
  document: {
    viewBox: SHARED_VIEWBOX,
    spotCx: 724,
    spotCy: 18,
    spotRx: 360,
    spotRy: 180,
    spotCenter: "#FFF7ED",
    spotMid: "#FB923C",
    tailColor: "#EA580C",
    midColor: "#FDBA74",
    headColor: "#FFFBF5",
    sweepPath: "M 0 562 C 483.7 912.3 967.3 901.6 1451 574",
    rightArcPath: "M 1451 154 C 1144.3 286.4 791.4 477.1 660 807",
    ringPath:
      "M 0 851 C 479.9 790 970.4 789.3 1450 853 Q 1580 873 1451 892 C 972.2 963.9 480.8 959.9 1 899 Q -130 875 0 851 Z",
    cometLen: 265,
    ringCometLen: 310,
    strokeWidth: 14,
  },
};

/**
 * Shared silky-smooth metallic comet light pass overlay for module hero banners.
 * Uses unique per-instance SVG IDs (useId) so mobile & desktop instances never collide,
 * and cubic-Bezier perspective paths matched directly to the 1452x1083 hero artwork.
 */
export function HeroAmbientCometOverlay({ variant }: { variant: HeroCometVariant }) {
  const cfg = VARIANT_CONFIGS[variant];
  const uid = useId().replace(/:/g, "");
  const idSpot = `heroSpot-${variant}-${uid}`;
  const idComet = `heroComet-${variant}-${uid}`;
  const idGlow = `heroGlow-${variant}-${uid}`;
  const idSweep = `heroSweep-${variant}-${uid}`;
  const idRightArc = `heroRArc-${variant}-${uid}`;
  const idRing = `heroRing-${variant}-${uid}`;
  const idMaskSweep = `heroMaskSweep-${variant}-${uid}`;
  const idMaskRight = `heroMaskR-${variant}-${uid}`;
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
          <feGaussianBlur stdDeviation={variant === "emi" ? "6.8" : "5.2"} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <path id={idSweep} d={cfg.sweepPath} />
        <path id={idRightArc} d={cfg.rightArcPath} />
        <path id={idRing} d={cfg.ringPath} />

        <mask id={idMaskSweep}>
          <use
            href={`#${idSweep}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={cfg.strokeWidth}
            strokeLinecap="round"
          />
        </mask>
        <mask id={idMaskRight}>
          <use
            href={`#${idRightArc}`}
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

      {/* Pure round Left -> Right sweeping comet (zero flat center line) */}
      <g mask={`url(#${idMaskSweep})`} filter={`url(#${idGlow})`}>
        <g>
          <rect
            x={-cfg.cometLen}
            y={-halfH}
            width={cfg.cometLen + 22}
            height={fullH}
            rx={rx}
            fill={`url(#${idComet})`}
          />
          <ellipse cx="4" cy="0" rx="13" ry="4.5" fill={cfg.headColor} opacity="0.96" />
          <animateMotion
            dur="6.2s"
            repeatCount="indefinite"
            rotate="auto"
            calcMode="spline"
            keyTimes="0;1"
            keySplines="0.32 0.02 0.45 0.98"
          >
            <mpath href={`#${idSweep}`} />
          </animateMotion>
          <animate
            attributeName="opacity"
            values="0;1;0.95;0.38;0.95;1;0"
            keyTimes="0;0.08;0.34;0.5;0.66;0.92;1"
            dur="6.2s"
            repeatCount="indefinite"
          />
        </g>
      </g>

      {/* Tall upper-right sweeping arc comet (restored) */}
      <g mask={`url(#${idMaskRight})`} filter={`url(#${idGlow})`}>
        <g opacity="0">
          <rect
            x={-cfg.cometLen}
            y={-halfH}
            width={cfg.cometLen + 22}
            height={fullH}
            rx={rx}
            fill={`url(#${idComet})`}
          />
          <ellipse cx="4" cy="0" rx="13" ry="4.5" fill={cfg.headColor} opacity="0.95" />
          <animateMotion
            dur="5.6s"
            begin="1.4s"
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
            keyTimes="0;0.1;0.84;1"
            dur="5.6s"
            begin="1.4s"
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
