"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface WhatsAppSuccessOverlayProps {
  /** Display phone number (e.g. "+91 9876543210") */
  phone?: string | null;
  /** True when a brand-new account was created via WhatsApp */
  isNewUser?: boolean;
  /** Called once the celebration animation finishes */
  onComplete: () => void;
  /** Duration in milliseconds before navigating to dashboard */
  durationMs?: number;
}

const CONFETTI_DOTS = [
  { x: "-76px", y: "-64px", size: 8, delay: "0.28s", color: "rgba(255,255,255,0.9)" },
  { x: "78px", y: "-60px", size: 7, delay: "0.32s", color: "rgba(253,224,71,0.95)" },
  { x: "-92px", y: "10px", size: 6, delay: "0.35s", color: "rgba(187,247,208,0.95)" },
  { x: "94px", y: "16px", size: 8, delay: "0.30s", color: "rgba(255,255,255,0.85)" },
  { x: "-52px", y: "-92px", size: 5, delay: "0.38s", color: "rgba(254,240,138,0.9)" },
  { x: "54px", y: "-88px", size: 6, delay: "0.34s", color: "rgba(255,255,255,0.8)" },
  { x: "-68px", y: "68px", size: 7, delay: "0.36s", color: "rgba(253,224,71,0.85)" },
  { x: "70px", y: "64px", size: 6, delay: "0.31s", color: "rgba(187,247,208,0.95)" },
];

export function WhatsAppSuccessOverlay({
  phone,
  isNewUser = false,
  onComplete,
  durationMs = 2400,
}: WhatsAppSuccessOverlayProps) {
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
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-white select-none overflow-hidden wa-success-bg"
      role="status"
      aria-live="polite"
      aria-label="WhatsApp verification successful"
    >
      <style>{`
        .wa-success-bg {
          background: radial-gradient(circle at 50% 40%, #25D366 0%, #128C7E 60%, #075E54 100%);
          animation: waOverlayFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes waOverlayFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes waRingExpand {
          0% {
            transform: scale(0.65);
            opacity: 0.72;
          }
          100% {
            transform: scale(2.25);
            opacity: 0;
          }
        }
        @keyframes waCirclePop {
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
        @keyframes waCheckDraw {
          0% {
            stroke-dashoffset: 64;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        @keyframes waDotBurst {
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
        @keyframes waSlideUp {
          0% {
            opacity: 0;
            transform: translateY(16px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes waProgressFill {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>

      {/* Subtle ambient light blobs */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20"
        style={{ background: "radial-gradient(circle, #ffffff 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-28 w-80 h-80 rounded-full opacity-15"
        style={{ background: "radial-gradient(circle, #bbf7d0 0%, transparent 70%)" }}
      />

      {/* Animated Checkmark Centerpiece (PhonePe-style) */}
      <div className="relative flex items-center justify-center w-32 h-32 mb-7">
        {/* Expanding Ripple Rings */}
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/60"
          style={{ animation: "waRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.18s infinite" }}
        />
        <span
          className="absolute w-28 h-28 rounded-full border-2 border-white/40"
          style={{ animation: "waRingExpand 1.45s cubic-bezier(0.16, 1, 0.3, 1) 0.65s infinite" }}
        />

        {/* Burst particles */}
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
                animation: `waDotBurst 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${dot.delay} forwards`,
                opacity: 0,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Pop-in White Circle + Drawn Official WhatsApp Green Check + Corner WhatsApp Badge */}
        <div
          className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-[0_18px_50px_-10px_rgba(0,0,0,0.3)]"
          style={{ animation: "waCirclePop 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both" }}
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
              stroke="#128C7E"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 64,
                strokeDashoffset: 64,
                animation: "waCheckDraw 0.48s cubic-bezier(0.65, 0, 0.35, 1) 0.34s forwards",
              }}
            />
          </svg>

          {/* Crisp Official WhatsApp Corner Badge */}
          <div
            className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-md"
            style={{ animation: "waCirclePop 0.4s cubic-bezier(0.22, 1, 0.36, 1) 0.52s both" }}
          >
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <path
                fill="#25D366"
                d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
              />
              <path
                fill="#FFFFFF"
                d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Text Content */}
      <div
        className="flex flex-col items-center text-center max-w-sm space-y-2.5"
        style={{ animation: "waSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.42s both" }}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/30 backdrop-blur-xs text-xs font-bold tracking-wide">
          <svg width="15" height="15" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
            <path
              fill="#FFFFFF"
              d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
            />
            <path
              fill="#128C7E"
              d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"
            />
          </svg>
          <span>Verified via WhatsApp</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight pt-1">
          {isNewUser ? "Welcome to MyVello!" : "Signed in Successfully!"}
        </h2>

        <p className="text-sm text-white/90 font-medium leading-relaxed">
          {isNewUser
            ? "Your WhatsApp account is verified and ready."
            : "Your WhatsApp login has been verified."}
        </p>

        {phone && (
          <div className="mt-1 px-3.5 py-1 rounded-full bg-black/15 border border-white/15 font-mono text-xs font-bold tracking-wide text-white/95">
            {phone}
          </div>
        )}
      </div>

      {/* Bottom smooth redirect progress bar */}
      <div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 w-48 space-y-2 text-center"
        style={{ animation: "waSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both" }}
      >
        <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
          <div
            className="h-full w-full bg-white rounded-full origin-left"
            style={{
              animation: `waProgressFill ${durationMs}ms linear forwards`,
            }}
          />
        </div>
        <p className="text-[11px] font-semibold text-white/80 tracking-wide">
          Taking you to your dashboard…
        </p>
      </div>
    </div>,
    document.body
  );
}
