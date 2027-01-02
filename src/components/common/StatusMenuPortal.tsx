"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

type StatusMenuTheme = "emerald" | "maroon" | "violet" | "amber" | "obsidian";

const THEME_STYLES: Record<
  StatusMenuTheme,
  {
    backdrop: string;
    menu: string;
    arrow: string;
    trigger: string;
  }
> = {
  emerald: {
    backdrop: "bg-[#02361B]/45",
    menu: "bg-[#F5FCF8] border-[#CBEBD9] shadow-[0_16px_38px_-10px_rgba(2,54,27,0.28)]",
    arrow: "bg-[#F5FCF8] border-[#CBEBD9]",
    trigger: "bg-[#E2F5EB] text-[#02361B] border-[#9ADBB8]",
  },
  maroon: {
    backdrop: "bg-[#4A0D1D]/45",
    menu: "bg-[#FDF6F7] border-[#F2CBD5] shadow-[0_16px_38px_-10px_rgba(74,13,29,0.28)]",
    arrow: "bg-[#FDF6F7] border-[#F2CBD5]",
    trigger: "bg-[#FAE6EB] text-[#4A0D1D] border-[#EDB7C4]",
  },
  violet: {
    backdrop: "bg-[#1E1042]/45",
    menu: "bg-[#F9F6FE] border-[#DDD0F8] shadow-[0_16px_38px_-10px_rgba(46,16,101,0.28)]",
    arrow: "bg-[#F9F6FE] border-[#DDD0F8]",
    trigger: "bg-[#EAE2FB] text-[#1E1042] border-[#C4B5FD]",
  },
  amber: {
    backdrop: "bg-[#451A03]/45",
    menu: "bg-[#FFFBF2] border-[#F8DFB1] shadow-[0_16px_38px_-10px_rgba(120,53,15,0.26)]",
    arrow: "bg-[#FFFBF2] border-[#F8DFB1]",
    trigger: "bg-[#FFF3DC] text-[#451A03] border-[#F6D794]",
  },
  obsidian: {
    backdrop: "bg-[#0A0908]/55",
    menu: "bg-[#FDFBF7] border-[#ECE3CC] shadow-[0_16px_38px_-10px_rgba(20,18,16,0.28)]",
    arrow: "bg-[#FDFBF7] border-[#ECE3CC]",
    trigger: "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]",
  },
};

interface StatusMenuPortalProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  theme: StatusMenuTheme;
  widthClass?: string;
  triggerRoundedClass?: string;
  children: React.ReactNode;
}

/**
 * Portaled toolbar `•••` Status menu matching mobile:
 * - Full-viewport themed blurred backdrop (`z-[85]`)
 * - Spotlighted `•••` trigger button (`z-[90]`) rendered cleanly above blur
 * - Crisp unclipped top diamond pointer arrow aligned to trigger center
 * - Syncs position on resize (never auto-closes when GlobalScrollLock activates)
 */
export function StatusMenuPortal({
  isOpen,
  onClose,
  anchorRef,
  theme,
  widthClass = "w-60",
  triggerRoundedClass = "rounded-full",
  children,
}: StatusMenuPortalProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const highlightBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const openedAtRef = useRef<number>(0);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const [pos, setPos] = useState<{
    top: number;
    right: number;
    arrowRight: number;
    btnRect: { top: number; left: number; width: number; height: number };
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPos(null);
      return;
    }
    openedAtRef.current = Date.now();

    const syncPos = () => {
      const host = anchorRef.current;
      if (!host || typeof window === "undefined") return;
      const target =
        (host.querySelector("button") as HTMLElement | null) || host;
      const rect = target.getBoundingClientRect();
      const right = Math.max(12, window.innerWidth - rect.right);
      const menuRightEdge = window.innerWidth - right;
      const btnCenterX = rect.left + rect.width / 2;
      const arrowRight = Math.max(12, menuRightEdge - btnCenterX - 6);
      setPos({
        top: rect.bottom + 9,
        right,
        arrowRight,
        btnRect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
      });
    };

    const handleOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        anchorRef.current?.contains(t) ||
        menuRef.current?.contains(t) ||
        highlightBtnRef.current?.contains(t)
      ) {
        return;
      }
      if (Date.now() - openedAtRef.current < 120) return;
      onCloseRef.current();
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };

    syncPos();
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", syncPos);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", syncPos);
    };
  }, [isOpen, anchorRef]);

  if (!isOpen || !pos || typeof document === "undefined") return null;
  const styles = THEME_STYLES[theme];

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={(e) => {
          e.stopPropagation();
          if (Date.now() - openedAtRef.current < 140) return;
          onClose();
        }}
        className={cn(
          "fixed inset-0 z-[85] backdrop-blur-xs animate-popup-backdrop",
          styles.backdrop
        )}
      />

      <button
        ref={highlightBtnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close status menu"
        aria-expanded="true"
        style={{
          position: "fixed",
          top: pos.btnRect.top,
          left: pos.btnRect.left,
          width: pos.btnRect.width,
          height: pos.btnRect.height,
          zIndex: 90,
        }}
        className={cn(
          "border flex items-center justify-center cursor-pointer active:scale-95 transition-all touch-manipulation",
          triggerRoundedClass,
          styles.trigger
        )}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      <div
        ref={menuRef}
        role="menu"
        style={{
          position: "fixed",
          top: pos.top,
          right: pos.right,
          zIndex: 90,
        }}
        className={cn(
          "rounded-2xl border p-1.5 overflow-visible animate-dropdown-reveal",
          widthClass,
          styles.menu
        )}
      >
        {/* Crisp unclipped diamond pointer arrow aligned to trigger center */}
        <span
          aria-hidden="true"
          style={{ right: pos.arrowRight }}
          className={cn(
            "absolute -top-[6px] w-3 h-3 rotate-45 border-t border-l rounded-[2px] z-10 pointer-events-none",
            styles.arrow
          )}
        />
        <div className="relative z-20 space-y-0.5">{children}</div>
      </div>
    </>,
    document.body
  );
}
