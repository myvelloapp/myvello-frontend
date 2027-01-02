"use client";

import React, { useEffect, useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, AlertTriangle, X } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

export type DeleteModalTheme =
  | "maroon"
  | "emerald"
  | "violet"
  | "amber"
  | "obsidian";

const DELETE_MODAL_THEMES: Record<
  DeleteModalTheme,
  {
    backdrop: string;
    sheet: string;
    handle: string;
    title: string;
  }
> = {
  maroon: {
    backdrop: "bg-[#4A0D1D]/45",
    sheet: "bg-[#FDF6F7] border-[#F7E5E9]",
    handle: "bg-[#4A0D1D]/15",
    title: "text-[#4A0D1D]",
  },
  emerald: {
    backdrop: "bg-[#02361B]/45",
    sheet: "bg-[#EDF8F2] border-emerald-100/80",
    handle: "bg-emerald-950/15",
    title: "text-[#02361B]",
  },
  violet: {
    backdrop: "bg-[#1E1042]/45",
    sheet: "bg-[#F3EFFC] border-violet-100/80",
    handle: "bg-violet-950/15",
    title: "text-[#1E1042]",
  },
  amber: {
    backdrop: "bg-[#451A03]/45",
    sheet: "bg-[#FFF8F1] border-amber-100/80",
    handle: "bg-amber-950/15",
    title: "text-[#451A03]",
  },
  obsidian: {
    backdrop: "bg-[#0A0908]/60",
    sheet: "bg-[#FDFBF7] border-[#ECE3CC]",
    handle: "bg-[#141210]/15",
    title: "text-[#141210]",
  },
};

const emptySubscribe = () => () => {};

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  theme: DeleteModalTheme;
  title: string;
  subtitle?: string;
  description: React.ReactNode;
  confirmLabel?: string;
  loadingLabel?: string;
  isDeleting?: boolean;
  errorMessage?: string | null;
}

/**
 * Unified MyVello Web Delete Confirmation Bottom Sheet (Mobile) / Centered Dialog (Desktop).
 * Exact visual standard matching the Delete Account sheet with module-tinted backdrop & surface.
 */
export function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  theme,
  title,
  subtitle = "Permanent & irreversible action",
  description,
  confirmLabel = "Yes, Delete",
  loadingLabel = "Deleting...",
  isDeleting = false,
  errorMessage,
}: DeleteConfirmationModalProps) {
  const titleId = useId();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || !mounted) return null;

  const t = DELETE_MODAL_THEMES[theme];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-scroll-lock="true"
      className={cn(
        "fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-popup-backdrop select-none overscroll-none",
        t.backdrop
      )}
      onClick={() => !isDeleting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-md rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter",
          t.sheet
        )}
      >
        {/* Mobile Drag Handle */}
        <div className={cn("w-10 h-1 rounded-full mx-auto sm:hidden", t.handle)} />

        {/* Header: Danger Icon + Title/Subtitle + Close Button */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[14px] bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id={titleId} className={cn("text-base font-black leading-snug", t.title)}>
                {title}
              </h3>
              <span className="inline-block mt-0.5 text-[11px] font-bold text-rose-600">
                {subtitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close"
            className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-slate-800 border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inner White Message Card */}
        <div className="bg-white rounded-[18px] border border-rose-200/70 p-3.5 text-xs text-slate-600 leading-relaxed">
          {description}
        </div>

        {/* Optional Inline Error Alert */}
        {errorMessage && (
          <div className="p-3 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Primary Full-Width Red Box/Squircle CTA */}
        <div className="pt-1">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void onConfirm()}
            className="w-full min-h-[48px] h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer active:scale-[0.99] touch-manipulation disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isDeleting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{loadingLabel}</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
