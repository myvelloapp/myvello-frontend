"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface GoogleSuccessOverlayProps {
  /** Optional display email (e.g. "user@gmail.com") */
  email?: string | null;
  /** Called once the celebration animation finishes */
  onComplete: () => void;
  /** Duration in milliseconds before navigating to dashboard */
  durationMs?: number;
}

const CONFETTI_DOTS = [
  { x: "-76px", y: "-64px", size: 8, delay: "0.28s", color: "rgba(255,255,255,0.95)" },
  { x: "78px", y: "-60px", size: 7, delay: "0.32s", color: "#FBBC05" },
  { x: "-92px", y: "10px", size: 6, delay: "0.35s", color: "#34A853" },
  { x: "94px", y: "16px", size: 8, delay: "0.30s", color: "rgba(255,255,255,0.88)" },
  { x: "-52px", y: "-92px", size: 5, delay: "0.38s", color: "#EA4335" },
  { x: "54px", y: "-88px", size: 6, delay: "0.34s", color: "rgba(255,255,255,0.82)" },
  { x: "-68px", y: "68px", size: 7, delay: "0.36s", color: "#FBBC05" },
  { x: "70px", y: "64px", size: 6, delay: "0.31s", color: "#34A853" },
];

export function GoogleSuccessOverlay({
  email,
  onComplete,
  durationMs = 2400,
}: GoogleSuccessOverlayProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [durationMs]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-white select-none overflow-hidden google-success-bg"
      role="status"
      aria-live="polite"
      aria-label="Google sign-in successful"
    >
      <style>{`
        .google-success-bg {
          background-color: #4285F4;
          animation: gOverlayFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes gOverlayFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes gRingExpand {
          0% {
            transform: scale(0.65);
            opacity: 0.72;
          }
          100% {
            transform: scale(2.25);
            opacity: 0;
          }
        }
        @keyframes gCirclePop {
          0% {
            transform: scale(0.2);
            opacity: 0;
          }
          60% {
            transform: scale(1.1);
            opacity: 1;
          }
          82% {
            transform: scale(0.96);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes gCheckDraw {
          0% {
            stroke-dashoffset: 64;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        @keyframes gDotBurst {
          0% {
            transform: translate(0, 0) scale(0);
            opacity: 0;
          }
          35% {
            opacity: 1;
          }
          100% {
            transform: translate(var(--tx), var(--ty)) scale(1);
            opacity: 0;
          }
        }
        @keyframes gSlideUp {
          0% {
            opacity: 0;
            transform: translateY(16px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes gProgressFill {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>

      {/* Animated Checkmark Centerpiece (PhonePe-style on pure Google Blue #4285F4) */}
      <div className="relative flex items-center justify-center w-32 h-32 mb-7">
        {/* Expanding Ripple Rings */}
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/60"
          style={{ animation: "gRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.18s infinite" }}
        />
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/40"
          style={{ animation: "gRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.65s infinite" }}
        />

        {/* Subtle Google-colored Burst Particles */}
        {CONFETTI_DOTS.map((dot, idx) => (
          <span
            key={idx}
            className="absolute rounded-full pointer-events-none"
            style={
              {
                width: `${dot.size}px`,
                height: `${dot.size}px`,
                backgroundColor: dot.color,
                "--tx": dot.x,
                "--ty": dot.y,
                animation: `gDotBurst 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${dot.delay} forwards`,
                opacity: 0,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Pop-in White Circle + Drawn Google Blue Check + Official Google G Badge */}
        <div
          className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-[0_18px_50px_-10px_rgba(0,0,0,0.28)]"
          style={{ animation: "gCirclePop 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both" }}
        >
          <svg
            width="48"
            height="48"
            viewBox="0 0 52 52"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 27.5L22.5 36L38.5 18"
              stroke="#4285F4"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 64,
                strokeDashoffset: 64,
                animation: "gCheckDraw 0.48s cubic-bezier(0.65, 0, 0.35, 1) 0.34s forwards",
              }}
            />
          </svg>

          {/* Official 4-color Google "G" Corner Badge */}
          <div
            className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-md"
            style={{ animation: "gCirclePop 0.4s cubic-bezier(0.22, 1, 0.36, 1) 0.52s both" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Text Content */}
      <div
        className="flex flex-col items-center text-center max-w-sm space-y-2.5"
        style={{ animation: "gSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.42s both" }}
      >
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
          Signed in Successfully!
        </h2>

        <p className="text-sm text-white/90 font-medium leading-relaxed">
          Your Google account has been verified.
        </p>

        {email && (
          <div className="mt-1 px-3.5 py-1 rounded-full bg-black/15 border border-white/20 text-xs font-bold tracking-wide text-white/95 max-w-[260px] truncate">
            {email}
          </div>
        )}
      </div>

      {/* Bottom smooth redirect progress bar */}
      <div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 w-48 space-y-2 text-center"
        style={{ animation: "gSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both" }}
      >
        <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
          <div
            className="h-full w-full bg-white rounded-full origin-left"
            style={{
              animation: `gProgressFill ${durationMs}ms linear forwards`,
            }}
          />
        </div>
        <p className="text-[11px] font-semibold text-white/85 tracking-wide">
          Taking you to your dashboard…
        </p>
      </div>
    </div>,
    document.body
  );
}
