"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FancySelectOption {
  value: string;
  label: string;
  hint?: string;
  dotColor?: string;
}

interface FancySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: FancySelectOption[];
  icon?: React.ReactNode;
  prefix?: string;
  className?: string;
  menuAlign?: "left" | "right";
}

export function FancySelect({
  value,
  onChange,
  options,
  icon,
  prefix,
  className,
  menuAlign = "right",
}: FancySelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "h-10 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap",
          open
            ? "bg-white border-[#B45309] ring-2 ring-amber-500/15 text-[#141210]"
            : "bg-[#FAF8F4] hover:bg-white border-[#E7E5E0] hover:border-stone-300 text-[#141210]"
        )}
      >
        {icon && <span className="text-stone-500 shrink-0">{icon}</span>}
        {selected?.dotColor && (
          <span className={cn("w-2 h-2 rounded-full shrink-0", selected.dotColor)} />
        )}
        <span className="truncate">
          {prefix ? <span className="text-stone-400 font-semibold mr-1">{prefix}</span> : null}
          {selected?.label}
        </span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-stone-400 shrink-0 transition-transform duration-150",
            open && "rotate-180 text-[#B45309]"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            "absolute top-[calc(100%+6px)] z-40 min-w-[190px] rounded-2xl bg-white border border-[#E7E5E0] shadow-[0_14px_38px_-10px_rgba(20,18,16,0.18)] p-1.5",
            menuAlign === "right" ? "right-0" : "left-0"
          )}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer",
                  active
                    ? "bg-amber-50/90 text-[#141210] font-extrabold"
                    : "text-stone-600 hover:bg-[#FAF8F4] hover:text-[#141210] font-semibold"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {opt.dotColor && (
                    <span className={cn("w-2 h-2 rounded-full shrink-0", opt.dotColor)} />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.hint && (
                      <span className="block text-[10px] font-medium text-stone-400 truncate">
                        {opt.hint}
                      </span>
                    )}
                  </span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-[#B45309] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
