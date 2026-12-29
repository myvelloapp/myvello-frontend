"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface VehicleSuccessOverlayProps {
  /** Vehicle display title (e.g. "Bajaj Pulsar NS200") */
  vehicleName: string;
  /** Optional formatted plate number (e.g. "KL 10 AB 1234") */
  plateNumber?: string;
  /** True when updating an existing vehicle instead of adding a new one */
  isEdit?: boolean;
  /** Called once the celebration animation finishes (or user taps to continue) */
  onComplete: () => void;
  /** Auto-redirect delay in milliseconds (matches Mobile PaymentSuccessOverlay) */
  durationMs?: number;
}

const BURST_RAYS = Array.from({ length: 12 }, (_, i) => {
  const angleDeg = i * 30 - 90;
  const isMajor = i % 2 === 0;
  const colors = ["#FDE68A", "#FFFFFF", "#FECDD3"];
  return {
    angleDeg,
    isMajor,
    color: colors[i % colors.length],
  };
});

/**
 * Full-screen maroon celebratory overlay shown after saving/updating a vehicle.
 * Mirrors Mobile's green PaymentSuccessOverlay layout, radial gradient depth,
 * expanding ripple rings, 12-ray sparkle burst, and elastic drawn checkmark.
 */
export function VehicleSuccessOverlay({
  vehicleName,
  plateNumber = "",
  isEdit = false,
  onComplete,
  durationMs = 2050,
}: VehicleSuccessOverlayProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      onClick={triggerComplete}
      role="status"
      aria-live="polite"
      aria-label={isEdit ? "Vehicle updated successfully" : "Vehicle added to Garage"}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-8 text-white select-none overflow-hidden cursor-pointer veh-success-bg"
    >
      <style>{`
        .veh-success-bg {
          background: radial-gradient(
            circle at 50% 49%,
            #BE123C 0%,
            #881337 46%,
            #4A0D1D 100%
          );
          animation: vehOverlayFadeIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes vehOverlayFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes vehCirclePop {
          0% { transform: scale(0.15); opacity: 0; }
          52% { transform: scale(1.13); opacity: 1; }
          74% { transform: scale(0.95); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes vehHaloDraw {
          from { stroke-dashoffset: 320; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes vehCheckDraw {
          from { stroke-dashoffset: 64; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes vehRipple1 {
          0% { transform: scale(0.5); opacity: 0.44; }
          100% { transform: scale(1.12); opacity: 0; }
        }
        @keyframes vehRipple2 {
          0% { transform: scale(0.5); opacity: 0.16; }
          100% { transform: scale(1.28); opacity: 0; }
        }
        @keyframes vehRayOut {
          0% { transform: rotate(var(--ang)) translateX(46px) scaleX(0.4); opacity: 0; }
          25% { opacity: 0.92; }
          100% { transform: rotate(var(--ang)) translateX(84px) scaleX(0.45); opacity: 0; }
        }
        @keyframes vehDotOut {
          0% { transform: rotate(var(--ang)) translateX(46px) scale(0.6); opacity: 0; }
          25% { opacity: 0.92; }
          100% { transform: rotate(var(--ang)) translateX(77px) scale(0.55); opacity: 0; }
        }
        @keyframes vehTextUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Centered 104×104 Emblem */}
      <div className="relative flex items-center justify-center w-[104px] h-[104px] mb-[18px]">
        {/* Ambient rose glow halo */}
        <span
          className="absolute w-[112px] h-[112px] rounded-full pointer-events-none"
          style={{ boxShadow: "0 0 42px 6px rgba(253, 164, 175, 0.30)" }}
        />

        {/* Dual expanding ripple rings */}
        <span
          className="absolute w-[152px] h-[152px] rounded-full border-2 border-white pointer-events-none"
          style={{
            animation: "vehRipple1 0.95s ease-out 0.19s both",
          }}
        />
        <span
          className="absolute w-[152px] h-[152px] rounded-full bg-white pointer-events-none"
          style={{
            animation: "vehRipple2 0.92s ease-out 0.38s both",
          }}
        />

        {/* 12 radial confetti / sparkle bursts */}
        {BURST_RAYS.map((ray, idx) =>
          ray.isMajor ? (
            <span
              key={idx}
              className="absolute w-[11px] h-[2.6px] rounded-full pointer-events-none"
              style={
                {
                  backgroundColor: ray.color,
                  "--ang": `${ray.angleDeg}deg`,
                  animation: "vehRayOut 0.84s cubic-bezier(0.22, 1, 0.36, 1) 0.30s both",
                  opacity: 0,
                } as React.CSSProperties
              }
            />
          ) : (
            <span
              key={idx}
              className="absolute w-[5.2px] h-[5.2px] rounded-full pointer-events-none"
              style={
                {
                  backgroundColor: ray.color,
                  "--ang": `${ray.angleDeg}deg`,
                  animation: "vehDotOut 0.84s cubic-bezier(0.22, 1, 0.36, 1) 0.30s both",
                  opacity: 0,
                } as React.CSSProperties
              }
            />
          )
        )}

        {/* Drawing white outer halo ring */}
        <svg
          width="104"
          height="104"
          viewBox="0 0 104 104"
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="52"
            cy="52"
            r="50.7"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray="320"
            strokeDashoffset="320"
            style={{
              animation: "vehHaloDraw 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards",
            }}
          />
        </svg>

        {/* Elastic popping white check disk */}
        <div
          className="relative w-[84px] h-[84px] rounded-full bg-white flex items-center justify-center shadow-[0_12px_26px_-2px_rgba(74,13,29,0.36)]"
          style={{
            animation: "vehCirclePop 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards",
          }}
        >
          <svg
            width="84"
            height="84"
            viewBox="0 0 84 84"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M22.7 42.8 L37.0 57.1 L62.2 29.4"
              stroke="#881337"
              strokeWidth="6.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="64"
              strokeDashoffset="64"
              style={{
                animation: "vehCheckDraw 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.32s forwards",
              }}
            />
          </svg>
        </div>
      </div>

      {/* Minimal Clean Typography */}
      <div
        className="text-center"
        style={{ animation: "vehTextUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.46s both" }}
      >
        <h2 className="text-[28px] sm:text-[30px] font-black tracking-[-0.02em] leading-[1.08] text-white">
          {isEdit ? "Vehicle Updated!" : "Vehicle Added!"}
        </h2>
        <p className="mt-1.5 text-[16.5px] font-extrabold tracking-[-0.01em] text-white leading-snug max-w-[300px] mx-auto truncate">
          {vehicleName || "Your Vehicle"}
        </p>
      </div>

      {plateNumber.trim() && (
        <p
          className="mt-1 text-[12.5px] font-semibold tracking-wider text-white/85 tabular-nums uppercase"
          style={{ animation: "vehTextUp 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.59s both" }}
        >
          {plateNumber.trim()}
        </p>
      )}
    </div>,
    document.body
  );
}
