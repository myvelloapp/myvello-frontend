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

/**
 * Detects whether any active modal, bottom sheet, alert dialog, or mobile drawer
 * is currently open and visible on screen.
 */
function hasActiveOverlay(): boolean {
  if (typeof document === "undefined") return false;
  const semanticCandidates = document.querySelectorAll(
    '[data-scroll-lock="true"], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [aria-modal="true"]'
  );
  for (const el of semanticCandidates) {
    if (isElementVisible(el)) {
      return true;
    }
  }

  // Fallback: catch any visible full-screen modal/backdrop overlay even without aria-modal
  const fixedOverlays = document.querySelectorAll('div.fixed.inset-0');
  for (const el of fixedOverlays) {
    if (!isElementVisible(el)) continue;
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
      return true;
    }
  }

  return false;
}

/**
 * Global, iOS-Safari & Android-WebView safe background scroll lock.
 * Automatically locks `html` + `body` whenever any drawer, modal, or bottom sheet
 * is visible, preserving scroll position when closing on the same page.
 */
export function GlobalScrollLock() {
  const lockedRef = useRef(false);
  const savedScrollYRef = useRef(0);
  const lockedPathnameRef = useRef("");
  const savedStylesRef = useRef<{
    htmlOverflow: string;
    htmlOverscroll: string;
    bodyOverflow: string;
    bodyPosition: string;
    bodyTop: string;
    bodyLeft: string;
    bodyRight: string;
    bodyWidth: string;
    bodyOverscroll: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const lock = () => {
      if (lockedRef.current) return;
      const html = document.documentElement;
      const body = document.body;

      savedScrollYRef.current = window.scrollY || window.pageYOffset || 0;
      lockedPathnameRef.current = window.location.pathname;
      savedStylesRef.current = {
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyLeft: body.style.left,
        bodyRight: body.style.right,
        bodyWidth: body.style.width,
        bodyOverscroll: body.style.overscrollBehavior,
      };

      html.style.overflow = "hidden";
      html.style.overscrollBehavior = "none";
      body.style.overflow = "hidden";
      body.style.position = "fixed";
      body.style.top = `-${savedScrollYRef.current}px`;
      body.style.left = "0";
      body.style.right = "0";
      body.style.width = "100%";
      body.style.overscrollBehavior = "none";

      lockedRef.current = true;
    };

    const unlock = () => {
      if (!lockedRef.current) return;
      const html = document.documentElement;
      const body = document.body;
      const prev = savedStylesRef.current;

      if (prev) {
        html.style.overflow = prev.htmlOverflow;
        html.style.overscrollBehavior = prev.htmlOverscroll;
        body.style.overflow = prev.bodyOverflow;
        body.style.position = prev.bodyPosition;
        body.style.top = prev.bodyTop;
        body.style.left = prev.bodyLeft;
        body.style.right = prev.bodyRight;
        body.style.width = prev.bodyWidth;
        body.style.overscrollBehavior = prev.bodyOverscroll;
      } else {
        html.style.overflow = "";
        html.style.overscrollBehavior = "";
        body.style.overflow = "";
        body.style.position = "";
        body.style.top = "";
        body.style.left = "";
        body.style.right = "";
        body.style.width = "";
        body.style.overscrollBehavior = "";
      }

      const shouldRestoreScroll = window.location.pathname === lockedPathnameRef.current;
      const restoreY = savedScrollYRef.current;

      lockedRef.current = false;
      savedStylesRef.current = null;

      if (shouldRestoreScroll && restoreY > 0) {
        window.scrollTo({ top: restoreY, behavior: "instant" as ScrollBehavior });
      }
    };

    let rafId: number | null = null;
    const sync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (hasActiveOverlay()) {
          lock();
        } else {
          unlock();
        }
      });
    };

    // Initial check + observe DOM/attribute updates for any modal or drawer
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
