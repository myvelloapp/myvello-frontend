"use client";

import React, { useState } from "react";
import { Loader2 } from "@/components/icons/SolarIcons";
import {
  DEFAULT_REMINDER_TIME,
  QUICK_REMINDER_TIMES,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { cn } from "@/lib/utils";

interface ReminderTimePickerPanelProps {
  /** Current custom HH:MM value, or null when inheriting the Reminder Settings default. */
  value: string | null;
  /** Default time from Reminder Settings (used when allowUseDefault is true). */
  defaultTime?: string;
  /** Whether to show the "Use Reminder Settings Default" button above presets. */
  allowUseDefault?: boolean;
  /** Optional busy/disabled state while an async save is running. */
  disabled?: boolean;
  isSaving?: boolean;
  onSelect: (nextTime: string | null) => void;
  theme?: "emerald" | "violet" | "amber" | "maroon" | "obsidian";
  className?: string;
}

/**
 * Shared reminder time selector supporting quick presets, custom HH:MM entry,
 * and optional inheritance from the user's global Reminder Settings default.
 */
export function ReminderTimePickerPanel({
  value,
  defaultTime = DEFAULT_REMINDER_TIME,
  allowUseDefault = false,
  disabled = false,
  isSaving = false,
  onSelect,
  theme = "emerald",
  className,
}: ReminderTimePickerPanelProps) {
  const isViolet = theme === "violet";
  const isAmber = theme === "amber";
  const isMaroon = theme === "maroon";
  const isObsidian = theme === "obsidian";
  const normalizedDefault = normalizeReminderTime(defaultTime) || DEFAULT_REMINDER_TIME;
  const normalizedValue = normalizeReminderTime(value);
  const isUsingDefault = allowUseDefault && !normalizedValue;

  const [customDraft, setCustomDraft] = useState<string>(
    () => normalizedValue || normalizedDefault
  );

  return (
    <div className={cn("space-y-2.5", className)}>
      {allowUseDefault && (
        <button
          type="button"
          disabled={disabled || isSaving}
          onClick={() => onSelect(null)}
          className={cn(
            "w-full px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50",
            isUsingDefault
              ? isObsidian
                ? "bg-[#B45309] text-white border-[#B45309] shadow-2xs"
                : isViolet
                ? "bg-[#6D28D9] text-white border-[#6D28D9] shadow-2xs"
                : isAmber
                ? "bg-[#EA580C] text-white border-[#EA580C] shadow-2xs"
                : isMaroon
                ? "bg-[#881337] text-white border-[#881337] shadow-2xs"
                : "bg-[#0B8F3B] text-white border-[#0B8F3B] shadow-2xs"
              : isObsidian
              ? "bg-white text-[#141210] border-slate-200 hover:border-[#D8D1C4]"
              : isViolet
              ? "bg-white text-[#1E1042] border-slate-200 hover:border-violet-300"
              : isAmber
              ? "bg-white text-[#451A03] border-slate-200 hover:border-amber-300"
              : isMaroon
              ? "bg-white text-[#4A0D1D] border-[#F5D5DC] hover:border-[#881337]/50"
              : "bg-white text-[#02361B] border-slate-200 hover:border-emerald-300"
          )}
        >
          <span>Use Reminder Settings Default</span>
          <span className="font-extrabold">
            {formatReminderTimeDisplay(normalizedDefault)}
          </span>
        </button>
      )}

      <div className="grid grid-cols-4 gap-1.5">
        {QUICK_REMINDER_TIMES.map((slot) => {
          const isActive = !isUsingDefault && normalizedValue === slot.value;
          return (
            <button
              key={slot.value}
              type="button"
              disabled={disabled || isSaving}
              onClick={() => onSelect(slot.value)}
              className={cn(
                "h-8 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer active:scale-95 touch-manipulation disabled:opacity-50",
                isActive
                  ? isObsidian
                    ? "bg-[#B45309] text-white border-[#B45309] shadow-2xs"
                    : isViolet
                    ? "bg-[#6D28D9] text-white border-[#6D28D9] shadow-2xs"
                    : isAmber
                    ? "bg-[#EA580C] text-white border-[#EA580C] shadow-2xs"
                    : isMaroon
                    ? "bg-[#881337] text-white border-[#881337] shadow-2xs"
                    : "bg-[#0B8F3B] text-white border-[#0B8F3B] shadow-2xs"
                  : isObsidian
                  ? "bg-white text-[#141210] border-slate-200 hover:border-[#D8D1C4]"
                  : isViolet
                  ? "bg-white text-[#1E1042] border-slate-200 hover:border-violet-300"
                  : isAmber
                  ? "bg-white text-[#451A03] border-slate-200 hover:border-amber-300"
                  : isMaroon
                  ? "bg-white text-[#4A0D1D] border-[#F5D5DC] hover:border-[#881337]/50"
                  : "bg-white text-[#02361B] border-slate-200 hover:border-emerald-300"
              )}
            >
              {slot.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <input
          type="time"
          aria-label="Custom reminder time"
          value={customDraft}
          disabled={disabled || isSaving}
          onChange={(e) => setCustomDraft(e.target.value)}
          className={cn(
            "h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-bold focus:outline-none disabled:opacity-50",
            isObsidian
              ? "text-[#141210] focus:border-[#B45309]"
              : isViolet
              ? "text-[#1E1042] focus:border-[#6D28D9]"
              : isAmber
              ? "text-[#451A03] focus:border-[#EA580C]"
              : isMaroon
              ? "text-[#4A0D1D] focus:border-[#881337]"
              : "text-[#02361B] focus:border-[#0B8F3B]"
          )}
        />
        <button
          type="button"
          disabled={disabled || isSaving || !normalizeReminderTime(customDraft)}
          onClick={() => {
            const clean = normalizeReminderTime(customDraft);
            if (clean) onSelect(clean);
          }}
          className={cn(
            "h-8 px-3 rounded-lg text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 inline-flex items-center gap-1",
            isObsidian
              ? "bg-[#141210] hover:bg-[#292524]"
              : isViolet
              ? "bg-[#1E1042] hover:bg-violet-950"
              : isAmber
              ? "bg-[#9A3412] hover:bg-[#7C2D12]"
              : isMaroon
              ? "bg-[#881337] hover:bg-[#6B0F2B]"
              : "bg-[#02361B] hover:bg-emerald-900"
          )}
        >
          {isSaving && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>Set Custom</span>
        </button>
      </div>
    </div>
  );
}
