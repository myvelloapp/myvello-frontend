"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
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
                : "bg-white text-slate-600 border-slate-200/80 hover:border-emerald-300 hover:text-[#02361B] font-semibold"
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
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-100/90">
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
                      : "bg-emerald-50 text-[#02361B] font-bold border border-emerald-200/80"
                    : isViolet
                    ? "hover:bg-white text-[#4C3A73] font-semibold"
                    : "hover:bg-white text-slate-700 font-semibold"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BankLogo bankName={bank.name} logoUrl={bank.logoUrl} size="sm" />
                  <span className="truncate">{bank.name}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn("text-[10px] font-medium", isViolet ? "text-[#7B6B9B]" : "text-slate-400")}>
                    {CATEGORY_SHORT_LABELS[bank.category]}
                  </span>
                  {isSelected && (
                    <Check
                      className={cn(
                        "w-4 h-4 shrink-0 stroke-[2.5]",
                        isViolet ? "text-[#6D28D9]" : "text-[#0E6A39]"
                      )}
                    />
                  )}
                </div>
              </button>
            );
          })
        ) : (
          <div className="py-4 text-center text-xs text-slate-400">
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
          "px-3 py-2 border-t bg-white/60 flex items-center justify-between text-[11px]",
          isViolet ? "border-[#F3EEFF]" : "border-slate-100"
        )}
      >
        <span className={cn("text-[10px] font-medium", isViolet ? "text-[#7B6B9B]" : "text-slate-400")}>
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
                isGrouped && "w-6 h-6 rounded-md bg-slate-100 text-slate-400"
              )}
            >
              <Building2 className={cn(isGrouped ? "w-3.5 h-3.5 text-slate-400" : "w-4 h-4 text-slate-400")} />
            </div>
          )}
        </div>

        {isGrouped && !searchQuery && (
          <div
            className={cn(
              "pointer-events-none absolute inset-y-0 left-12 right-14 flex items-center text-[13.5px] sm:text-sm font-medium truncate",
              isViolet ? "text-[#7B6B9B]" : "text-slate-500"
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
            "absolute top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-slate-400",
            isGrouped ? "right-2.5" : "right-1"
          )}
        >
          {searchQuery && (
            <button
              type="button"
              onClick={handleClear}
              className="w-8 h-8 sm:w-7 sm:h-7 hover:text-slate-600 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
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
            className="w-8 h-8 sm:w-7 sm:h-7 hover:text-slate-600 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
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
                : "border-slate-100 bg-slate-50/50"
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
                : "bg-slate-50/95 border-emerald-100/90 shadow-[0_12px_28px_-6px_rgba(2,54,27,0.14)]"
            )}
          >
            {renderDropdownPanelContent()}
          </div>
        ))}

      {/* ======================================================== */}
      {/* FULL BANK DIRECTORY MODAL DIALOG / MOBILE BOTTOM SHEET    */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-t-[24px] sm:rounded-2xl border-t sm:border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[88dvh] sm:max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200 pb-[env(safe-area-inset-bottom)] sm:pb-0">
            {/* Mobile Sheet Drag Handle */}
            <div className="flex sm:hidden justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 bg-slate-300 rounded-full" />
            </div>

            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-800 shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#02361B]">
                    All Indian Banks & NBFCs Directory
                  </h3>
                  <p className="text-[11px] text-slate-500 font-normal">
                    Select from 75+ RBI-scheduled public, private, small finance banks & NBFCs.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search Bar & Category Tabs */}
            <div className="p-3.5 sm:p-4 border-b border-slate-100 bg-slate-50/60 space-y-2.5 sm:space-y-3">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  placeholder="Type any bank name (e.g. Canara, Federal, BoB, LIC, Muthoot)..."
                  className="w-full h-11 sm:h-9 min-h-[44px] sm:min-h-[36px] pl-9.5 pr-9 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-white focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 text-[#02361B] placeholder:text-slate-400 font-medium touch-manipulation"
                  autoFocus
                />
                {modalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setModalSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md active:scale-95 touch-manipulation"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              {renderCategoryTabs(modalCategory, (cat) => setModalCategory(cat))}
            </div>

            {/* Modal Grid of All Banks */}
            <div className="p-3 sm:p-4 overflow-y-auto max-h-[50vh] divide-y divide-slate-50">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {modalFilteredBanks.map((bank) => {
                  const isSelected = value.toLowerCase() === bank.name.toLowerCase();
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => handleSelectBank(bank)}
                      className={cn(
                        "flex items-center justify-between p-3 sm:p-2.5 min-h-[48px] sm:min-h-[44px] rounded-xl border text-left transition-all cursor-pointer gap-2.5 active:scale-[0.99] touch-manipulation",
                        isSelected
                          ? "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/20 font-bold"
                          : "bg-white border-slate-200/70 hover:bg-slate-50 hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BankLogo bankName={bank.name} logoUrl={bank.logoUrl} size="md" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 block truncate">
                            {bank.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium block truncate">
                            {bank.shortName} • {bank.category}
                          </span>
                        </div>
                      </div>

                      {isSelected && (
                        <Check className="w-4 h-4 text-emerald-700 shrink-0 stroke-[2.5]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {modalFilteredBanks.length === 0 && (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs text-slate-500">
                    No listed bank matched &ldquo;<strong>{modalSearchQuery}</strong>&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(modalSearchQuery);
                      setIsModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl btn-gradient-glow text-xs font-bold transition-all active:scale-95 touch-manipulation"
                  >
                    <span>Use &ldquo;{modalSearchQuery}&rdquo; as custom lender</span>
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 font-medium">
                Showing <strong>{modalFilteredBanks.length}</strong> institutions
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-10 sm:h-8 min-h-[40px] sm:min-h-[32px] px-4 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
