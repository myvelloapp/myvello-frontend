"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(val: string): Date | null {
  if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return null;
  const [y, m, d] = val.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplayDate(val: string): string {
  const d = parseIsoDate(val);
  if (!d) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  align?: "left" | "right";
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "Select date",
  min,
  max,
  align = "left",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const initialDate = parseIsoDate(value) || new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const target = parseIsoDate(value) || new Date();
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());

    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, value]);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    const out: Array<{ iso: string; day: number; outside: boolean }> = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrev - i);
      out.push({ iso: toIsoDate(d), day: d.getDate(), outside: true });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      out.push({ iso: toIsoDate(d), day, outside: false });
    }
    while (out.length < 42) {
      const nextDay = out.length - (firstDay + daysInMonth) + 1;
      const d = new Date(viewYear, viewMonth + 1, nextDay);
      out.push({ iso: toIsoDate(d), day: d.getDate(), outside: true });
    }
    return out;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isDisabled = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  return (
    <div ref={rootRef} className="relative inline-flex items-center gap-1.5">
      {label && (
        <span className="text-[11px] font-semibold text-stone-500">{label}</span>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "h-9 min-w-[144px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-between gap-2 transition-all cursor-pointer",
          open
            ? "bg-white border-[#B45309] ring-2 ring-amber-500/15 text-[#141210]"
            : "bg-white hover:border-stone-300 border-[#E7E5E0] text-[#141210]"
        )}
      >
        <span className={cn("truncate", !value && "text-stone-400 font-semibold")}>
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="p-0.5 rounded-md text-stone-400 hover:text-[#141210] hover:bg-stone-100"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <CalendarDays className={cn("w-3.5 h-3.5", open ? "text-[#B45309]" : "text-stone-400")} />
        </span>
      </button>

      {open && (
        <div
          className={cn(
            "absolute top-[calc(100%+8px)] z-50 w-[276px] rounded-2xl bg-white border border-[#E7E5E0] shadow-[0_18px_44px_-12px_rgba(20,18,16,0.22)] p-3.5 select-none",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-[#141210] tracking-tight pl-1">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="w-7 h-7 rounded-lg hover:bg-[#FAF8F4] border border-transparent hover:border-[#E7E5E0] flex items-center justify-center text-stone-600 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="w-7 h-7 rounded-lg hover:bg-[#FAF8F4] border border-transparent hover:border-[#E7E5E0] flex items-center justify-center text-stone-600 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="h-7 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider text-stone-400"
              >
                {w}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {cells.map((cell) => {
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              const disabled = isDisabled(cell.iso);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={cn(
                    "h-8 w-8 mx-auto rounded-lg text-[11.5px] font-bold flex items-center justify-center transition-all tabular-nums",
                    disabled
                      ? "text-stone-200 cursor-not-allowed"
                      : selected
                      ? "bg-[#141210] text-white shadow-sm cursor-pointer"
                      : isToday
                      ? "bg-amber-50 text-[#B45309] border border-amber-200 hover:bg-amber-100 cursor-pointer"
                      : cell.outside
                      ? "text-stone-300 hover:bg-[#FAF8F4] hover:text-stone-600 cursor-pointer"
                      : "text-[#141210] hover:bg-[#FAF8F4] cursor-pointer"
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer Actions */}
          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-stone-500 hover:text-[#141210] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={isDisabled(todayIso)}
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#B45309] bg-amber-50 hover:bg-amber-100 border border-amber-200/80 transition-colors cursor-pointer disabled:opacity-40"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
