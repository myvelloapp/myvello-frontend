"use client";

import React, { useEffect, useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Trash2 as TrashOutline } from "lucide-react";
import { AlertCircle, X } from "@/components/icons/SolarIcons";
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
    subtitle: string;
    closeBtn: string;
    footerBorder: string;
  }
> = {
  maroon: {
    backdrop: "bg-[#4A0D1D]/50",
    sheet: "bg-[#FDF6F7] border-[#F7E5E9]",
    handle: "bg-[#4A0D1D]/15",
    title: "text-[#4A0D1D]",
    subtitle: "text-[#7E525E]",
    closeBtn: "text-[#4A0D1D] hover:text-[#881337] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]",
    footerBorder: "border-[#F5E4E8]",
  },
  emerald: {
    backdrop: "bg-[#02361B]/50",
    sheet: "bg-[#EDF8F2] border-emerald-100/80",
    handle: "bg-emerald-950/15",
    title: "text-[#02361B]",
    subtitle: "text-[#5A7D6B]",
    closeBtn: "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
    footerBorder: "border-emerald-100/80",
  },
  violet: {
    backdrop: "bg-[#1E1042]/55",
    sheet: "bg-[#F3EFFC] border-violet-100/80",
    handle: "bg-violet-950/15",
    title: "text-[#1E1042]",
    subtitle: "text-[#6B5B8A]",
    closeBtn: "text-[#1E1042] hover:text-[#6D28D9] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]",
    footerBorder: "border-violet-100/80",
  },
  amber: {
    backdrop: "bg-[#451A03]/50",
    sheet: "bg-[#FFF8F1] border-amber-100/80",
    handle: "bg-amber-950/15",
    title: "text-[#451A03]",
    subtitle: "text-[#8C6A4A]",
    closeBtn: "text-[#451A03] hover:text-[#EA580C] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]",
    footerBorder: "border-amber-100/80",
  },
  obsidian: {
    backdrop: "bg-[#0A0908]/60",
    sheet: "bg-[#FDFBF7] border-[#ECE3CC]",
    handle: "bg-[#141210]/15",
    title: "text-[#141210]",
    subtitle: "text-[#786852]",
    closeBtn: "text-[#141210] hover:text-[#92400E] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]",
    footerBorder: "border-[#EAE3D7]/80",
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
 * Exact structural twin of "Mark EMI #1 Unpaid?" (header + close, 2-row summary white card,
 * bordered outlined Trash2 icon tile, edge-to-edge white sticky bottom bar, squircle CTA).
 * Keeps each module's backdrop/sheet tint with crisp rose danger accents.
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
          "relative w-full max-w-[440px] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up sm:animate-popup-enter",
          t.sheet
        )}
      >
        {/* Header: Drag handle + Bold Title/Subtitle + Floating White Close Squircle */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 shrink-0">
          <div className={cn("w-10 h-1 rounded-full mx-auto mb-3 sm:hidden", t.handle)} />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id={titleId}
                className={cn(
                  "text-[20px] sm:text-[22px] font-black tracking-tight leading-tight",
                  t.title
                )}
              >
                {title}
              </h3>
              <p className={cn("text-xs font-medium mt-0.5 leading-snug", t.subtitle)}>
                {subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="Close"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0 disabled:opacity-50",
                t.closeBtn
              )}
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Body: Structured 2-Row White Card (matching Mark EMI Unpaid standard) */}
        <div className="px-5 sm:px-6 pb-5 space-y-3 overflow-y-auto">
          <div className="bg-white rounded-[20px] border border-rose-200/70 divide-y divide-rose-100/80 shadow-[0_4px_20px_-8px_rgba(225,29,72,0.08)] overflow-hidden">
            {/* Row 1: Bordered Outlined Delete Icon Tile + Danger Summary */}
            <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[12px] bg-rose-50 border border-rose-200/85 text-rose-600 flex items-center justify-center shrink-0">
                  <TrashOutline className="w-[18px] h-[18px]" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <p className={cn("text-[13.5px] font-black leading-tight truncate", t.title)}>
                    {title.replace(/\?$/, "")}
                  </p>
                  <p className="text-[11px] font-medium text-[#8C6E74] leading-tight mt-0.5 truncate">
                    Cannot be undone
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200/75 text-[10px] font-extrabold text-rose-600 whitespace-nowrap shrink-0">
                Irreversible
              </span>
            </div>

            {/* Row 2: Confirmation Description */}
            <div className="px-3.5 sm:px-4 py-3.5 text-xs text-[#5E4E52] leading-relaxed">
              {description}
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Edge-to-Edge Sticky White Bottom Action Bar */}
        <div
          className={cn(
            "px-5 sm:px-6 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-md border-t shrink-0",
            t.footerBorder
          )}
        >
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void onConfirm()}
            className="w-full min-h-[48px] h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-rose-600/20 transition-all cursor-pointer active:scale-[0.99] touch-manipulation disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isDeleting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{loadingLabel}</span>
              </>
            ) : (
              <>
                <TrashOutline className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                <span>{confirmLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
