"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, X } from "lucide-react";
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

interface ThemePalette {
  activeBg: string;
  activeBorder: string;
  btnBg: string;
  btnHover: string;
  ctaClass: string;
  overlayBg: string;
  heading: string;
  muted: string;
  surface: string;
  border: string;
  softBg: string;
  softBorder: string;
  bandBg: string;
  bandBorder: string;
  hoverBorder: string;
  handle: string;
  accentText: string;
  chipBg: string;
  chipBorder: string;
}

const THEME_PALETTES: Record<NonNullable<ReminderTimePickerPanelProps["theme"]>, ThemePalette> = {
  maroon: {
    activeBg: "bg-[#881337]",
    activeBorder: "border-[#881337]",
    btnBg: "bg-[#881337]",
    btnHover: "hover:bg-[#6B0F2B]",
    ctaClass: "btn-gradient-maroon",
    overlayBg: "bg-[#4A0D1D]/45",
    heading: "text-[#4A0D1D]",
    muted: "text-[#8F5A66]",
    surface: "bg-white",
    border: "border-[#F7E5E9]",
    softBg: "bg-[#FDF6F7]",
    softBorder: "border-[#F7E5E9]",
    bandBg: "bg-[#FCEEF1]/85",
    bandBorder: "border-[#ECCBD4]",
    hoverBorder: "hover:border-[#881337]/50",
    handle: "bg-[#DFC8CE]",
    accentText: "text-[#881337]",
    chipBg: "bg-[#FCEEF1]",
    chipBorder: "border-[#ECCBD4]",
  },
  emerald: {
    activeBg: "bg-[#0B8F3B]",
    activeBorder: "border-[#0B8F3B]",
    btnBg: "bg-[#02361B]",
    btnHover: "hover:bg-emerald-900",
    ctaClass: "bg-gradient-to-br from-[#0B8F3B] to-[#02361B]",
    overlayBg: "bg-[#02361B]/45",
    heading: "text-[#02361B]",
    muted: "text-emerald-800/70",
    surface: "bg-white",
    border: "border-emerald-100",
    softBg: "bg-emerald-50/60",
    softBorder: "border-emerald-100",
    bandBg: "bg-emerald-50/90",
    bandBorder: "border-emerald-200",
    hoverBorder: "hover:border-emerald-300",
    handle: "bg-emerald-200",
    accentText: "text-[#0B8F3B]",
    chipBg: "bg-emerald-50",
    chipBorder: "border-emerald-200",
  },
  violet: {
    activeBg: "bg-[#6D28D9]",
    activeBorder: "border-[#6D28D9]",
    btnBg: "bg-[#1E1042]",
    btnHover: "hover:bg-violet-950",
    ctaClass: "bg-gradient-to-br from-[#7C3AED] to-[#1E1042]",
    overlayBg: "bg-[#1E1042]/45",
    heading: "text-[#1E1042]",
    muted: "text-violet-900/65",
    surface: "bg-white",
    border: "border-violet-100",
    softBg: "bg-violet-50/60",
    softBorder: "border-violet-100",
    bandBg: "bg-violet-50/90",
    bandBorder: "border-violet-200",
    hoverBorder: "hover:border-violet-300",
    handle: "bg-violet-200",
    accentText: "text-[#6D28D9]",
    chipBg: "bg-violet-50",
    chipBorder: "border-violet-200",
  },
  amber: {
    activeBg: "bg-[#EA580C]",
    activeBorder: "border-[#EA580C]",
    btnBg: "bg-[#9A3412]",
    btnHover: "hover:bg-[#7C2D12]",
    ctaClass: "bg-gradient-to-br from-[#EA580C] to-[#7C2D12]",
    overlayBg: "bg-[#451A03]/45",
    heading: "text-[#451A03]",
    muted: "text-amber-900/70",
    surface: "bg-white",
    border: "border-amber-100",
    softBg: "bg-amber-50/60",
    softBorder: "border-amber-100",
    bandBg: "bg-amber-50/90",
    bandBorder: "border-amber-200",
    hoverBorder: "hover:border-amber-300",
    handle: "bg-amber-200",
    accentText: "text-[#EA580C]",
    chipBg: "bg-amber-50",
    chipBorder: "border-amber-200",
  },
  obsidian: {
    activeBg: "bg-[#B45309]",
    activeBorder: "border-[#B45309]",
    btnBg: "bg-[#141210]",
    btnHover: "hover:bg-[#292524]",
    ctaClass: "bg-gradient-to-br from-[#292524] to-[#141210]",
    overlayBg: "bg-[#141210]/45",
    heading: "text-[#141210]",
    muted: "text-stone-500",
    surface: "bg-[#FFFEFB]",
    border: "border-[#E6E0D4]",
    softBg: "bg-[#F8F6F1]",
    softBorder: "border-[#E6E0D4]",
    bandBg: "bg-amber-50/80",
    bandBorder: "border-[#D8C7A8]",
    hoverBorder: "hover:border-[#D8D1C4]",
    handle: "bg-stone-300",
    accentText: "text-[#B45309]",
    chipBg: "bg-amber-50",
    chipBorder: "border-[#D8C7A8]",
  },
};

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i); // 0..59
const PERIODS: Array<"AM" | "PM"> = ["AM", "PM"];
const ITEM_HEIGHT = 44;

function parseTo12Hour(hhmm: string): { hour12: number; minute: number; period: "AM" | "PM" } {
  const normalized = normalizeReminderTime(hhmm) || DEFAULT_REMINDER_TIME;
  const [hStr, mStr] = normalized.split(":");
  const h24 = parseInt(hStr, 10);
  const minute = parseInt(mStr, 10);
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function to24HourString(hour12: number, minute: number, period: "AM" | "PM"): string {
  let h24 = hour12 % 12;
  if (period === "PM") h24 += 12;
  return `${String(h24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatPadded12Hour(hhmm: string): string {
  const { hour12, minute, period } = parseTo12Hour(hhmm);
  return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
}

interface WheelColumnProps<T extends string | number> {
  items: T[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  renderLabel: (item: T) => string;
  headingClass: string;
  mutedClass: string;
  ariaLabel: string;
}

function WheelColumn<T extends string | number>({
  items,
  selectedIndex,
  onSelect,
  renderLabel,
  headingClass,
  mutedClass,
  ariaLabel,
}: WheelColumnProps<T>) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef(false);

  // Sync scroll position when opened or changed via click
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || isUserScrollingRef.current) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTo({ top: targetTop, behavior: "smooth" });
    }
  }, [selectedIndex]);

  // Snap immediately on mount without smooth wobble
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = selectedIndex * ITEM_HEIGHT;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    isUserScrollingRef.current = true;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
    if (idx !== selectedIndex) {
      onSelect(idx);
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div
      ref={scrollRef}
      role="listbox"
      aria-label={ariaLabel}
      onScroll={handleScroll}
      className="h-[220px] flex-1 overflow-y-auto snap-y snap-mandatory relative z-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{
        paddingTop: ITEM_HEIGHT * 2,
        paddingBottom: ITEM_HEIGHT * 2,
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 28%, black 72%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 28%, black 72%, transparent 100%)",
      }}
    >
      {items.map((item, idx) => {
        const dist = Math.abs(idx - selectedIndex);
        const isActive = dist === 0;
        return (
          <button
            key={String(item)}
            type="button"
            role="option"
            aria-selected={isActive}
            onClick={() => {
              isUserScrollingRef.current = false;
              onSelect(idx);
              scrollRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
            }}
            className={cn(
              "w-full flex items-center justify-center snap-center select-none cursor-pointer tabular-nums transition-all duration-150",
              isActive
                ? cn("text-[22px] font-black scale-105", headingClass)
                : dist === 1
                ? cn("text-[17px] font-semibold opacity-65", mutedClass)
                : cn("text-[14px] font-medium opacity-35", mutedClass)
            )}
            style={{ height: ITEM_HEIGHT }}
          >
            {renderLabel(item)}
          </button>
        );
      })}
    </div>
  );
}

interface CustomTimeBottomSheetProps {
  open: boolean;
  initialTime: string;
  palette: ThemePalette;
  onClose: () => void;
  onConfirm: (hhmm: string) => void;
}

function CustomTimeBottomSheet({
  open,
  initialTime,
  palette,
  onClose,
  onConfirm,
}: CustomTimeBottomSheetProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const initialParsed = useMemo(() => parseTo12Hour(initialTime), [initialTime]);
  const [hour12, setHour12] = useState(initialParsed.hour12);
  const [minute, setMinute] = useState(initialParsed.minute);
  const [period, setPeriod] = useState<"AM" | "PM">(initialParsed.period);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      const parsed = parseTo12Hour(initialTime);
      setHour12(parsed.hour12);
      setMinute(parsed.minute);
      setPeriod(parsed.period);
      const raf = window.requestAnimationFrame(() => setVisible(true));
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKey);
      return () => {
        window.cancelAnimationFrame(raf);
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", onKey);
      };
    }
    setVisible(false);
  }, [open, initialTime, onClose]);

  if (!mounted || !open) return null;

  const formattedReadout = `${String(hour12).padStart(2, "0")} : ${String(minute).padStart(
    2,
    "0"
  )} ${period}`;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs transition-opacity duration-200",
        palette.overlayBg,
        visible ? "opacity-100" : "opacity-0"
      )}
      role="dialog"
      aria-modal="true"
      aria-label="Custom Reminder Time"
      onClick={onClose}
    >
      {/* Full-width bottom sheet on mobile, centered modal on desktop (exact VehicleShareDownloadModal match) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full sm:max-w-md rounded-t-[26px] sm:rounded-[24px] border border-b-0 sm:border-b shadow-2xl overflow-hidden transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
          palette.surface,
          palette.border,
          visible
            ? "translate-y-0 sm:scale-100"
            : "translate-y-full sm:translate-y-0 sm:scale-95"
        )}
      >
        {/* Header (Matches VehicleShareDownloadModal #FDF6F7 + border-b + circular close button) */}
        <div
          className={cn(
            "px-4 py-3.5 border-b flex items-center justify-between gap-3",
            palette.softBg,
            palette.softBorder
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-10 h-10 rounded-xl bg-white border flex items-center justify-center shrink-0",
                palette.softBorder
              )}
            >
              <Clock className={cn("w-5 h-5", palette.accentText)} strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <h3 className={cn("text-sm font-black truncate", palette.heading)}>
                Custom Reminder Time
              </h3>
              <p className={cn("text-[11px] font-semibold mt-0.5 truncate", palette.muted)}>
                Scroll or tap to choose an exact alert time
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className={cn(
              "w-8 h-8 rounded-full bg-white border flex items-center justify-center shrink-0 cursor-pointer transition-colors",
              palette.softBorder,
              palette.heading,
              palette.hoverBorder
            )}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body (Keep readout & 3-column wheel picker unchanged) */}
        <div className="p-4 space-y-3 bg-white">
          {/* Live Time Readout Pill */}
          <div
            className={cn(
              "rounded-2xl border py-2.5 px-4 flex items-center justify-center gap-2.5",
              palette.softBg,
              palette.softBorder
            )}
          >
            <Clock className={cn("w-4 h-4 shrink-0", palette.accentText)} strokeWidth={2.2} />
            <span
              className={cn(
                "text-[22px] font-black tracking-wide tabular-nums leading-none",
                palette.heading
              )}
            >
              {formattedReadout}
            </span>
          </div>

          {/* 3-Column Wheel Picker */}
          <div
            className={cn(
              "relative rounded-2xl border overflow-hidden flex items-center px-2",
              palette.softBg,
              palette.softBorder
            )}
          >
            {/* Center Selection Highlight Band */}
            <div
              className={cn(
                "pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 h-[44px] rounded-xl border",
                palette.bandBg,
                palette.bandBorder
              )}
            />

            <WheelColumn
              items={HOURS_12}
              selectedIndex={HOURS_12.indexOf(hour12)}
              onSelect={(idx) => setHour12(HOURS_12[idx])}
              renderLabel={(h) => String(h).padStart(2, "0")}
              headingClass={palette.heading}
              mutedClass={palette.muted}
              ariaLabel="Hour"
            />
            <span
              className={cn(
                "relative z-10 text-xl font-black select-none pb-0.5",
                palette.accentText
              )}
            >
              :
            </span>
            <WheelColumn
              items={MINUTES_60}
              selectedIndex={minute}
              onSelect={(idx) => setMinute(MINUTES_60[idx])}
              renderLabel={(m) => String(m).padStart(2, "0")}
              headingClass={palette.heading}
              mutedClass={palette.muted}
              ariaLabel="Minute"
            />
            <div className="w-2 shrink-0" />
            <WheelColumn
              items={PERIODS}
              selectedIndex={PERIODS.indexOf(period)}
              onSelect={(idx) => setPeriod(PERIODS[idx])}
              renderLabel={(p) => p}
              headingClass={palette.heading}
              mutedClass={palette.muted}
              ariaLabel="AM or PM"
            />
          </div>
        </div>

        {/* Footer (Matches VehicleShareDownloadModal #FDF6F7 + border-t + single full-width gradient CTA) */}
        <div
          className={cn(
            "p-4 pt-3 border-t",
            palette.softBg,
            palette.softBorder
          )}
        >
          <button
            type="button"
            onClick={() => onConfirm(to24HourString(hour12, minute, period))}
            className={cn(
              "w-full h-11 rounded-xl text-white text-xs sm:text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]",
              palette.ctaClass
            )}
          >
            <Clock className="w-4 h-4" strokeWidth={2.2} />
            <span>Set Time</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Shared reminder time selector supporting quick presets, a themed slide-up
 * bottom sheet custom time picker, and optional inheritance from the user's
 * global Reminder Settings default.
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
  const palette = THEME_PALETTES[theme];
  const normalizedDefault = normalizeReminderTime(defaultTime) || DEFAULT_REMINDER_TIME;
  const normalizedValue = normalizeReminderTime(value);
  const isUsingDefault = allowUseDefault && !normalizedValue;
  const effectiveTime = isUsingDefault ? normalizedDefault : normalizedValue || normalizedDefault;
  const isCustomSlot =
    !isUsingDefault &&
    Boolean(normalizedValue) &&
    !QUICK_REMINDER_TIMES.some((slot) => slot.value === normalizedValue);

  const [sheetOpen, setSheetOpen] = useState(false);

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
              ? cn(palette.activeBg, "text-white", palette.activeBorder, "shadow-2xs")
              : cn("bg-white", palette.heading, palette.border, palette.hoverBorder)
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
                  ? cn(palette.activeBg, "text-white", palette.activeBorder, "shadow-2xs")
                  : cn("bg-white", palette.heading, palette.border, palette.hoverBorder)
              )}
            >
              {slot.label}
            </button>
          );
        })}
      </div>

      {/* Redesigned Custom Time Trigger Row → opens slide-up themed bottom sheet */}
      <button
        type="button"
        disabled={disabled || isSaving}
        onClick={() => setSheetOpen(true)}
        className={cn(
          "w-full rounded-xl border bg-white px-3 py-2 flex items-center justify-between gap-2.5 transition-colors cursor-pointer active:scale-[0.99] disabled:opacity-50",
          isCustomSlot ? palette.activeBorder : palette.border,
          palette.hoverBorder
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={cn(
              "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0",
              palette.chipBg,
              palette.chipBorder
            )}
          >
            <Clock className={cn("w-4 h-4", palette.accentText)} strokeWidth={2.1} />
          </span>
          <div className="text-left min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={cn("text-[10px] font-bold leading-none", palette.muted)}>
                Custom Time
              </span>
              {isCustomSlot && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-md text-[9px] font-black leading-none border",
                    palette.chipBg,
                    palette.chipBorder,
                    palette.accentText
                  )}
                >
                  Active
                </span>
              )}
            </div>
            <p className={cn("text-[13px] font-black tabular-nums leading-tight mt-0.5", palette.heading)}>
              {formatPadded12Hour(effectiveTime)}
            </p>
          </div>
        </div>

        <span
          className={cn(
            "h-8 px-3 rounded-lg text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 transition-colors",
            palette.btnBg,
            palette.btnHover
          )}
        >
          {isSaving ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Clock className="w-3 h-3" strokeWidth={2.4} />
          )}
          <span>Set Custom</span>
        </span>
      </button>

      <CustomTimeBottomSheet
        open={sheetOpen}
        initialTime={effectiveTime}
        palette={palette}
        onClose={() => setSheetOpen(false)}
        onConfirm={(nextTime) => {
          setSheetOpen(false);
          onSelect(nextTime);
        }}
      />
    </div>
  );
}
