"use client";

import { useEffect, useRef } from "react";

interface UseCarouselSwipeOptions {
  onNext: () => void;
  onPrev: () => void;
  enabled?: boolean;
  threshold?: number;
}

/**
 * Axis-locked horizontal swipe hook for mobile hero carousels.
 * Uses a non-passive native `touchmove` listener so horizontal or slightly diagonal
 * card swipes call `preventDefault()` and NEVER accidentally scroll the page vertically
 * (while preserving natural vertical scrolling when pulling straight up/down).
 */
export function useCarouselSwipe<T extends HTMLElement = HTMLDivElement>({
  onNext,
  onPrev,
  enabled = true,
  threshold = 32,
}: UseCarouselSwipeOptions) {
  const ref = useRef<T | null>(null);
  const onNextRef = useRef(onNext);
  const onPrevRef = useRef(onPrev);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    onNextRef.current = onNext;
    onPrevRef.current = onPrev;
    enabledRef.current = enabled;
  }, [onNext, onPrev, enabled]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let axis: "x" | "y" | null = null;
    let tracking = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (!enabledRef.current || e.touches.length !== 1) {
        tracking = false;
        axis = null;
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      axis = null;
      tracking = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1) return;
      const dx = Math.abs(e.touches[0].clientX - startX);
      const dy = Math.abs(e.touches[0].clientY - startY);

      if (axis === null) {
        if (dx < 5 && dy < 5) return;
        // Favor horizontal lock on diagonal card swipes so page doesn't jump vertically
        axis = dx >= dy * 0.75 ? "x" : "y";
      }

      if (axis === "x" && e.cancelable) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      const touch = e.changedTouches[0];
      if (axis === "x" && touch) {
        const diff = startX - touch.clientX;
        if (diff > threshold) {
          onNextRef.current();
        } else if (diff < -threshold) {
          onPrevRef.current();
        }
      }
      tracking = false;
      axis = null;
    };

    const handleTouchCancel = () => {
      tracking = false;
      axis = null;
    };

    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });
    el.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [threshold]);

  return ref;
}
