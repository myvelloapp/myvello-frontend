"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CountryDialOption {
  iso: string;
  name: string;
  dial: string;
  flag: string;
  currency: string;
  minDigits: number;
  maxDigits: number;
  example: string;
}

export const COUNTRY_DIAL_CODES: CountryDialOption[] = [
  { iso: "IN", name: "India", dial: "+91", flag: "🇮🇳", currency: "INR", minDigits: 10, maxDigits: 10, example: "9876543210" },
  { iso: "AE", name: "UAE", dial: "+971", flag: "🇦🇪", currency: "AED", minDigits: 9, maxDigits: 9, example: "501234567" },
  { iso: "SA", name: "Saudi Arabia", dial: "+966", flag: "🇸🇦", currency: "SAR", minDigits: 9, maxDigits: 9, example: "501234567" },
  { iso: "QA", name: "Qatar", dial: "+974", flag: "🇶🇦", currency: "QAR", minDigits: 8, maxDigits: 8, example: "33123456" },
  { iso: "KW", name: "Kuwait", dial: "+965", flag: "🇰🇼", currency: "KWD", minDigits: 8, maxDigits: 8, example: "50123456" },
  { iso: "OM", name: "Oman", dial: "+968", flag: "🇴🇲", currency: "OMR", minDigits: 8, maxDigits: 8, example: "91234567" },
  { iso: "BH", name: "Bahrain", dial: "+973", flag: "🇧🇭", currency: "BHD", minDigits: 8, maxDigits: 8, example: "36123456" },
  { iso: "US", name: "United States", dial: "+1", flag: "🇺🇸", currency: "USD", minDigits: 10, maxDigits: 10, example: "4155550199" },
  { iso: "CA", name: "Canada", dial: "+1", flag: "🇨🇦", currency: "CAD", minDigits: 10, maxDigits: 10, example: "4165550199" },
  { iso: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧", currency: "GBP", minDigits: 10, maxDigits: 10, example: "7700900123" },
  { iso: "AU", name: "Australia", dial: "+61", flag: "🇦🇺", currency: "AUD", minDigits: 9, maxDigits: 9, example: "412345678" },
  { iso: "SG", name: "Singapore", dial: "+65", flag: "🇸🇬", currency: "SGD", minDigits: 8, maxDigits: 8, example: "81234567" },
  { iso: "MY", name: "Malaysia", dial: "+60", flag: "🇲🇾", currency: "MYR", minDigits: 9, maxDigits: 10, example: "123456789" },
  { iso: "DE", name: "Germany", dial: "+49", flag: "🇩🇪", currency: "EUR", minDigits: 10, maxDigits: 11, example: "15123456789" },
  { iso: "FR", name: "France", dial: "+33", flag: "🇫🇷", currency: "EUR", minDigits: 9, maxDigits: 9, example: "612345678" },
  { iso: "IT", name: "Italy", dial: "+39", flag: "🇮🇹", currency: "EUR", minDigits: 9, maxDigits: 10, example: "3123456789" },
  { iso: "ES", name: "Spain", dial: "+34", flag: "🇪🇸", currency: "EUR", minDigits: 9, maxDigits: 9, example: "612345678" },
  { iso: "NL", name: "Netherlands", dial: "+31", flag: "🇳🇱", currency: "EUR", minDigits: 9, maxDigits: 9, example: "612345678" },
  { iso: "IE", name: "Ireland", dial: "+353", flag: "🇮🇪", currency: "EUR", minDigits: 9, maxDigits: 9, example: "851234567" },
  { iso: "PK", name: "Pakistan", dial: "+92", flag: "🇵🇰", currency: "PKR", minDigits: 10, maxDigits: 10, example: "3001234567" },
  { iso: "BD", name: "Bangladesh", dial: "+880", flag: "🇧🇩", currency: "BDT", minDigits: 10, maxDigits: 10, example: "1712345678" },
  { iso: "LK", name: "Sri Lanka", dial: "+94", flag: "🇱🇰", currency: "LKR", minDigits: 9, maxDigits: 9, example: "712345678" },
  { iso: "NP", name: "Nepal", dial: "+977", flag: "🇳🇵", currency: "NPR", minDigits: 10, maxDigits: 10, example: "9841234567" },
  { iso: "PH", name: "Philippines", dial: "+63", flag: "🇵🇭", currency: "PHP", minDigits: 10, maxDigits: 10, example: "9171234567" },
  { iso: "ID", name: "Indonesia", dial: "+62", flag: "🇮🇩", currency: "IDR", minDigits: 9, maxDigits: 12, example: "81234567890" },
  { iso: "NZ", name: "New Zealand", dial: "+64", flag: "🇳🇿", currency: "NZD", minDigits: 8, maxDigits: 10, example: "211234567" },
  { iso: "ZA", name: "South Africa", dial: "+27", flag: "🇿🇦", currency: "ZAR", minDigits: 9, maxDigits: 9, example: "711234567" },
];

export function validateLocalPhone(digits: string, country: CountryDialOption): string | null {
  if (!digits) {
    return "Please enter your WhatsApp number.";
  }
  if (digits.length < country.minDigits) {
    const req =
      country.minDigits === country.maxDigits
        ? `${country.minDigits}`
        : `${country.minDigits}–${country.maxDigits}`;
    return `Enter a valid ${req}-digit ${country.name} WhatsApp number.`;
  }
  if (digits.length > country.maxDigits) {
    return `${country.name} numbers cannot exceed ${country.maxDigits} digits.`;
  }
  if (/^(\d)\1+$/.test(digits)) {
    return "Please enter a real WhatsApp number.";
  }
  if (country.iso === "IN" && !/^[6-9]\d{9}$/.test(digits)) {
    return "Indian mobile numbers must start with 6, 7, 8, or 9.";
  }
  if ((country.iso === "AE" || country.iso === "SA") && !/^5\d{8}$/.test(digits)) {
    return `${country.name} mobile numbers must start with 5.`;
  }
  return null;
}

export function resolveCountryFromGeo(country?: string, currency?: string): CountryDialOption {
  const countryLower = (country || "").toLowerCase().trim();
  if (countryLower) {
    const byName = COUNTRY_DIAL_CODES.find(
      (c) =>
        c.name.toLowerCase() === countryLower ||
        countryLower.includes(c.name.toLowerCase()) ||
        (countryLower === "united arab emirates" && c.iso === "AE") ||
        (countryLower === "uk" && c.iso === "GB") ||
        (countryLower === "usa" && c.iso === "US")
    );
    if (byName) return byName;
  }
  if (currency) {
    const byCurrency = COUNTRY_DIAL_CODES.find(
      (c) => c.currency.toUpperCase() === currency.toUpperCase()
    );
    if (byCurrency) return byCurrency;
  }
  return COUNTRY_DIAL_CODES[0];
}

export function CountryFlag({ iso, name }: { iso: string; name: string }) {
  const code = iso.toLowerCase();
  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      srcSet={`https://flagcdn.com/w80/${code}.png 2x`}
      alt={`${name} flag`}
      width={20}
      height={14}
      loading="lazy"
      className="w-5 h-3.5 object-cover rounded-[2px] border border-black/10 shrink-0"
    />
  );
}

export type CountryPickerTheme = "obsidian" | "amber" | "emerald" | "violet" | "maroon";

const THEME_STYLES: Record<
  CountryPickerTheme,
  {
    triggerText: string;
    triggerHover: string;
    chevronActive: string;
    menuBorder: string;
    menuShadow: string;
    searchWrap: string;
    searchFocus: string;
    searchIcon: string;
    activeRow: string;
    hoverRow: string;
    dialText: string;
    ink: string;
    emptyText: string;
  }
> = {
  amber: {
    triggerText: "text-[#141210]",
    triggerHover: "hover:bg-amber-100/60",
    chevronActive: "text-amber-700",
    menuBorder: "border-amber-200/80",
    menuShadow: "shadow-[0_14px_34px_-8px_rgba(20,18,16,0.22)]",
    searchWrap: "bg-amber-50/60 border-amber-200/70",
    searchFocus: "focus-within:border-amber-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-amber-500/15",
    searchIcon: "text-amber-700/70",
    activeRow: "bg-amber-50 text-[#141210] font-bold border border-amber-200/70",
    hoverRow: "hover:bg-stone-50 text-stone-700 font-semibold border border-transparent",
    dialText: "text-stone-500",
    ink: "text-[#141210]",
    emptyText: "text-stone-500",
  },
  obsidian: {
    triggerText: "text-[#141210]",
    triggerHover: "hover:bg-[#F4F1EB]",
    chevronActive: "text-[#92400E]",
    menuBorder: "border-[#EAE3D7]",
    menuShadow: "shadow-[0_16px_36px_-8px_rgba(20,18,16,0.22)]",
    searchWrap: "bg-[#FAF8F4] border-[#EAE3D7]/90",
    searchFocus: "focus-within:border-[#B45309]/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#B45309]/12",
    searchIcon: "text-[#8C7A63]",
    activeRow: "bg-[#F4F1EB] text-[#141210] font-bold border border-[#D8D1C4]",
    hoverRow: "hover:bg-[#FAF8F4] text-[#5C4E3C] font-semibold border border-transparent",
    dialText: "text-[#786852]",
    ink: "text-[#141210]",
    emptyText: "text-[#8C7A63]",
  },
  emerald: {
    triggerText: "text-[#02361B]",
    triggerHover: "hover:bg-emerald-50",
    chevronActive: "text-emerald-700",
    menuBorder: "border-emerald-200/80",
    menuShadow: "shadow-[0_16px_36px_-8px_rgba(2,54,27,0.2)]",
    searchWrap: "bg-[#EDF8F2]/70 border-emerald-200/70",
    searchFocus: "focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/15",
    searchIcon: "text-emerald-700/70",
    activeRow: "bg-[#E7F8EE] text-[#02361B] font-bold border border-[#BDEBD0]",
    hoverRow: "hover:bg-[#F4FBF7] text-[#3B5E4B] font-semibold border border-transparent",
    dialText: "text-[#5A7D6B]",
    ink: "text-[#02361B]",
    emptyText: "text-[#5A7D6B]",
  },
  violet: {
    triggerText: "text-[#1E1042]",
    triggerHover: "hover:bg-violet-50",
    chevronActive: "text-violet-700",
    menuBorder: "border-violet-200/80",
    menuShadow: "shadow-[0_16px_36px_-8px_rgba(46,16,101,0.2)]",
    searchWrap: "bg-[#F3EFFC]/70 border-violet-200/70",
    searchFocus: "focus-within:border-violet-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/15",
    searchIcon: "text-violet-700/70",
    activeRow: "bg-[#EFE7FE] text-[#1E1042] font-bold border border-[#DDD6FE]",
    hoverRow: "hover:bg-[#F8F5FE] text-[#4C3D6E] font-semibold border border-transparent",
    dialText: "text-[#6B5B8A]",
    ink: "text-[#1E1042]",
    emptyText: "text-[#6B5B8A]",
  },
  maroon: {
    triggerText: "text-[#4A0D1D]",
    triggerHover: "hover:bg-[#FCEEF1]",
    chevronActive: "text-[#881337]",
    menuBorder: "border-[#F2CFD7]",
    menuShadow: "shadow-[0_16px_36px_-8px_rgba(74,13,29,0.2)]",
    searchWrap: "bg-[#FDF6F7] border-[#F2CFD7]/80",
    searchFocus: "focus-within:border-[#881337]/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#881337]/12",
    searchIcon: "text-[#8C5B69]",
    activeRow: "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F2CFD7]",
    hoverRow: "hover:bg-[#FDF6F7] text-[#6B3F4C] font-semibold border border-transparent",
    dialText: "text-[#7E525E]",
    ink: "text-[#4A0D1D]",
    emptyText: "text-[#8C5B69]",
  },
};

export interface CountryCodePickerProps {
  value: CountryDialOption;
  onChange: (country: CountryDialOption) => void;
  theme?: CountryPickerTheme;
  onAfterSelect?: () => void;
  className?: string;
}

export function CountryCodePicker({
  value,
  onChange,
  theme = "amber",
  onAfterSelect,
  className,
}: CountryCodePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
    width: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const styles = THEME_STYLES[theme];

  const filteredCountries = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) return COUNTRY_DIAL_CODES;
    const digitsOnly = raw.replace(/\D/g, "");
    return COUNTRY_DIAL_CODES.filter((c) => {
      if (c.name.toLowerCase().includes(raw)) return true;
      if (c.iso.toLowerCase().includes(raw)) return true;
      if (c.dial.includes(raw)) return true;
      if (digitsOnly && c.dial.replace(/\D/g, "").includes(digitsOnly)) return true;
      return false;
    });
  }, [query]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = Math.min(256, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;

    if (openUp) {
      setCoords({
        left,
        bottom: window.innerHeight - rect.top + 6,
        maxHeight: Math.min(280, Math.max(160, spaceAbove)),
        width: menuWidth,
      });
    } else {
      setCoords({
        left,
        top: rect.bottom + 6,
        maxHeight: Math.min(280, Math.max(160, spaceBelow)),
        width: menuWidth,
      });
    }
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 20);

    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("pointerdown", handleOutside, true);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", handleOutside, true);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen]);

  const handleSelect = (country: CountryDialOption) => {
    onChange(country);
    setIsOpen(false);
    setQuery("");
    onAfterSelect?.();
  };

  const toggleOpen = () => {
    setIsOpen((prev) => {
      if (prev) setQuery("");
      return !prev;
    });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        aria-label="Select country code"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={cn(
          "h-full pl-3 sm:pl-2.5 pr-2 sm:pr-1.5 flex items-center gap-1.5 sm:gap-1 text-[13px] sm:text-xs font-extrabold rounded-l-[11px] transition-colors cursor-pointer touch-manipulation shrink-0",
          styles.triggerText,
          styles.triggerHover,
          className
        )}
      >
        <CountryFlag iso={value.iso} name={value.name} />
        <span className="tabular-nums">{value.dial}</span>
        <ChevronDown
          className={cn(
            "w-3 h-3 text-stone-500 transition-transform",
            isOpen && cn("rotate-180", styles.chevronActive)
          )}
        />
      </button>

      {isOpen &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label="Countries"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              left: coords.left,
              top: coords.top,
              bottom: coords.bottom,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className={cn(
              "fixed z-[160] bg-white rounded-2xl border flex flex-col overflow-hidden animate-dropdown-down select-none",
              styles.menuBorder,
              styles.menuShadow
            )}
          >
            {/* Search Box */}
            <div className="p-2 pb-1.5 shrink-0 border-b border-stone-100">
              <div
                className={cn(
                  "h-9 px-2.5 rounded-xl border flex items-center gap-2 transition-all",
                  styles.searchWrap,
                  styles.searchFocus
                )}
              >
                <Search className={cn("w-3.5 h-3.5 shrink-0", styles.searchIcon)} strokeWidth={2} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                      if (filteredCountries[0]) {
                        handleSelect(filteredCountries[0]);
                      }
                    }
                  }}
                  placeholder="Search country or +code"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className={cn(
                    "flex-1 min-w-0 bg-transparent text-[13px] sm:text-xs font-semibold placeholder:text-stone-400 placeholder:font-medium focus:outline-none",
                    styles.ink
                  )}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="w-5 h-5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Country List */}
            <div className="flex-1 overflow-y-auto p-1 space-y-0.5 overscroll-contain">
              {filteredCountries.length === 0 ? (
                <div className={cn("py-5 px-3 text-center text-xs font-medium", styles.emptyText)}>
                  No countries found
                </div>
              ) : (
                filteredCountries.map((c) => {
                  const active = c.iso === value.iso;
                  return (
                    <button
                      key={c.iso}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => handleSelect(c)}
                      className={cn(
                        "w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer",
                        active ? styles.activeRow : styles.hoverRow
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CountryFlag iso={c.iso} name={c.name} />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[11px] shrink-0 tabular-nums",
                          styles.dialText
                        )}
                      >
                        {c.dial}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
