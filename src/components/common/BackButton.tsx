"use client";

import React from "react";
import { ChevronLeft } from "@/components/icons/SolarIcons";
import {
  useAppNavigation,
  type GoBackOptions,
} from "@/context/NavigationContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

export type BackButtonVariant = "topbar" | "header" | "auth";

interface BackButtonProps extends GoBackOptions {
  variant?: BackButtonVariant;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
  onBeforeBack?: () => boolean | void;
  className?: string;
}

const VARIANT_CLASSES: Record<BackButtonVariant, string> = {
  topbar:
    "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-60",
  header:
    "w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] sm:rounded-[16px] bg-white/95 hover:bg-white shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/80 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-60",
  auth:
    "w-11 h-11 rounded-[14px] sm:rounded-[16px] border border-slate-200/90 bg-white shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] hover:bg-slate-50 flex items-center justify-center transition-all text-slate-600 hover:text-slate-900 cursor-pointer hover:border-slate-300 active:scale-95 touch-manipulation shrink-0 disabled:opacity-60",
};

/**
 * Unified mobile & top-bar Back Button across Myvello.
 * Routes cleanly via NavigationContext so users never exit to external tabs or form bounce loops.
 */
export function BackButton({
  variant = "topbar",
  fallback,
  returnTo,
  isStandalone,
  ariaLabel = "Go back",
  title = "Back",
  disabled = false,
  onBeforeBack,
  className,
}: BackButtonProps) {
  const { goBack } = useAppNavigation();
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();

  const themeClasses =
    variant === "topbar"
      ? isDashboardTheme
        ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]"
        : isVehicleTheme
        ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)]"
        : isDocumentTheme
        ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]"
        : isSubscriptionTheme
        ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]"
        : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
      : variant === "header"
      ? isDashboardTheme
        ? "text-[#141210]"
        : isVehicleTheme
        ? "text-[#4A0D1D]"
        : isDocumentTheme
        ? "text-[#451A03]"
        : isSubscriptionTheme
        ? "text-[#1E1042]"
        : "text-[#02361B]"
      : undefined;

  const handleClick = () => {
    if (disabled) return;
    if (onBeforeBack && onBeforeBack() === false) {
      return;
    }
    goBack({ fallback, returnTo, isStandalone });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      className={cn(VARIANT_CLASSES[variant], themeClasses, className)}
    >
      <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
    </button>
  );
}
