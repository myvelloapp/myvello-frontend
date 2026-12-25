"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Clock, ChevronDown } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

interface TenureInputProps {
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  variant?: "default" | "grouped";
}

const TENURE_PRESETS = [
  { label: "6 Months", months: "6", subtitle: "0.5 yr" },
  { label: "1 Year", months: "12", subtitle: "12 mos" },
  { label: "2 Years", months: "24", subtitle: "24 mos" },
  { label: "3 Years", months: "36", subtitle: "36 mos" },
  { label: "4 Years", months: "48", subtitle: "48 mos" },
  { label: "5 Years", months: "60", subtitle: "60 mos" },
  { label: "7 Years", months: "84", subtitle: "84 mos" },
  { label: "10 Years", months: "120", subtitle: "120 mos" },
  { label: "15 Years", months: "180", subtitle: "180 mos" },
  { label: "20 Years", months: "240", subtitle: "240 mos" },
  { label: "25 Years", months: "300", subtitle: "300 mos" },
  { label: "30 Years", months: "360", subtitle: "360 mos" },
];

export const TenureInput: React.FC<TenureInputProps> = ({
  value,
  onChange,
  hasError = false,
  required = false,
  placeholder = "e.g. 60",
  className,
  variant = "default",
}) => {
  const isGrouped = variant === "grouped";
  const [isOpen, setIsOpen] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [customUnit, setCustomUnit] = useState<"months" | "years">("months");
  const containerRef = useRef<HTMLDivElement>(null);

  const monthsNum = parseInt(value, 10) || 0;

  // Format exact human-readable duration (never round <12 months to inaccurate 0.x yrs)
  const tenureSummaryDisplay = useMemo(() => {
    if (!monthsNum || monthsNum <= 0) return null;
    if (monthsNum < 12) return `${monthsNum} ${monthsNum === 1 ? "mo" : "mos"}`;
    const wholeYears = Math.floor(monthsNum / 12);
    const remainingMonths = monthsNum % 12;
    if (remainingMonths === 0) return `${wholeYears} ${wholeYears === 1 ? "yr" : "yrs"}`;
    return `${wholeYears}y ${remainingMonths}m`;
  }, [monthsNum]);

  // Handle outside click to close popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleSelectPreset = (months: string) => {
    onChange(months);
    setIsOpen(false);
  };

  const handleApplyCustom = () => {
    const parsed = parseFloat(customValue);
    if (!isNaN(parsed) && parsed > 0) {
      const nextMonths =
        customUnit === "months"
          ? Math.min(600, Math.max(1, Math.round(parsed)))
          : Math.min(600, Math.max(1, Math.round(parsed * 12)));
      onChange(String(nextMonths));
      setCustomValue("");
    }
    setIsOpen(false);
  };

  const renderPresetContent = () => (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
        {TENURE_PRESETS.map((item) => {
          const isSelected = value === item.months;
          return (
            <button
              key={item.months}
              type="button"
              onClick={() => handleSelectPreset(item.months)}
              className={cn(
                "px-2.5 py-2 rounded-xl border text-left flex flex-col items-start justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation",
                isSelected
                  ? "bg-[#0B8F3B] text-white border-[#0B8F3B] shadow-2xs"
                  : "bg-white text-[#02361B] border-slate-200 hover:border-emerald-300"
              )}
            >
              <span
                className={cn(
                  "text-xs font-bold leading-tight",
                  isSelected ? "text-white" : "text-[#02361B]"
                )}
              >
                {item.label}
              </span>
              <span
                className={cn(
                  "text-[10px] font-medium leading-tight mt-0.5",
                  isSelected ? "text-emerald-100" : "text-slate-400"
                )}
              >
                {item.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="inline-flex items-center rounded-lg bg-white border border-slate-200 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setCustomUnit("months")}
            className={cn(
              "px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer",
              customUnit === "months"
                ? "bg-[#0B8F3B] text-white"
                : "text-slate-500 hover:text-[#02361B]"
            )}
          >
            Mos
          </button>
          <button
            type="button"
            onClick={() => setCustomUnit("years")}
            className={cn(
              "px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer",
              customUnit === "years"
                ? "bg-[#0B8F3B] text-white"
                : "text-slate-500 hover:text-[#02361B]"
            )}
          >
            Yrs
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode={customUnit === "months" ? "numeric" : "decimal"}
            step={customUnit === "months" ? "1" : "0.5"}
            min={customUnit === "months" ? "1" : "0.5"}
            max={customUnit === "months" ? "600" : "50"}
            placeholder={customUnit === "months" ? "e.g. 3" : "e.g. 2.5"}
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                handleApplyCustom();
              }
            }}
            className="w-20 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-[#02361B] text-center focus:outline-none focus:border-emerald-500 touch-manipulation"
          />
          <button
            type="button"
            onClick={handleApplyCustom}
            className="h-8 px-3 rounded-lg bg-[#025E31] text-white text-[11px] font-bold cursor-pointer active:scale-95 touch-manipulation"
          >
            {customValue.trim() ? "Apply" : "Done"}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      {/* Input Field with Right Embedded Preset Selector */}
      <div className="relative flex items-center">
        {isGrouped && !value && (
          <div className="pointer-events-none absolute inset-y-0 left-4 right-28 flex items-center text-[13.5px] sm:text-sm font-medium text-slate-500 truncate">
            <span className="truncate">{placeholder}</span>
            {required && <span className="text-rose-500 font-bold ml-1">*</span>}
          </div>
        )}
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max="600"
          required={required}
          placeholder={isGrouped ? "" : placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            isGrouped
              ? cn(
                  "w-full h-13 min-h-[52px] text-[15px] sm:text-sm pl-4 pr-28 bg-transparent border-0 font-bold focus:outline-none touch-manipulation",
                  hasError ? "text-rose-900" : "text-[#02361B]"
                )
              : cn(
                  "w-full h-11 sm:h-10 min-h-[44px] sm:min-h-[40px] text-[16px] sm:text-sm pl-3.5 pr-28 rounded-xl border transition-all placeholder:text-slate-400 font-bold shadow-2xs focus:outline-none touch-manipulation",
                  hasError
                    ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50/20 text-rose-900"
                    : "border-slate-200/90 bg-white hover:border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-[#02361B]"
                )
          )}
        />

        {/* Embedded Inside Button for Quick Presets / Years conversion */}
        <div className={cn("absolute top-1/2 -translate-y-1/2", isGrouped ? "right-3.5" : "right-1.5")}>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className={cn(
              "h-8 sm:h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border select-none shadow-2xs active:scale-95 touch-manipulation",
              isOpen
                ? "bg-[#025E31] text-white border-transparent shadow-xs"
                : monthsNum > 0
                ? "bg-emerald-50 hover:bg-emerald-100/90 text-[#0E6A39] border-emerald-200/80"
                : isGrouped
                ? "bg-emerald-50/90 hover:bg-emerald-100 text-[#0E6A39] border-emerald-200/80"
                : "bg-slate-100 hover:bg-slate-200/80 text-slate-600 border-slate-200/60"
            )}
            title="Pick tenure preset or convert years"
          >
            {!isGrouped && (
              <Clock className={cn("w-3 h-3", isOpen ? "text-white" : monthsNum > 0 ? "text-emerald-700" : "text-slate-500")} />
            )}
            <span>{tenureSummaryDisplay ? tenureSummaryDisplay : "Presets"}</span>
            <ChevronDown
              className={cn(
                "w-3 h-3 transition-transform duration-150",
                isOpen && "rotate-180"
              )}
            />
          </button>
        </div>
      </div>

      {/* Tenure Preset Panel: Inline inside grouped card (matches Step 3 Due Day), or floating popover in default inputs */}
      {isOpen &&
        (isGrouped ? (
          <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-100 bg-slate-50/60 space-y-2.5 animate-in fade-in duration-150">
            {renderPresetContent()}
          </div>
        ) : (
          <div className="absolute right-0 top-full mt-1.5 w-[min(calc(100vw-2.5rem),20rem)] sm:w-80 bg-slate-50/95 backdrop-blur-xs rounded-2xl border border-emerald-100/90 shadow-[0_12px_28px_-6px_rgba(2,54,27,0.14)] p-3.5 space-y-2.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
            {renderPresetContent()}
          </div>
        ))}
    </div>
  );
};
