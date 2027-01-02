"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, UserPlus } from "@/components/icons/SolarIcons";
import { GroupFeatureType } from "@/lib/groupFeatures";
import { cn } from "@/lib/utils";

interface SwipeableGroupRowProps {
  rowKey: string;
  feature: GroupFeatureType | "multi";
  isOpen: boolean;
  canInvite: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
  onInvite?: () => void;
  animationDelayMs?: number;
  peekTrigger?: number;
  peekDelayMs?: number;
  cardBorderClassName?: string;
  rowHoverClassName: string;
  children: React.ReactNode;
}

const INVITE_BG: Record<GroupFeatureType | "multi", string> = {
  vehicle: "bg-[#881337] active:bg-[#6B0F2B]",
  emi: "bg-[#0B8F3B] active:bg-[#097A32]",
  subscription: "bg-[#6D28D9] active:bg-[#5B21B6]",
  document: "bg-[#EA580C] active:bg-[#C2410C]",
  multi: "bg-[#92400E] active:bg-[#78350F]",
};

const OPEN_BG: Record<GroupFeatureType | "multi", string> = {
  vehicle: "bg-[#4A0D1D] active:bg-[#350814]",
  emi: "bg-[#024D27] active:bg-[#02361B]",
  subscription: "bg-[#2E1065] active:bg-[#1E1042]",
  document: "bg-[#7C2D12] active:bg-[#451A03]",
  multi: "bg-[#141210] active:bg-[#292524]",
};

/**
 * Mobile swipeable group row matching MyVello's swipe-action standard:
 * - Left swipe reveals quick `Invite` (if admin/owner) + `Open` actions behind the row.
 * - Right swipe on a closed row propagates cleanly to the outer tab-swiper.
 * - Strictly axis-locked so vertical scrolling is never hijacked.
 */
export function SwipeableGroupRow({
  rowKey,
  feature,
  isOpen,
  canInvite,
  onOpenChange,
  onNavigate,
  onInvite,
  animationDelayMs = 0,
  peekTrigger = 0,
  peekDelayMs = 420,
  cardBorderClassName = "border-[#ECE7DE]",
  rowHoverClassName,
  children,
}: SwipeableGroupRowProps) {
  const maxReveal = canInvite ? 148 : 80;
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);

  const touchRef = useRef<{
    startX: number;
    startY: number;
    baseOffset: number;
    axis: "x" | "y" | null;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const peekTimerRef = useRef<number | null>(null);
  const peekRafRef = useRef<number | null>(null);

  const cancelPeek = () => {
    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }
    if (peekRafRef.current !== null) {
      window.cancelAnimationFrame(peekRafRef.current);
      peekRafRef.current = null;
    }
    setIsPeeking(false);
  };

  const targetOffset = isOpen ? -maxReveal : 0;
  const currentX = isDragging || isPeeking ? dragX : targetOffset;
  const isRevealed = currentX < -1;

  useEffect(() => {
    if (!isDragging && !isPeeking) {
      setDragX(targetOffset);
    }
  }, [targetOffset, isDragging, isPeeking]);

  // First-row swipe peek demo on mobile (Web only): 0 -> -46px -> hold -> 0 (no shadow)
  useEffect(() => {
    if (!peekTrigger || isOpen) return;
    if (typeof window === "undefined" || window.innerWidth >= 640) return;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const duration = 1150;
    const peakOffset = -46;

    cancelPeek();
    peekTimerRef.current = window.setTimeout(() => {
      peekTimerRef.current = null;
      const start = performance.now();
      setIsPeeking(true);

      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        let offset = 0;
        if (p < 0.28) {
          offset = peakOffset * easeOutCubic(p / 0.28);
        } else if (p < 0.52) {
          offset = peakOffset;
        } else {
          offset = peakOffset * (1 - easeInOutCubic((p - 0.52) / 0.48));
        }
        setDragX(offset);

        if (p < 1) {
          peekRafRef.current = window.requestAnimationFrame(tick);
        } else {
          peekRafRef.current = null;
          setDragX(0);
          setIsPeeking(false);
        }
      };

      peekRafRef.current = window.requestAnimationFrame(tick);
    }, peekDelayMs);

    return () => {
      cancelPeek();
    };
  }, [peekTrigger, isOpen, peekDelayMs]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    if (isPeeking || peekTimerRef.current !== null) {
      cancelPeek();
      setDragX(isOpen ? -maxReveal : 0);
    }
    const t = e.touches[0];
    touchRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      baseOffset: isOpen ? -maxReveal : 0,
      axis: null,
    };
    if (isOpen) {
      // Prevent outer tab-swiper from starting a competing gesture on an open row
      e.stopPropagation();
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchRef.current;
    if (!st || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;

    if (st.axis === null) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        // Left swipe (always handled here) OR any horizontal drag when already open
        if (dx < 0 || isOpen) {
          st.axis = "x";
          setIsDragging(true);
          e.stopPropagation();
        } else {
          // Right swipe on a closed row → let outer Option A category swiper handle it
          st.axis = "y";
          return;
        }
      } else if (Math.abs(dy) > 8) {
        st.axis = "y";
        return;
      } else {
        return;
      }
    }

    if (st.axis === "x") {
      e.stopPropagation();
      const raw = st.baseOffset + dx;
      const clamped =
        raw > 0
          ? 0
          : raw < -maxReveal
          ? -maxReveal + (raw + maxReveal) * 0.2
          : raw;
      setDragX(clamped);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchRef.current;
    touchRef.current = null;
    if (!st || st.axis !== "x") return;

    e.stopPropagation();
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);

    const t = e.changedTouches[0];
    const dx = t.clientX - st.startX;
    const finalOffset = st.baseOffset + dx;
    const shouldOpen = isOpen ? finalOffset < -maxReveal * 0.65 : finalOffset < -46;

    setIsDragging(false);
    setDragX(shouldOpen ? -maxReveal : 0);
    onOpenChange(shouldOpen);
  };

  const handleTouchCancel = () => {
    const st = touchRef.current;
    touchRef.current = null;
    if (st?.axis === "x") {
      setIsDragging(false);
      setDragX(targetOffset);
    }
  };

  const handleRowClick = () => {
    if (suppressClickRef.current) return;
    if (isOpen) {
      onOpenChange(false);
      return;
    }
    onNavigate();
  };

  return (
    <div
      data-swipe-row={rowKey}
      className="animate-emi-loan-in relative overflow-hidden select-none"
      style={{ animationDelay: `${animationDelayMs}ms` }}
    >
      {/* Revealed Right-Side Action Drawer (mobile/touch only) */}
      <div
        aria-hidden={!isRevealed}
        className={cn(
          "sm:hidden absolute inset-y-0 right-0 flex items-stretch transition-opacity duration-150",
          isRevealed ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        style={{ width: `${maxReveal}px` }}
      >
        {canInvite && onInvite && (
          <button
            type="button"
            tabIndex={isOpen ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenChange(false);
              onInvite();
            }}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 text-white text-[10.5px] font-extrabold tracking-tight cursor-pointer transition-colors touch-manipulation",
              INVITE_BG[feature]
            )}
          >
            <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
              <UserPlus className="w-3.5 h-3.5 text-white" />
            </span>
            <span>Invite</span>
          </button>
        )}

        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation();
            onOpenChange(false);
            onNavigate();
          }}
          className={cn(
            "flex-1 flex flex-col items-center justify-center gap-1 text-white text-[10.5px] font-extrabold tracking-tight cursor-pointer transition-colors touch-manipulation",
            OPEN_BG[feature]
          )}
        >
          <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowRight className="w-3.5 h-3.5 text-white stroke-[2.4]" />
          </span>
          <span>Open</span>
        </button>
      </div>

      {/* Sliding Foreground Row Surface */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleRowClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleRowClick();
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        style={{
          transform: currentX !== 0 ? `translate3d(${currentX}px, 0, 0)` : undefined,
          transition:
            isDragging || isPeeking
              ? "none"
              : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={cn(
          "relative z-10 bg-white px-4 sm:px-5 py-2.5 transition-colors flex items-start justify-between gap-3 cursor-pointer group touch-pan-y",
          rowHoverClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
