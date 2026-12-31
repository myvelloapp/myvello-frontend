"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Landmark,
  Check,
  ChevronDown,
  X,
  Building2,
  Search,
  Grid2X2,
} from "@/components/icons/SolarIcons";
import {
  INDIAN_BANKS,
  BANK_CATEGORIES,
  BankCategory,
  BankInfo,
  findBank,
} from "@/lib/banks";
import { BankLogo } from "@/components/ui/BankLogo";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

const CATEGORY_SHORT_LABELS: Record<BankCategory, string> = {
  All: "All",
  "Public Bank": "Public",
  "Private Bank": "Private",
  NBFC: "NBFCs",
  "Small Finance Bank": "Small Finance",
  "Payment Bank": "Payments",
  "Foreign Bank": "Foreign",
};

interface BankSelectorProps {
  value: string;
  onChange: (value: string) => void;
  currency?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  hasError?: boolean;
  variant?: "default" | "grouped";
  theme?: "emerald" | "violet";
}

export const BankSelector: React.FC<BankSelectorProps> = ({
  value,
  onChange,
  currency = "INR",
  placeholder,
  required = false,
  className,
  hasError = false,
  variant = "default",
  theme = "emerald",
}) => {
  const isGrouped = variant === "grouped";
  const isViolet = theme === "violet";
  const isIndianRupee = !currency || currency.trim().toUpperCase() === "INR";
  const defaultPlaceholder = isIndianRupee
    ? placeholder || "Search 75+ Indian banks & NBFCs or enter custom..."
    : placeholder || "e.g. Chase Bank, HSBC, Emirates NBD, Barclays...";

  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(value);
  const [isFilteringByTyping, setIsFilteringByTyping] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<BankCategory>("All");
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const [modalCategory, setModalCategory] = useState<BankCategory>("All");

  const containerRef = useRef<HTMLDivElement>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<BankCategory, number> = {
      All: INDIAN_BANKS.length,
      "Public Bank": 0,
      "Private Bank": 0,
      NBFC: 0,
      "Small Finance Bank": 0,
      "Payment Bank": 0,
      "Foreign Bank": 0,
    };
    for (const bank of INDIAN_BANKS) {
      counts[bank.category] = (counts[bank.category] || 0) + 1;
    }
    return counts;
  }, []);

  // Sync internal search query if external value changes
  useEffect(() => {
    setSearchQuery(value);
  }, [value]);

  // Handle outside click for inline dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsFilteringByTyping(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter matching banks for dropdown (show full selected category until user actively types)
  const filteredBanks = useMemo(() => {
    let list = INDIAN_BANKS;
    if (selectedCategory !== "All") {
      list = list.filter((b) => b.category === selectedCategory);
    }
    if (!isFilteringByTyping || !searchQuery.trim()) return list;

    const q = searchQuery.toLowerCase().trim();
    return list.filter((b) => {
      const matchName = b.name.toLowerCase().includes(q);
      const matchShort = b.shortName.toLowerCase().includes(q);
      const matchCat = b.category.toLowerCase().includes(q);
      const matchKeyword = b.keywords ? b.keywords.some((k) => k.includes(q)) : false;
      return matchName || matchShort || matchCat || matchKeyword;
    });
  }, [searchQuery, isFilteringByTyping, selectedCategory]);

  // Filter matching banks for full modal
  const modalFilteredBanks = useMemo(() => {
    let list = INDIAN_BANKS;
    if (modalCategory !== "All") {
      list = list.filter((b) => b.category === modalCategory);
    }
    if (!modalSearchQuery.trim()) return list;

    const q = modalSearchQuery.toLowerCase().trim();
    return list.filter((b) => {
      const matchName = b.name.toLowerCase().includes(q);
      const matchShort = b.shortName.toLowerCase().includes(q);
      const matchCat = b.category.toLowerCase().includes(q);
      const matchKeyword = b.keywords ? b.keywords.some((k) => k.includes(q)) : false;
      return matchName || matchShort || matchCat || matchKeyword;
    });
  }, [modalSearchQuery, modalCategory]);

  const matchedBank = useMemo(() => findBank(value), [value]);

  const handleSelectBank = (bank: BankInfo) => {
    onChange(bank.name);
    setSearchQuery(bank.name);
    setIsFilteringByTyping(false);
    setIsOpen(false);
    setIsModalOpen(false);
  };

  const renderCategoryTabs = (
    activeCategory: BankCategory,
    onSelect: (category: BankCategory) => void
  ) => (
    <ScrollFadeRow className="flex items-center gap-1.5 pb-0.5">
      {BANK_CATEGORIES.map((cat) => {
        const isActive = activeCategory === cat;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelect(cat)}
            className={cn(
              "shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer active:scale-95 touch-manipulation",
              isActive
                ? isViolet
                  ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                  : "bg-[#0B8F3B] text-white border-[#0B8F3B] font-bold shadow-2xs"
                : isViolet
                ? "bg-white text-[#4C3A73] border-[#DDD6FE] hover:border-[#7C3AED] hover:text-[#1E1042] font-semibold"
                : "bg-white text-[#1B5E3A] border-[#D1FAE5] hover:border-[#10B981] hover:text-[#02361B] font-semibold"
            )}
          >
            {CATEGORY_SHORT_LABELS[cat]} ({categoryCounts[cat]})
          </button>
        );
      })}
    </ScrollFadeRow>
  );

  // If non-INR currency, provide a sleek direct manual input without Indian bank list
  if (!isIndianRupee) {
    return (
      <div className={cn("relative w-full", className)}>
        <div
          className={cn(
            "absolute inset-y-0 left-0 flex items-center pointer-events-none text-slate-400",
            isGrouped ? "pl-3.5" : "pl-3"
          )}
        >
          <Building2 className="w-4 h-4 text-slate-400" />
        </div>
        {isGrouped && !value && (
          <div className="pointer-events-none absolute inset-y-0 left-10 right-10 flex items-center text-[14px] sm:text-sm font-medium text-slate-500 truncate">
            <span className="truncate">{defaultPlaceholder}</span>
            {required && <span className="text-rose-500 font-bold ml-1">*</span>}
          </div>
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          placeholder={isGrouped ? "" : defaultPlaceholder}
          className={cn(
            isGrouped
              ? "w-full h-13 min-h-[52px] pl-10 pr-9 bg-transparent text-[15px] sm:text-sm font-bold text-[#02361B] focus:outline-none touch-manipulation"
              : cn(
                  "w-full h-11 sm:h-10 min-h-[44px] sm:min-h-[40px] pl-9.5 pr-8 rounded-xl border bg-white text-xs sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs touch-manipulation",
                  hasError
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200/90 hover:border-slate-300"
                )
          )}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute inset-y-0 right-0 pr-2.5 min-h-[44px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer active:scale-95 touch-manipulation"
            title="Clear input"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    setIsFilteringByTyping(true);
    onChange(val);
    if (!isOpen) setIsOpen(true);
  };

  const handleClear = () => {
    onChange("");
    setSearchQuery("");
    setIsFilteringByTyping(false);
  };

  const renderDropdownPanelContent = () => (
    <>
      {/* Scrollable Category Tabs (shrink-0 prevents active tab squishing) */}
      <div
        className={cn(
          "px-3 pt-2.5 pb-2 border-b",
          isViolet ? "border-[#F3EEFF]" : "border-[#E6F6EE]"
        )}
      >
        {renderCategoryTabs(selectedCategory, (cat) => setSelectedCategory(cat))}
      </div>

      {/* Bank Options List — Matching Step 4 Payment Method Dropdown Style */}
      <div className="p-2 space-y-1 max-h-60 overflow-y-auto">
        {filteredBanks.length > 0 ? (
          filteredBanks.map((bank) => {
            const isSelected = value.toLowerCase() === bank.name.toLowerCase();
            return (
              <button
                key={bank.id}
                type="button"
                onClick={() => handleSelectBank(bank)}
                className={cn(
                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left text-xs transition-colors cursor-pointer touch-manipulation",
                  isSelected
                    ? isViolet
                      ? "bg-[#F3EEFF] text-[#1E1042] font-bold border border-[#DDD6FE]"
                      : "bg-[#ECFDF5] text-[#02361B] font-bold border border-[#A7F3D0]"
                    : isViolet
                    ? "hover:bg-white text-[#4C3A73] font-semibold"
                    : "hover:bg-white text-[#1B5E3A] font-semibold"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BankLogo bankName={bank.name} logoUrl={bank.logoUrl} size="sm" />
                  <span className="truncate">{bank.name}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn("text-[10px] font-medium", isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]")}>
                    {CATEGORY_SHORT_LABELS[bank.category]}
                  </span>
                  {isSelected && (
                    <Check
                      className={cn(
                        "w-4 h-4 shrink-0 stroke-[2.5]",
                        isViolet ? "text-[#6D28D9]" : "text-[#0B8F3B]"
                      )}
                    />
                  )}
                </div>
              </button>
            );
          })
        ) : (
          <div className={cn("py-4 text-center text-xs", isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]")}>
            No matching financial institution found.
          </div>
        )}

        {/* Custom Lender Option when typing */}
        {isFilteringByTyping && searchQuery.trim() && !matchedBank && (
          <button
            type="button"
            onClick={() => {
              setIsFilteringByTyping(false);
              setIsOpen(false);
            }}
            className={cn(
              "w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left hover:bg-white transition-colors cursor-pointer text-xs font-bold",
              isViolet ? "text-[#5B21B6]" : "text-[#0E6A39]"
            )}
          >
            <div
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center shrink-0 border",
                isViolet
                  ? "bg-[#F3EEFF] border-[#DDD6FE]"
                  : "bg-emerald-50 border-emerald-200/80"
              )}
            >
              <Check className={cn("w-3 h-3", isViolet ? "text-[#6D28D9]" : "text-[#0E6A39]")} />
            </div>
            <span className="truncate">
              Use custom bank: <span className="underline">&ldquo;{searchQuery.trim()}&rdquo;</span>
            </span>
          </button>
        )}
      </div>

      {/* Compact Directory Footer */}
      <div
        className={cn(
          "px-3 py-2 border-t bg-white/70 flex items-center justify-between text-[11px]",
          isViolet ? "border-[#F3EEFF]" : "border-[#E6F6EE]"
        )}
      >
        <span className={cn("text-[10px] font-medium", isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]")}>
          {filteredBanks.length} banks shown
        </span>
        <button
          type="button"
          onClick={() => {
            setIsFilteringByTyping(false);
            setIsOpen(false);
            setIsModalOpen(true);
          }}
          className={cn(
            "font-bold hover:underline flex items-center gap-1 cursor-pointer",
            isViolet ? "text-[#5B21B6]" : "text-[#0E6A39]"
          )}
        >
          <Grid2X2 className="w-3 h-3" />
          <span>Browse All ({INDIAN_BANKS.length})</span>
        </button>
      </div>
    </>
  );

  return (
    <div ref={containerRef} className={cn(isGrouped ? "relative" : "space-y-2 relative", className)}>
      {/* Input Field with Left Bank Logo and Right Controls */}
      <div className="relative flex items-center">
        {/* Left Icon / Selected Bank Logo */}
        <div
          className={cn(
            "top-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center",
            isGrouped ? "absolute left-3.5" : "absolute left-2.5"
          )}
        >
          {matchedBank ? (
            <BankLogo bankName={matchedBank.name} logoUrl={matchedBank.logoUrl} size="sm" />
          ) : (
            <div
              className={cn(
                "flex items-center justify-center",
                isGrouped &&
                  (isViolet
                    ? "w-7 h-7 rounded-lg bg-[#F8F5FF] border border-[#EDE9FE] text-[#6D28D9]"
                    : "w-7 h-7 rounded-lg bg-[#F4FBF7] border border-[#D1FAE5] text-[#0B8F3B]")
              )}
            >
              <Building2
                className={cn(
                  isGrouped
                    ? isViolet
                      ? "w-3.5 h-3.5 text-[#6D28D9]"
                      : "w-3.5 h-3.5 text-[#0B8F3B]"
                    : isViolet
                    ? "w-4 h-4 text-[#7B6B9B]"
                    : "w-4 h-4 text-[#5A7D6B]"
                )}
              />
            </div>
          )}
        </div>

        {isGrouped && !searchQuery && (
          <div
            className={cn(
              "pointer-events-none absolute inset-y-0 left-12 right-14 flex items-center text-[13.5px] sm:text-sm font-medium truncate",
              isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]"
            )}
          >
            <span className="truncate">{placeholder || "Lender / Bank / Institution"}</span>
            {required && <span className="text-rose-500 font-bold ml-1">*</span>}
          </div>
        )}

        <input
          type="text"
          required={required}
          value={searchQuery}
          onFocus={() => {
            setIsFilteringByTyping(false);
            setIsOpen(true);
          }}
          onChange={handleInputChange}
          placeholder={isGrouped ? "" : defaultPlaceholder}
          className={cn(
            isGrouped
              ? cn(
                  "w-full h-13 min-h-[52px] text-[15px] sm:text-sm pl-12 pr-14 bg-transparent border-0 focus:outline-none touch-manipulation",
                  hasError
                    ? "text-rose-900 font-semibold"
                    : isViolet
                    ? "text-[#1E1042] font-bold"
                    : "text-[#02361B] font-bold"
                )
              : cn(
                  "w-full h-11 sm:h-10 min-h-[44px] sm:min-h-[40px] text-[16px] sm:text-sm pl-9 pr-16 rounded-xl border transition-all placeholder:text-slate-400 font-semibold shadow-2xs focus:outline-none touch-manipulation",
                  hasError
                    ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50/20 text-rose-900"
                    : "border-slate-200/90 bg-white hover:border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-[#02361B]",
                  matchedBank && !hasError && "font-bold text-[#02361B]"
                )
          )}
        />

        {/* Right Actions: Clear, Browse All & Dropdown Caret */}
        <div
          className={cn(
            "absolute top-1/2 -translate-y-1/2 flex items-center gap-0.5",
            isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]",
            isGrouped ? "right-2.5" : "right-1"
          )}
        >
          {searchQuery && (
            <button
              type="button"
              onClick={handleClear}
              className={cn(
                "w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                isViolet ? "hover:text-[#1E1042] hover:bg-[#F3EEFF]" : "hover:text-[#02361B] hover:bg-[#ECFDF5]"
              )}
              title="Clear"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsFilteringByTyping(false);
              setIsOpen((prev) => !prev);
            }}
            className={cn(
              "w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
              isViolet ? "hover:text-[#1E1042] hover:bg-[#F3EEFF]" : "hover:text-[#02361B] hover:bg-[#ECFDF5]"
            )}
            title="Toggle bank list"
          >
            <ChevronDown
              className={cn("w-3.5 h-3.5 transition-transform duration-200", isOpen && "rotate-180")}
            />
          </button>
        </div>
      </div>

      {/* Bank Dropdown: Inline inside grouped card (like Step 4 Payment Method), or floating in default modal inputs */}
      {isOpen &&
        (isGrouped ? (
          <div
            className={cn(
              "border-t animate-dropdown-down",
              isViolet
                ? "border-[#F3EEFF] bg-[#FAF8FF]"
                : "border-[#E6F6EE] bg-[#F4FBF7]"
            )}
          >
            {renderDropdownPanelContent()}
          </div>
        ) : (
          <div
            className={cn(
              "absolute left-0 right-0 top-full mt-1.5 z-50 backdrop-blur-xs rounded-2xl border overflow-hidden animate-dropdown-down",
              isViolet
                ? "bg-[#FAF8FF]/95 border-[#DDD6FE] shadow-[0_12px_28px_-6px_rgba(46,16,101,0.14)]"
                : "bg-[#F4FBF7]/95 border-[#A7F3D0] shadow-[0_12px_28px_-6px_rgba(2,54,27,0.14)]"
            )}
          >
            {renderDropdownPanelContent()}
          </div>
        ))}

      {/* ======================================================== */}
      {/* MARKASPAID-STANDARD BANK DIRECTORY BOTTOM SHEET / MODAL   */}
      {/* Rendered via Portal on document.body so parent CSS        */}
      {/* transforms never trap `fixed inset-0` inside a card.      */}
      {/* ======================================================== */}
      {isModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setIsModalOpen(false)}
            className={cn(
              "fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-popup-backdrop",
              isViolet ? "bg-[#1E1042]/45" : "bg-[#02361B]/45"
            )}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "rounded-t-[28px] sm:rounded-[26px] sm:border shadow-[0_-10px_32px_rgba(2,54,27,0.22)] sm:shadow-2xl w-full max-w-xl max-h-[85dvh] flex flex-col overflow-hidden animate-sheet-up pb-[env(safe-area-inset-bottom)] sm:pb-0",
                isViolet
                  ? "bg-[#F3EFFC] sm:border-[#DDD6FE]"
                  : "bg-[#EDF8F2] sm:border-[#A7F3D0]"
              )}
            >
              {/* Mobile Sheet Drag Handle */}
              <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                <div
                  className={cn(
                    "w-10 h-1 rounded-full",
                    isViolet ? "bg-[#D5C7F2]" : "bg-[#C2D6CC]"
                  )}
                />
              </div>

            {/* Clean Header + Search Bar + Compact Category Tabs (1:1 Mobile Standard) */}
            <div className="px-4 sm:px-5 pt-2 pb-3 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    className={cn(
                      "text-[17px] sm:text-lg font-black tracking-tight",
                      isViolet ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  >
                    Banks &amp; NBFCs Directory
                  </h3>
                  <p
                    className={cn(
                      "text-[11.5px] font-medium mt-0.5",
                      isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]"
                    )}
                  >
                    Pick from {INDIAN_BANKS.length} verified Indian banks, SFBs &amp; NBFCs
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close directory"
                  className={cn(
                    "hidden sm:flex w-8 h-8 rounded-full bg-white/90 hover:bg-white items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0",
                    isViolet
                      ? "text-[#7B6B9B] hover:text-[#1E1042]"
                      : "text-[#5A7D6B] hover:text-[#02361B]"
                  )}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative flex items-center">
                <Search
                  className={cn(
                    "w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
                    isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]"
                  )}
                />
                <input
                  type="text"
                  value={modalSearchQuery}
                  onChange={(e) => setModalSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  placeholder="Search SBI, HDFC, Bajaj, Muthoot..."
                  className={cn(
                    "w-full h-10 pl-9.5 pr-9 text-[14px] sm:text-[13px] rounded-xl border bg-white font-semibold focus:outline-none touch-manipulation",
                    isViolet
                      ? "border-[#DDD6FE] focus:border-[#6D28D9] text-[#1E1042] placeholder:text-[#7B6B9B]/75"
                      : "border-[#A7F3D0] focus:border-[#0B8F3B] text-[#02361B] placeholder:text-[#5A7D6B]/75"
                  )}
                />
                {modalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setModalSearchQuery("")}
                    className={cn(
                      "absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md active:scale-95 cursor-pointer touch-manipulation",
                      isViolet
                        ? "text-[#7B6B9B] hover:text-[#1E1042]"
                        : "text-[#5A7D6B] hover:text-[#02361B]"
                    )}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              {renderCategoryTabs(modalCategory, (cat) => setModalCategory(cat))}
            </div>

            {/* Compact Individual White Bank Cards */}
            <div className="px-4 sm:px-5 pb-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {modalFilteredBanks.map((bank) => {
                  const isSelected = value.toLowerCase() === bank.name.toLowerCase();
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => handleSelectBank(bank)}
                      className={cn(
                        "flex items-center justify-between px-3 py-2 rounded-[14px] border text-left transition-all cursor-pointer gap-2.5 active:scale-[0.99] touch-manipulation",
                        isSelected
                          ? isViolet
                            ? "bg-[#F8F5FF] border-[#6D28D9] font-bold"
                            : "bg-[#ECFDF5] border-[#0B8F3B] font-bold"
                          : isViolet
                          ? "bg-white border-[#EDE9FE] hover:border-[#C4B5FD]"
                          : "bg-white border-[#D1FAE5] hover:border-[#6EE7B7]"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BankLogo bankName={bank.name} logoUrl={bank.logoUrl} size="sm" />
                        <div className="min-w-0">
                          <span
                            className={cn(
                              "text-[12.5px] font-extrabold block truncate",
                              isViolet ? "text-[#1E1042]" : "text-[#02361B]"
                            )}
                          >
                            {bank.name}
                          </span>
                          <span
                            className={cn(
                              "text-[10.5px] font-semibold block truncate",
                              isViolet ? "text-[#7B6B9B]" : "text-[#5A7D6B]"
                            )}
                          >
                            {bank.shortName} &bull; {CATEGORY_SHORT_LABELS[bank.category]}
                          </span>
                        </div>
                      </div>

                      {isSelected && (
                        <Check
                          className={cn(
                            "w-4 h-4 shrink-0 stroke-[2.5]",
                            isViolet ? "text-[#6D28D9]" : "text-[#0B8F3B]"
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {modalFilteredBanks.length === 0 && (
                <div className="py-8 text-center space-y-2.5">
                  <p className={cn("text-xs font-semibold", isViolet ? "text-[#4C3A73]" : "text-[#1B5E3A]")}>
                    No listed bank matched &ldquo;<strong>{modalSearchQuery}</strong>&rdquo;.
                  </p>
                  {modalSearchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange(modalSearchQuery.trim());
                        setIsModalOpen(false);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border text-xs font-extrabold transition-all active:scale-95 cursor-pointer touch-manipulation",
                        isViolet
                          ? "border-[#DDD6FE] text-[#5B21B6]"
                          : "border-[#A7F3D0] text-[#025E31]"
                      )}
                    >
                      <span>Use &ldquo;{modalSearchQuery.trim()}&rdquo; as Bank</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
