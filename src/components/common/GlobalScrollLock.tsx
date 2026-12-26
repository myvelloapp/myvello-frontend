"use client";

import { useEffect, useRef } from "react";

/**
 * Checks whether an element is currently visible in the viewport layout
 * (skips elements hidden by responsive classes such as `lg:hidden` on desktop).
 */
function isElementVisible(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.getClientRects().length === 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== "none" && style.visibility !== "hidden";
}

function getActiveOverlayElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const semanticCandidates = document.querySelectorAll(
    '[data-scroll-lock="true"], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [aria-modal="true"]'
  );
  for (const el of semanticCandidates) {
    if (isElementVisible(el) && el instanceof HTMLElement) {
      return el;
    }
  }

  // Fallback: catch any visible full-screen modal/backdrop overlay even without aria-modal
  const fixedOverlays = document.querySelectorAll("div.fixed.inset-0");
  for (const el of fixedOverlays) {
    if (!isElementVisible(el) || !(el instanceof HTMLElement)) continue;
    const cls = typeof el.className === "string" ? el.className : "";
    if (cls.includes("pointer-events-none")) continue;
    const looksLikeBackdrop =
      cls.includes("bg-slate-900/") ||
      cls.includes("bg-slate-950/") ||
      cls.includes("bg-black/") ||
      cls.includes("bg-stone-950/") ||
      cls.includes("bg-[#141210]/") ||
      cls.includes("bg-[#0A0908]/") ||
      cls.includes("bg-[#4A0D1D]/") ||
      cls.includes("bg-[#1E1042]/") ||
      cls.includes("bg-[#02361B]/") ||
      cls.includes("bg-[#451A03]/");
    if (looksLikeBackdrop) {
      return el;
    }
  }

  return null;
}

/**
 * Finds the nearest scrollable ancestor within the active overlay container.
 */
function findScrollableInsideOverlay(target: EventTarget | null, overlayRoot: HTMLElement): HTMLElement | null {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && overlayRoot.contains(node)) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollableY =
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 1;
    if (isScrollableY) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Global, iOS-Safari & Android-WebView safe background scroll lock.
 *
 * IMPORTANT: Never sets `body { position: fixed }`, because iOS Safari shrinks
 * fixed `body` above the safe-area / dynamic toolbar and causes a visible white gap
 * below bottom-sheet modals. Instead, combines `overflow: hidden` + `overscroll-behavior: none`
 * with a non-passive `touchmove` scroll shield that permits smooth scrolling strictly
 * inside scrollable regions of the active modal/drawer.
 */
export function GlobalScrollLock() {
  const lockedRef = useRef(false);
  const activeOverlayRef = useRef<HTMLElement | null>(null);
  const savedStylesRef = useRef<{
    htmlOverflow: string;
    htmlOverscroll: string;
    bodyOverflow: string;
    bodyOverscroll: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!lockedRef.current || e.touches.length !== 1) return;

      const overlay = activeOverlayRef.current ?? getActiveOverlayElement();
      if (!overlay) return;

      const scroller = findScrollableInsideOverlay(e.target, overlay);
      if (!scroller) {
        // Touching backdrop or non-scrollable modal body: block background scroll completely
        if (e.cancelable) e.preventDefault();
        return;
      }

      // Allow scrolling inside modal/drawer, blocking rubber-band leak at exact top/bottom edge
      const currentY = e.touches[0].clientY;
      const deltaY = currentY - touchStartY;
      const atTop = scroller.scrollTop <= 0;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;

      if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) {
        if (e.cancelable) e.preventDefault();
      }
    };

    const lock = (overlay: HTMLElement) => {
      activeOverlayRef.current = overlay;
      if (lockedRef.current) return;

      const html = document.documentElement;
      const body = document.body;

      savedStylesRef.current = {
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyOverscroll: body.style.overscrollBehavior,
      };

      html.style.overflow = "hidden";
      html.style.overscrollBehavior = "none";
      body.style.overflow = "hidden";
      body.style.overscrollBehavior = "none";

      document.addEventListener("touchstart", handleTouchStart, { passive: true });
      document.addEventListener("touchmove", handleTouchMove, { passive: false });

      lockedRef.current = true;
    };

    const unlock = () => {
      activeOverlayRef.current = null;
      if (!lockedRef.current) return;

      const html = document.documentElement;
      const body = document.body;
      const prev = savedStylesRef.current;

      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);

      if (prev) {
        html.style.overflow = prev.htmlOverflow;
        html.style.overscrollBehavior = prev.htmlOverscroll;
        body.style.overflow = prev.bodyOverflow;
        body.style.overscrollBehavior = prev.bodyOverscroll;
      } else {
        html.style.overflow = "";
        html.style.overscrollBehavior = "";
        body.style.overflow = "";
        body.style.overscrollBehavior = "";
      }

      lockedRef.current = false;
      savedStylesRef.current = null;
    };

    let rafId: number | null = null;
    const sync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const activeOverlay = getActiveOverlayElement();
        if (activeOverlay) {
          lock(activeOverlay);
        } else {
          unlock();
        }
      });
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "data-scroll-lock", "class", "style"],
    });
    window.addEventListener("resize", sync);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", sync);
      unlock();
    };
  }, []);

  return null;
}
