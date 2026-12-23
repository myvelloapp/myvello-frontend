"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface EmailSuccessOverlayProps {
  /** Optional display email (e.g. "user@gmail.com") */
  email?: string | null;
  /** True when shown right after email registration OTP verification */
  isNewUser?: boolean;
  /** Called once the celebration animation finishes */
  onComplete: () => void;
  /** Duration in milliseconds before navigating to dashboard */
  durationMs?: number;
}

const CONFETTI_DOTS = [
  { x: "-76px", y: "-64px", size: 8, delay: "0.28s", color: "rgba(255,255,255,0.95)" },
  { x: "78px", y: "-60px", size: 7, delay: "0.32s", color: "#FDE68A" },
  { x: "-92px", y: "10px", size: 6, delay: "0.35s", color: "#FBBF24" },
  { x: "94px", y: "16px", size: 8, delay: "0.30s", color: "rgba(255,255,255,0.88)" },
  { x: "-52px", y: "-92px", size: 5, delay: "0.38s", color: "#FEF3C7" },
  { x: "54px", y: "-88px", size: 6, delay: "0.34s", color: "rgba(255,255,255,0.82)" },
  { x: "-68px", y: "68px", size: 7, delay: "0.36s", color: "#FDE68A" },
  { x: "70px", y: "64px", size: 6, delay: "0.31s", color: "#FBBF24" },
];

export function EmailSuccessOverlay({
  email,
  isNewUser = false,
  onComplete,
  durationMs = 2400,
}: EmailSuccessOverlayProps) {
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
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-white select-none overflow-hidden email-success-bg"
      role="status"
      aria-live="polite"
      aria-label="Email authentication successful"
    >
      <style>{`
        .email-success-bg {
          background-color: #B45309;
          animation: emOverlayFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes emOverlayFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes emRingExpand {
          0% {
            transform: scale(0.65);
            opacity: 0.72;
          }
          100% {
            transform: scale(2.25);
            opacity: 0;
          }
        }
        @keyframes emCirclePop {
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
        @keyframes emCheckDraw {
          0% {
            stroke-dashoffset: 64;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        @keyframes emDotBurst {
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
        @keyframes emSlideUp {
          0% {
            opacity: 0;
            transform: translateY(16px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes emProgressFill {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>

      {/* Animated Checkmark Centerpiece (Solid MyVello Amber Gold #B45309) */}
      <div className="relative flex items-center justify-center w-32 h-32 mb-7">
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/60"
          style={{ animation: "emRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.18s infinite" }}
        />
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/40"
          style={{ animation: "emRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.65s infinite" }}
        />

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
                animation: `emDotBurst 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${dot.delay} forwards`,
                opacity: 0,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Pop-in White Circle + Drawn Amber Check + Crisp Mail Corner Badge */}
        <div
          className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-[0_18px_50px_-10px_rgba(0,0,0,0.28)]"
          style={{ animation: "emCirclePop 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both" }}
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
              stroke="#B45309"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 64,
                strokeDashoffset: 64,
                animation: "emCheckDraw 0.48s cubic-bezier(0.65, 0, 0.35, 1) 0.34s forwards",
              }}
            />
          </svg>

          {/* Crisp Mail Corner Badge */}
          <div
            className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-md"
            style={{ animation: "emCirclePop 0.4s cubic-bezier(0.22, 1, 0.36, 1) 0.52s both" }}
          >
            <div className="w-7 h-7 rounded-full bg-[#B45309] flex items-center justify-center">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Text Content */}
      <div
        className="flex flex-col items-center text-center max-w-sm space-y-2.5"
        style={{ animation: "emSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.42s both" }}
      >
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
          {isNewUser ? "Welcome to MyVello!" : "Signed in Successfully!"}
        </h2>

        <p className="text-sm text-white/90 font-medium leading-relaxed">
          {isNewUser
            ? "Your email address is verified and your account is ready."
            : "Your email sign-in has been verified."}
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
        style={{ animation: "emSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both" }}
      >
        <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
          <div
            className="h-full w-full bg-white rounded-full origin-left"
            style={{
              animation: `emProgressFill ${durationMs}ms linear forwards`,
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
