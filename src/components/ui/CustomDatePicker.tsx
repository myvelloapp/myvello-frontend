"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
} from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

interface CustomDatePickerProps {
  value: string; // ISO date string "YYYY-MM-DD"
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  labelBadge?: React.ReactNode;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  hasError?: boolean;
  variant?: "default" | "grouped";
  theme?: "emerald" | "violet" | "amber" | "maroon";
  layout?: "default" | "stacked";
  align?: "left" | "right";
  alignIconToAction?: boolean;
  triggerClassName?: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  placeholder = "Select date...",
  label,
  labelBadge,
  minDate: _minDate,
  maxDate: _maxDate,
  disabled = false,
  required = false,
  className,
  hasError = false,
  variant = "default",
  theme = "emerald",
  layout = "default",
  align = "left",
  alignIconToAction = false,
  triggerClassName,
}) => {
  const isGrouped = variant === "grouped";
  const isViolet = theme === "violet";
  const isAmber = theme === "amber";
  const isMaroon = theme === "maroon";
  const [isOpen, setIsOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Initialize view month/year from current value or today
  const initialDate = useMemo(() => {
    if (value) {
      const parts = value.split("-");
      if (parts.length === 3) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      }
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState<number>(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialDate.getMonth()); // 0-indexed

  // When value prop updates, sync view
  useEffect(() => {
    if (value) {
      const parts = value.split("-");
      if (parts.length === 3) {
        setViewYear(parseInt(parts[0], 10));
        setViewMonth(parseInt(parts[1], 10) - 1);
      }
    }
  }, [value]);

  // Handle outside click (including portal popover)
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (containerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      return () => document.removeEventListener("mousedown", handleOutsideClick);
    }
  }, [isOpen]);

  // Compute floating portal position relative to trigger button (always on top, never clipped)
  const updatePopoverPosition = useCallback(() => {
    if (isGrouped || !containerRef.current || typeof window === "undefined") return;
    const rect = containerRef.current.getBoundingClientRect();
    const menuW = Math.min(window.innerWidth - 24, 288);
    const estH = 310;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < estH && spaceAbove > spaceBelow;

    const rawLeft = align === "right" ? rect.right - menuW : rect.left;
    const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, rawLeft));

    setPopoverStyle(
      openUp
        ? {
            position: "fixed",
            width: menuW,
            left,
            bottom: Math.max(12, window.innerHeight - rect.top + 6),
          }
        : {
            position: "fixed",
            width: menuW,
            left,
            top: Math.max(12, rect.bottom + 6),
          }
    );
  }, [isGrouped, align]);

  useEffect(() => {
    if (!isOpen || isGrouped) {
      setPopoverStyle(null);
      return;
    }
    updatePopoverPosition();
    window.addEventListener("scroll", updatePopoverPosition, true);
    window.addEventListener("resize", updatePopoverPosition);
    return () => {
      window.removeEventListener("scroll", updatePopoverPosition, true);
      window.removeEventListener("resize", updatePopoverPosition);
    };
  }, [isOpen, isGrouped, updatePopoverPosition]);

  // Navigate months
  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Quick Jump Today
  const handleToday = () => {
    const today = new Date();
    const str = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    onChange(str);
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
  };

  // Format date for button display: "09 Dec 2026" (grouped) or "08 Nov, 2026"
  const formattedDisplay = useMemo(() => {
    if (!value) return "";
    const parts = value.split("-");
    if (parts.length !== 3) return value;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const dateObj = new Date(y, m, d);
    if (isNaN(dateObj.getTime())) return value;
    return dateObj.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, [value]);

  // Calendar Days Computation
  const calendarCells = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 (Sun) to 6 (Sat)
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      day: number;
      monthOffset: number; // -1 prev, 0 current, 1 next
      dateStr: string;
      isToday: boolean;
      isSelected: boolean;
    }[] = [];

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    // Fill leading days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevM = viewMonth === 0 ? 12 : viewMonth;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        day: d,
        monthOffset: -1,
        dateStr,
        isToday: dateStr === todayStr,
        isSelected: dateStr === value,
      });
    }

    // Fill current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        day: d,
        monthOffset: 0,
        dateStr,
        isToday: dateStr === todayStr,
        isSelected: dateStr === value,
      });
    }

    // Fill trailing days to complete rows (multiples of 7)
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 1 : viewMonth + 2;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${nextY}-${String(nextM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        day: d,
        monthOffset: 1,
        dateStr,
        isToday: dateStr === todayStr,
        isSelected: dateStr === value,
      });
    }

    return cells;
  }, [viewYear, viewMonth, value]);

  const handleSelectDay = (dateStr: string) => {
    onChange(dateStr);
    setIsOpen(false);
  };

  const renderCalendarContent = () => (
    <>
      {/* Month / Year Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevMonth}
          className={cn(
            "w-8 h-8 rounded-lg bg-white border flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
            isMaroon
              ? "border-[#F5D5DC] text-[#6B0F2B] hover:bg-[#FCEEF1] hover:border-[#881337]/40 hover:text-[#4A0D1D]"
              : isViolet
              ? "border-slate-200/80 text-slate-600 hover:border-violet-300 hover:text-[#1E1042]"
              : isAmber
              ? "border-slate-200/80 text-slate-600 hover:border-amber-300 hover:text-[#451A03]"
              : "border-slate-200/80 text-slate-600 hover:border-emerald-300 hover:text-[#02361B]"
          )}
          title="Previous Month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          className={cn(
            "text-xs font-black tracking-tight",
            isViolet
              ? "text-[#1E1042]"
              : isAmber
              ? "text-[#451A03]"
              : isMaroon
              ? "text-[#4A0D1D]"
              : "text-[#02361B]"
          )}
        >
          {MONTH_NAMES[viewMonth]} {viewYear}
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className={cn(
            "w-8 h-8 rounded-lg bg-white border flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
            isMaroon
              ? "border-[#F5D5DC] text-[#6B0F2B] hover:bg-[#FCEEF1] hover:border-[#881337]/40 hover:text-[#4A0D1D]"
              : isViolet
              ? "border-slate-200/80 text-slate-600 hover:border-violet-300 hover:text-[#1E1042]"
              : isAmber
              ? "border-slate-200/80 text-slate-600 hover:border-amber-300 hover:text-[#451A03]"
              : "border-slate-200/80 text-slate-600 hover:border-emerald-300 hover:text-[#02361B]"
          )}
          title="Next Month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span
            key={w}
            className={cn(
              "text-[10px] font-bold uppercase py-0.5",
              isMaroon ? "text-[#8F5A66]" : "text-slate-400"
            )}
          >
            {w}
          </span>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 text-xs">
        {calendarCells.map((cell) => {
          const isCurrentMonth = cell.monthOffset === 0;

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => handleSelectDay(cell.dateStr)}
              className={cn(
                "h-9 sm:h-8 w-full rounded-xl flex items-center justify-center text-xs font-semibold border transition-colors cursor-pointer active:scale-95 touch-manipulation",
                cell.isSelected
                  ? isViolet
                    ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                    : isAmber
                    ? "bg-[#EA580C] text-white border-[#EA580C] font-bold shadow-2xs"
                    : isMaroon
                    ? "bg-gradient-to-br from-[#9F1239] to-[#6B0F2B] text-white border-[#881337] font-black shadow-xs"
                    : "bg-[#0B8F3B] text-white border-[#0B8F3B] font-bold shadow-2xs"
                  : isCurrentMonth
                  ? cell.isToday
                    ? isViolet
                      ? "bg-violet-50 text-[#5B21B6] font-black border-violet-200/90"
                      : isAmber
                      ? "bg-amber-50 text-[#C2410C] font-black border-amber-200/90"
                      : isMaroon
                      ? "bg-[#FCEEF1] text-[#881337] font-black border-[#E5A4B4]"
                      : "bg-emerald-50 text-[#0E6A39] font-black border-emerald-200/90"
                    : isViolet
                    ? "bg-white text-[#1E1042] border-slate-200/60 hover:border-violet-300 hover:bg-violet-50/40"
                    : isAmber
                    ? "bg-white text-[#451A03] border-slate-200/60 hover:border-amber-300 hover:bg-amber-50/40"
                    : isMaroon
                    ? "bg-white text-[#4A0D1D] border-[#F5D5DC] hover:border-[#881337]/45 hover:bg-[#FCEEF1]/70"
                    : "bg-white text-[#02361B] border-slate-200/60 hover:border-emerald-300 hover:bg-emerald-50/40"
                  : isMaroon
                  ? "bg-transparent border-transparent text-[#8F5A66]/40 hover:text-[#6B0F2B]"
                  : "bg-transparent border-transparent text-slate-300 hover:text-slate-500"
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Quick Footer Row */}
      <div
        className={cn(
          "pt-2 border-t flex items-center justify-between text-[11px]",
          isMaroon ? "border-[#F5D5DC]" : "border-slate-100/90"
        )}
      >
        <button
          type="button"
          onClick={() => {
            onChange("");
            setIsOpen(false);
          }}
          className={cn(
            "font-semibold cursor-pointer py-1 px-2 rounded-lg active:scale-95 touch-manipulation transition-colors",
            isMaroon
              ? "text-[#8F5A66] hover:text-[#4A0D1D] hover:bg-[#FCEEF1]"
              : "text-slate-500 hover:text-slate-800"
          )}
        >
          Clear
        </button>

        <button
          type="button"
          onClick={handleToday}
          className={cn(
            "h-7 px-3 rounded-lg text-white text-[11px] font-bold cursor-pointer active:scale-95 touch-manipulation transition-opacity hover:opacity-95",
            isViolet
              ? "bg-[#5B21B6]"
              : isAmber
              ? "bg-[#C2410C]"
              : isMaroon
              ? "bg-gradient-to-r from-[#9F1239] to-[#6B0F2B] shadow-2xs"
              : "bg-[#025E31]"
          )}
        >
          Today
        </button>
      </div>
    </>
  );

  return (
    <div ref={containerRef} className={cn("relative inline-block w-full text-left", className)}>
      {/* Trigger Button Input */}
      {isGrouped && (isMaroon || layout === "stacked") ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
          className={cn(
            "w-full px-4 py-2 min-h-[54px] flex items-center justify-between gap-2 transition-colors select-none cursor-pointer touch-manipulation",
            hasError
              ? "bg-rose-50/20"
              : isOpen
              ? isMaroon
                ? "bg-[#FCEEF1]/55"
                : isAmber
                ? "bg-amber-50/35"
                : isViolet
                ? "bg-violet-50/35"
                : "bg-emerald-50/25"
              : isMaroon
              ? "hover:bg-[#FDF6F7]"
              : isAmber
              ? "hover:bg-[#FFFBF2]"
              : isViolet
              ? "hover:bg-[#FAF8FF]"
              : "hover:bg-slate-50/50",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <div className="flex-1 min-w-0">
            <span
              className={cn(
                "text-[10.5px] font-bold flex items-center gap-1.5 leading-none mb-1 truncate",
                isMaroon
                  ? "text-[#8F5A66]"
                  : isAmber
                  ? "text-[#9A6B4C]"
                  : isViolet
                  ? "text-[#7B6B9B]"
                  : "text-slate-400"
              )}
            >
              <span className="truncate">
                {label || placeholder}
                {required && <span className="text-rose-500 font-bold ml-0.5">*</span>}
              </span>
              {labelBadge}
            </span>
            {value ? (
              <span
                className={cn(
                  "text-[14px] sm:text-sm font-bold block leading-snug",
                  isMaroon
                    ? "text-[#4A0D1D]"
                    : isAmber
                    ? "text-[#451A03]"
                    : isViolet
                    ? "text-[#1E1042]"
                    : "text-[#02361B]"
                )}
              >
                {formattedDisplay}
              </span>
            ) : (
              <span
                className={cn(
                  "text-[14px] sm:text-sm font-medium block leading-snug",
                  isMaroon
                    ? "text-[#8F5A66]/60"
                    : isAmber
                    ? "text-[#9A6B4C]/60"
                    : isViolet
                    ? "text-[#7B6B9B]/65"
                    : "text-slate-400"
                )}
              >
                {placeholder}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {value && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className={cn(
                  "p-1 rounded-md transition-colors cursor-pointer",
                  isMaroon
                    ? "hover:bg-[#FCEEF1] text-[#8F5A66] hover:text-[#4A0D1D]"
                    : isAmber
                    ? "hover:bg-[#FFF3DC] text-[#9A6B4C] hover:text-[#451A03]"
                    : isViolet
                    ? "hover:bg-[#F3EEFF] text-[#7B6B9B] hover:text-[#1E1042]"
                    : "hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                )}
                title="Clear date"
                aria-label="Clear date"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <span
              className={cn(
                "flex items-center justify-center shrink-0",
                alignIconToAction && "w-8 h-8"
              )}
            >
              <CalendarIcon
                className={cn(
                  "w-4 h-4 transition-colors",
                  isOpen || value
                    ? isMaroon
                      ? "text-[#881337]"
                      : isAmber
                      ? "text-[#EA580C]"
                      : isViolet
                      ? "text-[#6D28D9]"
                      : "text-emerald-700"
                    : isMaroon
                    ? "text-[#8F5A66]/65"
                    : isAmber
                    ? "text-[#9A6B4C]/70"
                    : isViolet
                    ? "text-[#7B6B9B]/75"
                    : "text-slate-400"
                )}
              />
            </span>
          </div>
        </div>
      ) : isGrouped ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
          className={cn(
            "w-full h-13 min-h-[52px] px-4 flex items-center justify-between gap-2 transition-colors select-none cursor-pointer touch-manipulation",
            hasError
              ? "bg-rose-50/20"
              : isOpen
              ? isViolet
                ? "bg-violet-50/35"
                : isAmber
                ? "bg-amber-50/35"
                : isMaroon
                ? "bg-[#FCEEF1]/60"
                : "bg-emerald-50/25"
              : isMaroon
              ? "hover:bg-[#FDF6F7]"
              : isAmber
              ? "hover:bg-[#FFFBF2]"
              : isViolet
              ? "hover:bg-[#FAF8FF]"
              : "hover:bg-slate-50/50",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-6 h-6 rounded-md border flex items-center justify-center shrink-0",
                isViolet
                  ? "bg-violet-50 border-violet-200/70 text-[#5B21B6]"
                  : isAmber
                  ? "bg-amber-50 border-amber-200/80 text-[#9A3412]"
                  : isMaroon
                  ? "bg-[#FCEEF1] border-[#F5D5DC] text-[#881337]"
                  : "bg-emerald-50 border-emerald-200/70 text-[#02361B]"
              )}
            >
              <CalendarIcon
                className={cn(
                  "w-3.5 h-3.5",
                  isViolet
                    ? "text-[#6D28D9]"
                    : isAmber
                    ? "text-[#EA580C]"
                    : isMaroon
                    ? "text-[#881337]"
                    : "text-emerald-700"
                )}
              />
            </div>
            <span
              className={cn(
                "text-[13px] sm:text-sm truncate",
                isMaroon
                  ? "font-semibold text-[#6B0F2B]"
                  : isAmber
                  ? "font-semibold text-[#7C2D12]"
                  : isViolet
                  ? "font-semibold text-[#4C3A73]"
                  : "font-medium text-slate-500"
              )}
            >
              {label || placeholder}
              {required && <span className="text-rose-500 font-bold ml-1">*</span>}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {value ? (
              <span
                className={cn(
                  "text-[14px] sm:text-sm font-black tracking-tight",
                  isViolet
                    ? "text-[#1E1042]"
                    : isAmber
                    ? "text-[#451A03]"
                    : isMaroon
                    ? "text-[#4A0D1D]"
                    : "text-[#02361B]"
                )}
              >
                {formattedDisplay}
              </span>
            ) : (
              <span
                className={cn(
                  "text-xs font-medium",
                  isMaroon
                    ? "text-[#8F5A66]/65"
                    : isAmber
                    ? "text-[#9A6B4C]/65"
                    : isViolet
                    ? "text-[#7B6B9B]/70"
                    : "text-slate-400"
                )}
              >
                {placeholder}
              </span>
            )}
            {value && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className={cn(
                  "p-1 rounded-md transition-colors cursor-pointer",
                  isMaroon
                    ? "hover:bg-[#FCEEF1] text-[#8F5A66] hover:text-[#4A0D1D]"
                    : isAmber
                    ? "hover:bg-[#FFF3DC] text-[#9A6B4C] hover:text-[#451A03]"
                    : isViolet
                    ? "hover:bg-[#F3EEFF] text-[#7B6B9B] hover:text-[#1E1042]"
                    : "hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                )}
                title="Clear date"
                aria-label="Clear date"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            "w-full h-11 sm:h-10 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border text-[16px] sm:text-sm font-semibold flex items-center justify-between transition-all select-none cursor-pointer group shadow-2xs active:scale-[0.99] touch-manipulation",
            hasError
              ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50/20 text-rose-900"
              : isOpen
              ? isViolet
                ? "bg-white border-violet-500 ring-2 ring-violet-500/20 text-[#1E1042]"
                : isAmber
                ? "bg-white border-orange-500 ring-2 ring-orange-500/20 text-[#451A03]"
                : isMaroon
                ? "bg-white border-[#881337] ring-2 ring-[#881337]/20 text-[#4A0D1D]"
                : "bg-white border-emerald-500 ring-2 ring-emerald-500/20 text-[#02361B]"
              : isViolet
              ? "bg-white hover:bg-violet-50/20 border-slate-200/90 text-[#1E1042] hover:border-violet-300"
              : isAmber
              ? "bg-white hover:bg-amber-50/30 border-slate-200/90 text-[#451A03] hover:border-amber-300"
              : isMaroon
              ? "bg-white hover:bg-[#FCEEF1]/40 border-[#F5D5DC] text-[#4A0D1D] hover:border-[#881337]/40"
              : "bg-white hover:bg-emerald-50/20 border-slate-200/90 text-[#02361B] hover:border-emerald-300",
            disabled && "opacity-50 cursor-not-allowed bg-slate-50",
            triggerClassName
          )}
        >
          <div className="flex items-center gap-2 truncate">
            <CalendarIcon
              className={cn(
                "w-4 h-4 sm:w-3.5 sm:h-3.5 transition-colors shrink-0",
                isOpen || value
                  ? isViolet
                    ? "text-[#6D28D9]"
                    : isAmber
                    ? "text-[#EA580C]"
                    : isMaroon
                    ? "text-[#881337]"
                    : "text-emerald-700"
                  : isViolet
                  ? "text-slate-400 group-hover:text-violet-600"
                  : isAmber
                  ? "text-slate-400 group-hover:text-orange-500"
                  : isMaroon
                  ? "text-slate-400 group-hover:text-[#881337]"
                  : "text-slate-400 group-hover:text-emerald-600"
              )}
            />
            {value ? (
              <span className="font-bold text-slate-900 tracking-tight">{formattedDisplay}</span>
            ) : (
              <span className="text-slate-400 font-normal">{placeholder}</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {value && !disabled && (
              <span
                onClick={handleClear}
                className="p-1.5 sm:p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center active:scale-95 touch-manipulation"
                title="Clear date"
              >
                <X className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </button>
      )}

      {/* Calendar Drawer: Inline inside grouped card (matches Due Day / Tenure / Reminder drawers), or floating portal always on top */}
      {isOpen &&
        (isGrouped ? (
          <div
            className={cn(
              "px-4 pb-3.5 pt-2.5 border-t space-y-2.5 animate-dropdown-down",
              isMaroon
                ? "border-[#F5D5DC] bg-[#FDF6F7]"
                : isAmber
                ? "border-amber-200/75 bg-[#FFFDF8]"
                : isViolet
                ? "border-violet-200/75 bg-[#FAF8FF]"
                : "border-emerald-100/80 bg-[#F7FCF9]"
            )}
          >
            {renderCalendarContent()}
          </div>
        ) : (
          popoverStyle &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={popoverRef}
              style={popoverStyle}
              className={cn(
                "z-[9999] rounded-2xl border p-3.5 space-y-2.5 animate-in fade-in zoom-in-95 duration-150",
                isMaroon
                  ? "bg-[#FDF6F7] border-[#F5D5DC] shadow-[0_14px_34px_-8px_rgba(74,13,29,0.22)]"
                  : isAmber
                  ? "bg-[#FFFDF8] border-amber-200/90 shadow-[0_14px_34px_-8px_rgba(120,53,15,0.22)]"
                  : isViolet
                  ? "bg-[#FAF8FF] border-violet-200/90 shadow-[0_14px_34px_-8px_rgba(46,16,101,0.22)]"
                  : "bg-[#F7FCF9] border-emerald-200/90 shadow-[0_14px_34px_-8px_rgba(2,54,27,0.18)]"
              )}
            >
              {renderCalendarContent()}
            </div>,
            document.body
          )
        ))}
    </div>
  );
};
