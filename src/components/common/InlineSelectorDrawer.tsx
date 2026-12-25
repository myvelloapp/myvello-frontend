"use client";

import React from "react";
import { Check, Search, X } from "@/components/icons/SolarIcons";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

export interface InlineSelectorOption {
  value: string;
  label: string;
  badge?: string;
}

interface InlineSelectorDrawerProps {
  options: InlineSelectorOption[];
  selectedValue: string;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder: string;
  emptyText: string;
  badgePlacement?: "left" | "right";
  theme?: "emerald" | "violet" | "amber" | "obsidian";
  onSelect: (value: string) => void;
}

/**
 * Inline searchable option drawer matching EmiFormWizard & Settings Key-Value drawers.
 */
export function InlineSelectorDrawer({
  options,
  selectedValue,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  emptyText,
  badgePlacement = "right",
  theme,
  onSelect,
}: InlineSelectorDrawerProps) {
  const { isSubscriptionTheme, isDocumentTheme } = useWorkspace();
  const resolvedTheme = theme ?? (isDocumentTheme ? "amber" : isSubscriptionTheme ? "violet" : "emerald");
  const isViolet = resolvedTheme === "violet";
  const isAmber = resolvedTheme === "amber";
  const isObsidian = resolvedTheme === "obsidian";

  return (
    <div
      className={cn(
        "-mx-4 sm:-mx-6 border-t animate-dropdown-down",
        isObsidian ? "border-amber-100/80 bg-[#FDFBF7]/80" : "border-slate-100 bg-slate-50/50"
      )}
    >
      <div
        className={cn(
          "px-4 sm:px-6 pt-3 pb-2 border-b",
          isObsidian ? "border-amber-100/80" : "border-slate-100/90"
        )}
      >
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className={cn(
              "w-full h-10 pl-9 pr-9 text-xs sm:text-sm rounded-xl border border-slate-200/90 bg-white focus:outline-none focus:ring-2 placeholder:text-slate-400 font-medium",
              isObsidian
                ? "focus:border-amber-600 focus:ring-amber-500/15 text-[#141210]"
                : isAmber
                ? "focus:border-[#EA580C] focus:ring-orange-500/15 text-[#451A03]"
                : isViolet
                ? "focus:border-[#6D28D9] focus:ring-violet-500/15 text-[#1E1042]"
                : "focus:border-[#0B8F3B] focus:ring-emerald-500/15 text-[#02361B]"
            )}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-2 sm:px-4 space-y-1 max-h-56 overflow-y-auto">
        {options.length > 0 ? (
          options.map((opt) => {
            const isSelected = opt.value === selectedValue;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelect(opt.value)}
                className={cn(
                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left text-xs transition-colors cursor-pointer touch-manipulation",
                  isSelected
                    ? isObsidian
                      ? "bg-amber-50 text-[#141210] font-bold border border-amber-200/80"
                      : isAmber
                      ? "bg-amber-50 text-[#451A03] font-bold border border-amber-200/80"
                      : isViolet
                      ? "bg-violet-50 text-[#1E1042] font-bold border border-violet-200/80"
                      : "bg-emerald-50 text-[#02361B] font-bold border border-emerald-200/80"
                    : "hover:bg-white text-slate-700 font-semibold"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {badgePlacement === "left" && opt.badge && (
                    <span className="text-sm shrink-0">{opt.badge}</span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {badgePlacement === "right" && opt.badge && (
                    <span className="text-[10px] font-medium text-slate-400">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && (
                    <Check
                      className={cn(
                        "w-4 h-4 shrink-0 stroke-[2.5]",
                        isObsidian
                          ? "text-amber-700"
                          : isAmber
                          ? "text-[#EA580C]"
                          : isViolet
                          ? "text-[#6D28D9]"
                          : "text-[#0E6A39]"
                      )}
                    />
                  )}
                </div>
              </button>
            );
          })
        ) : (
          <div className="py-5 text-center text-xs text-slate-400">{emptyText}</div>
        )}
      </div>
    </div>
  );
}
