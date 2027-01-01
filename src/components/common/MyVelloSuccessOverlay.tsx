"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export type MyVelloSuccessTheme = "emerald" | "teal" | "maroon" | "amber" | "violet";

interface ThemeTokens {
  bg: string;
  check: string;
  glow: string;
  shadow: string;
  sparks: [string, string, string];
}

const THEMES: Record<MyVelloSuccessTheme, ThemeTokens> = {
  emerald: {
    bg: "radial-gradient(circle at 50% 48%, #16A34A 0%, #059669 48%, #023E20 100%)",
    check: "#059669",
    glow: "rgba(110, 231, 183, 0.28)",
    shadow: "0 8px 18px -2px rgba(2, 54, 27, 0.36)",
    sparks: ["#FDE68A", "#FFFFFF", "#BBF7D0"],
  },
  teal: {
    bg: "radial-gradient(circle at 50% 48%, #0D9488 0%, #0F766E 48%, #042F2E 100%)",
    check: "#0F766E",
    glow: "rgba(94, 234, 212, 0.28)",
    shadow: "0 8px 18px -2px rgba(4, 47, 46, 0.38)",
    sparks: ["#FDE68A", "#FFFFFF", "#99F6E4"],
  },
  maroon: {
    bg: "radial-gradient(circle at 50% 48%, #BE123C 0%, #881337 48%, #4A0D1D 100%)",
    check: "#881337",
    glow: "rgba(253, 164, 175, 0.28)",
    shadow: "0 8px 18px -2px rgba(74, 13, 29, 0.36)",
    sparks: ["#FDE68A", "#FFFFFF", "#FECDD3"],
  },
  amber: {
    bg: "radial-gradient(circle at 50% 48%, #EA580C 0%, #C2410C 48%, #451A03 100%)",
    check: "#C2410C",
    glow: "rgba(253, 186, 116, 0.28)",
    shadow: "0 8px 18px -2px rgba(69, 26, 3, 0.36)",
    sparks: ["#FEF08A", "#FFFFFF", "#FED7AA"],
  },
  violet: {
    bg: "radial-gradient(circle at 50% 48%, #8B5CF6 0%, #6D28D9 48%, #2E1065 100%)",
    check: "#6D28D9",
    glow: "rgba(196, 181, 253, 0.28)",
    shadow: "0 8px 18px -2px rgba(46, 16, 101, 0.36)",
    sparks: ["#FDE68A", "#FFFFFF", "#DDD6FE"],
  },
};

const SPARK_PARTICLES = Array.from({ length: 8 }, (_, i) => ({
  angleDeg: i * 45 - 78,
  isDiamond: i % 2 === 0,
  colorIdx: i % 3,
}));

export interface MyVelloSuccessOverlayProps {
  theme: MyVelloSuccessTheme;
  headline: string;
  subtitle?: string;
  caption?: string;
  tabularHeadline?: boolean;
  onComplete: () => void;
  durationMs?: number;
}

/**
 * Refined, compact, unified full-screen success overlay mirroring Flutter's
 * `MyVelloSuccessOverlay` 1:1 across EMIs, Subscriptions, Garage, and Documents:
 * - Jewel-sized 68×68 orbital halo + 52×52 white check disk (silky spring pop)
 * - 1.7px orbital arc + fluid 3.4px drawn checkmark
 * - Whisper-soft glass ripples + 8 delicate floating micro-sparks
 * - Restrained typography (19px/20.5px headline, 13px subtitle, 11px caption)
 */
export function MyVelloSuccessOverlay({
  theme,
  headline,
  subtitle = "",
  caption = "",
  tabularHeadline = false,
  onComplete,
  durationMs = 1900,
}: MyVelloSuccessOverlayProps) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  const closedRef = useRef(false);

  const triggerComplete = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      triggerComplete();
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [durationMs]);

  if (typeof document === "undefined") {
    return null;
  }

  const tokens = THEMES[theme];
  const cleanSub = subtitle.trim();
  const cleanCap = caption.trim();

  return createPortal(
    <div
      onClick={triggerComplete}
      role="status"
      aria-live="polite"
      aria-label={headline}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-9 text-white select-none overflow-hidden cursor-pointer mv-succ-bg"
      style={{ background: tokens.bg }}
    >
      <style>{`
        .mv-succ-bg {
          animation: mvSuccFade 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes mvSuccFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes mvSuccDiskPop {
          0% { transform: scale(0.35); opacity: 0; }
          64% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes mvSuccOrbitDraw {
          from { stroke-dashoffset: 210; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes mvSuccCheckDraw {
          from { stroke-dashoffset: 38; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes mvSuccRipple1 {
          0% { transform: scale(0.56); opacity: 0.34; }
          100% { transform: scale(1.14); opacity: 0; }
        }
        @keyframes mvSuccRipple2 {
          0% { transform: scale(0.56); opacity: 0.11; }
          100% { transform: scale(1.28); opacity: 0; }
        }
        @keyframes mvSuccSparkDiamond {
          0% { transform: rotate(var(--ang)) translateX(30px) scale(0.4); opacity: 0; }
          26% { opacity: 0.88; }
          100% { transform: rotate(var(--ang)) translateX(52px) scale(0.45); opacity: 0; }
        }
        @keyframes mvSuccSparkDot {
          0% { transform: rotate(var(--ang)) translateX(30px) scale(0.5); opacity: 0; }
          26% { opacity: 0.85; }
          100% { transform: rotate(var(--ang)) translateX(46px) scale(0.45); opacity: 0; }
        }
        @keyframes mvSuccTextRise {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Compact 68×68 Emblem */}
      <div className="relative flex items-center justify-center w-[68px] h-[68px] mb-4">
        {/* Soft ambient halo glow */}
        <span
          className="absolute w-[74px] h-[74px] rounded-full pointer-events-none"
          style={{ boxShadow: `0 0 28px 3px ${tokens.glow}` }}
        />

        {/* Dual whisper-soft glass ripples */}
        <span
          className="absolute w-[102px] h-[102px] rounded-full border-[1.3px] border-white pointer-events-none"
          style={{ animation: "mvSuccRipple1 0.92s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both" }}
        />
        <span
          className="absolute w-[102px] h-[102px] rounded-full bg-white pointer-events-none"
          style={{ animation: "mvSuccRipple2 0.90s cubic-bezier(0.22, 1, 0.36, 1) 0.40s both" }}
        />

        {/* 8 delicate floating micro-sparks */}
        {SPARK_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute pointer-events-none"
            style={
              {
                width: p.isDiamond ? "5px" : "3.4px",
                height: p.isDiamond ? "5px" : "3.4px",
                borderRadius: p.isDiamond ? "1px" : "9999px",
                backgroundColor: tokens.sparks[p.colorIdx],
                "--ang": `${p.angleDeg}deg`,
                animation: `${
                  p.isDiamond ? "mvSuccSparkDiamond" : "mvSuccSparkDot"
                } 0.94s cubic-bezier(0.22, 1, 0.36, 1) 0.30s both`,
                opacity: 0,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Delicate 1.7px orbital halo ring */}
        <svg
          width="68"
          height="68"
          viewBox="0 0 68 68"
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="34"
            cy="34"
            r="33.1"
            fill="none"
            stroke="rgba(255,255,255,0.82)"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeDasharray="210"
            strokeDashoffset="210"
            style={{
              animation: "mvSuccOrbitDraw 0.66s cubic-bezier(0.65, 0, 0.35, 1) 0.08s forwards",
            }}
          />
        </svg>

        {/* Compact 52×52 white check disk */}
        <div
          className="relative w-[52px] h-[52px] rounded-full bg-white flex items-center justify-center"
          style={{
            boxShadow: tokens.shadow,
            animation: "mvSuccDiskPop 0.56s cubic-bezier(0.34, 1.45, 0.64, 1) forwards",
          }}
        >
          <svg
            width="52"
            height="52"
            viewBox="0 0 52 52"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M15.6 26.5 L22.9 33.8 L36.9 19.2"
              stroke={tokens.check}
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="38"
              strokeDashoffset="38"
              style={{
                animation: "mvSuccCheckDraw 0.42s cubic-bezier(0.22, 1, 0.36, 1) 0.32s forwards",
              }}
            />
          </svg>
        </div>
      </div>

      {/* Restrained, crisp typography */}
      <div className="text-center max-w-xs">
        <p
          className={`${
            tabularHeadline ? "text-[20.5px] tabular-nums" : "text-[18.5px]"
          } font-extrabold tracking-[-0.02em] leading-[1.18] text-white`}
          style={{
            animation: "mvSuccTextRise 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.38s both",
          }}
        >
          {headline}
        </p>

        {cleanSub && (
          <p
            className="text-[13px] font-semibold tracking-[-0.01em] leading-[1.25] text-white/90 mt-1 line-clamp-2"
            style={{
              animation: "mvSuccTextRise 0.44s cubic-bezier(0.22, 1, 0.36, 1) 0.48s both",
            }}
          >
            {cleanSub}
          </p>
        )}

        {cleanCap && (
          <p
            className="text-[11px] font-semibold tracking-[0.03em] leading-[1.25] text-white/72 mt-1 tabular-nums truncate"
            style={{
              animation: "mvSuccTextRise 0.42s cubic-bezier(0.22, 1, 0.36, 1) 0.56s both",
            }}
          >
            {cleanCap}
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}
