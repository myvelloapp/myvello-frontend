"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScrollFadeRowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Fade gradient width in pixels on each overflowing edge. Defaults to 28. */
  fadeSize?: number;
  /** Optional subtle edge shadow color (e.g. "rgba(74, 13, 29, 0.09)") shown on overflowing left/right edges. */
  edgeShadowColor?: string;
  /** Optional className applied inside the scrolling region when outer container carries borders/backgrounds. */
  scrollClassName?: string;
}

/**
 * Horizontally scrollable row with dynamic left/right edge fade masks (and optional subtle edge shadows).
 * Works on any background color (white, tinted, dark) using CSS mask-image,
 * and only fades edges that actually have hidden overflowing items.
 */
export function ScrollFadeRow({
  fadeSize = 28,
  edgeShadowColor,
  className,
  style,
  children,
  scrollClassName,
  ...rest
}: ScrollFadeRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const updateEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateEdges();
    const rafId = requestAnimationFrame(updateEdges);

    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateEdges);
      ro.observe(el);
      Array.from(el.children).forEach((child) => ro?.observe(child));
    }

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
      ro?.disconnect();
    };
  }, [updateEdges, children]);

  const maskImage =
    edges.left && edges.right
      ? `linear-gradient(to right, transparent 0px, black ${fadeSize}px, black calc(100% - ${fadeSize}px), transparent 100%)`
      : edges.left
      ? `linear-gradient(to right, transparent 0px, black ${fadeSize}px, black 100%)`
      : edges.right
      ? `linear-gradient(to right, black 0px, black calc(100% - ${fadeSize}px), transparent 100%)`
      : undefined;

  const maskStyle: React.CSSProperties | undefined = maskImage
    ? { WebkitMaskImage: maskImage, maskImage }
    : undefined;

  if (scrollClassName !== undefined) {
    return (
      <div className={cn("relative", className)} style={style} {...rest}>
        <div
          ref={scrollRef}
          className={cn("overflow-x-auto no-scrollbar", scrollClassName)}
          style={maskStyle}
        >
          {children}
        </div>
        {edgeShadowColor && (
          <>
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 w-7 transition-opacity duration-200",
                edges.left ? "opacity-100" : "opacity-0"
              )}
              style={{
                background: `linear-gradient(to right, ${edgeShadowColor} 0%, transparent 100%)`,
              }}
            />
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 w-7 transition-opacity duration-200",
                edges.right ? "opacity-100" : "opacity-0"
              )}
              style={{
                background: `linear-gradient(to left, ${edgeShadowColor} 0%, transparent 100%)`,
              }}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className={cn("overflow-x-auto no-scrollbar", className)}
      style={{ ...style, ...maskStyle }}
      {...rest}
    >
      {children}
    </div>
  );
}
