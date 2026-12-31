"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Check, ChevronDown, X, Search, Grid2X2, Sparkles } from "@/components/icons/SolarIcons";
import {
  SUBSCRIPTION_CATALOG,
  SUBSCRIPTION_CATALOG_GROUPS,
  findSubscriptionCatalogItem,
  type SubscriptionCatalogGroup,
  type SubscriptionCatalogItem,
} from "@/lib/subscriptionCatalog";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

interface SubscriptionServiceSelectorProps {
  value: string;
  websiteUrl?: string;
  onChange: (value: string) => void;
  onSelectCatalogItem?: (item: SubscriptionCatalogItem) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  hasError?: boolean;
}

/**
 * Searchable subscription catalog selector mirroring EMI's grouped BankSelector
 * in the Violet Subscription Management theme.
 */
export function SubscriptionServiceSelector({
  value,
  websiteUrl,
  onChange,
  onSelectCatalogItem,
  placeholder = "Service / Platform (e.g. Netflix)",
  required = false,
  className,
  hasError = false,
}: SubscriptionServiceSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilteringByTyping, setIsFilteringByTyping] = useState(false);
  const [selectedGroup, setSelectedGroup] =
    useState<SubscriptionCatalogGroup>("All");
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const [modalGroup, setModalGroup] =
    useState<SubscriptionCatalogGroup>("All");

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsFilteringByTyping(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const matchedItem = useMemo(
    () => findSubscriptionCatalogItem(value),
    [value]
  );

  const filterList = (query: string, group: SubscriptionCatalogGroup) => {
    const clean = query.trim().toLowerCase();
    return SUBSCRIPTION_CATALOG.filter((item) => {
      if (group !== "All" && item.group !== group) return false;
      if (!clean) return true;
      return (
        item.name.toLowerCase().includes(clean) ||
        item.merchant.toLowerCase().includes(clean) ||
        item.domain.toLowerCase().includes(clean) ||
        item.keywords?.some((kw) => kw.includes(clean))
      );
    });
  };

  const inlineFiltered = useMemo(
    () =>
      filterList(isFilteringByTyping ? value : "", selectedGroup),
    [isFilteringByTyping, value, selectedGroup]
  );

  const modalFiltered = useMemo(
    () => filterList(modalSearchQuery, modalGroup),
    [modalSearchQuery, modalGroup]
  );

  const handleSelectItem = (item: SubscriptionCatalogItem) => {
    onChange(item.merchant);
    onSelectCatalogItem?.(item);
    setIsFilteringByTyping(false);
    setIsOpen(false);
    setIsModalOpen(false);
  };

  const renderCategoryTabs = (
    active: SubscriptionCatalogGroup,
    onSelect: (g: SubscriptionCatalogGroup) => void
  ) => (
    <ScrollFadeRow className="flex items-center gap-1.5 pb-0.5">
      {SUBSCRIPTION_CATALOG_GROUPS.map((grp) => {
        const isActive = active === grp;
        return (
          <button
            key={grp}
            type="button"
            onClick={() => onSelect(grp)}
            className={cn(
              "shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer active:scale-95 touch-manipulation",
              isActive
                ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                : "bg-white text-[#4C3A73] border-[#DDD6FE] hover:border-[#7C3AED] hover:text-[#1E1042] font-semibold"
            )}
          >
            {grp}
          </button>
        );
      })}
    </ScrollFadeRow>
  );

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        {/* Left Service Logo or Placeholder Icon */}
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center">
          {value.trim() ? (
            <SubscriptionLogo
              name={matchedItem?.name || value}
              merchant={matchedItem?.merchant || value}
              websiteUrl={
                matchedItem ? `https://${matchedItem.domain}` : websiteUrl
              }
              size="xs"
            />
          ) : (
            <div className="w-6 h-6 rounded-md bg-violet-50 text-[#6D28D9] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          )}
        </div>

        {!value && (
          <div className="pointer-events-none absolute inset-y-0 left-12 right-14 flex items-center text-[13.5px] sm:text-sm font-medium text-[#7B6B9B] min-w-0">
            <span className="truncate">{placeholder}</span>
            {required && <span className="text-rose-500 font-bold ml-1 shrink-0">*</span>}
          </div>
        )}

        <input
          type="text"
          required={required}
          value={value}
          onFocus={() => {
            setIsFilteringByTyping(false);
            setIsOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsFilteringByTyping(true);
            setIsOpen(true);
          }}
          className={cn(
            "w-full h-13 min-h-[52px] text-[15px] sm:text-sm pl-12 pr-14 bg-transparent border-0 focus:outline-none touch-manipulation",
            hasError ? "text-rose-900 font-semibold" : "text-[#1E1042] font-bold"
          )}
        />

        {/* Right Controls */}
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[#7B6B9B]">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsFilteringByTyping(false);
                setIsOpen(true);
              }}
              className="w-8 h-8 sm:w-7 sm:h-7 hover:text-[#1E1042] rounded-lg hover:bg-[#F3EEFF] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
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
            className="w-8 h-8 sm:w-7 sm:h-7 hover:text-[#1E1042] rounded-lg hover:bg-[#F3EEFF] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            title="Toggle service directory"
          >
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 transition-transform duration-200",
                isOpen && "rotate-180 text-[#6D28D9]"
              )}
            />
          </button>
        </div>
      </div>

      {/* Inline Dropdown inside Grouped Card */}
      {isOpen && (
        <div className="border-t border-[#F3EEFF] bg-[#FAF8FF] animate-dropdown-down">
          <div className="px-3 pt-2.5 pb-2 border-b border-[#F3EEFF]">
            {renderCategoryTabs(selectedGroup, setSelectedGroup)}
          </div>

          <div className="p-2 space-y-1 max-h-60 overflow-y-auto">
            {inlineFiltered.length > 0 ? (
              inlineFiltered.map((item) => {
                const isSelected =
                  value.trim().toLowerCase() === item.merchant.toLowerCase() ||
                  value.trim().toLowerCase() === item.name.toLowerCase();

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className={cn(
                      "w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left text-xs transition-colors cursor-pointer touch-manipulation border",
                      isSelected
                        ? "bg-[#F3EEFF] text-[#1E1042] font-bold border-[#DDD6FE]"
                        : "border-transparent hover:bg-white text-[#4C3A73] font-semibold"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SubscriptionLogo
                        name={item.name}
                        merchant={item.merchant}
                        websiteUrl={`https://${item.domain}`}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <span className="truncate block text-[#1E1042]">{item.name}</span>
                        <span className="text-[10px] font-medium text-[#7B6B9B] truncate block">
                          {item.group}
                          {item.plans?.[0]
                            ? ` • From ${item.plans[0].currency === "USD" ? "$" : "₹"}${item.plans[0].amount}`
                            : ""}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs text-[#7B6B9B]">
                No catalog match — you can add &ldquo;{value.trim()}&rdquo; directly.
              </div>
            )}

            {isFilteringByTyping && value.trim() && !matchedItem && (
              <button
                type="button"
                onClick={() => {
                  setIsFilteringByTyping(false);
                  setIsOpen(false);
                }}
                className="w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left hover:bg-white transition-colors cursor-pointer text-xs text-[#5B21B6] font-bold"
              >
                <div className="w-6 h-6 rounded-full bg-violet-50 border border-violet-200/80 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#6D28D9]" />
                </div>
                <span className="truncate">
                  Use custom service:{" "}
                  <span className="underline">&ldquo;{value.trim()}&rdquo;</span>
                </span>
              </button>
            )}
          </div>

          <div className="px-3 py-2 border-t border-[#F3EEFF] bg-white/80 flex items-center justify-between text-[11px]">
            <span className="text-[#7B6B9B] text-[10px] font-medium">
              {inlineFiltered.length} services shown
            </span>
            <button
              type="button"
              onClick={() => {
                setIsFilteringByTyping(false);
                setIsOpen(false);
                setIsModalOpen(true);
              }}
              className="text-[#5B21B6] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Grid2X2 className="w-3 h-3" />
              <span>Browse All ({SUBSCRIPTION_CATALOG.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Full Service Directory Modal / Bottom Sheet */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1E1042]/45 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F3EFFC] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-[#DDD6FE] shadow-2xl w-full max-w-2xl max-h-[88dvh] sm:max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200 pb-[env(safe-area-inset-bottom)] sm:pb-0"
          >
            <div className="flex sm:hidden justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 bg-[#1E1042]/20 rounded-full" />
            </div>

            <div className="p-4 sm:p-5 border-b border-[#EDE9FE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#DDD6FE] flex items-center justify-center text-[#6D28D9] shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#1E1042]">
                    Subscription Services Catalog
                  </h3>
                  <p className="text-[11px] text-[#7B6B9B]">
                    Pick from {SUBSCRIPTION_CATALOG.length}+ popular streaming, AI, cloud &amp; membership plans.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#7B6B9B] hover:text-[#1E1042] transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 sm:p-4 border-b border-[#EDE9FE] bg-[#FAF8FF] space-y-2.5">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#7B6B9B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  placeholder="Search Netflix, Spotify, ChatGPT, iCloud, JioFiber..."
                  className="w-full h-11 sm:h-9 min-h-[44px] sm:min-h-[36px] pl-9.5 pr-9 text-[16px] sm:text-sm rounded-xl border border-[#DDD6FE] bg-white focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/15 text-[#1E1042] placeholder:text-[#7B6B9B]/65 font-medium touch-manipulation"
                  autoFocus
                />
                {modalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setModalSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B6B9B] hover:text-[#1E1042] p-1 rounded-md"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {renderCategoryTabs(modalGroup, setModalGroup)}
            </div>

            <div className="p-3 sm:p-4 overflow-y-auto max-h-[50vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {modalFiltered.map((item) => {
                  const isSelected =
                    value.trim().toLowerCase() === item.merchant.toLowerCase();
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={cn(
                        "flex items-center justify-between p-3 sm:p-2.5 min-h-[48px] rounded-xl border text-left transition-all cursor-pointer gap-2.5 active:scale-[0.99] touch-manipulation",
                        isSelected
                          ? "bg-[#F3EEFF] border-[#6D28D9] ring-2 ring-[#6D28D9]/15 font-bold"
                          : "bg-white border-[#EDE9FE] hover:bg-[#FAF8FF] hover:border-[#DDD6FE]"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SubscriptionLogo
                          name={item.name}
                          merchant={item.merchant}
                          websiteUrl={`https://${item.domain}`}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#1E1042] block truncate">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-[#7B6B9B] font-medium block truncate">
                            {item.group}
                            {item.plans?.[0]
                              ? ` • ${item.plans[0].currency === "USD" ? "$" : "₹"}${item.plans[0].amount}`
                              : ""}
                          </span>
                        </div>
                      </div>

                      {isSelected && (
                        <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {modalFiltered.length === 0 && modalSearchQuery.trim() && (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs text-[#7B6B9B]">
                    No catalog item matched &ldquo;<strong>{modalSearchQuery}</strong>&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(modalSearchQuery.trim());
                      setIsModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl btn-gradient-violet text-xs font-bold transition-all active:scale-95 touch-manipulation"
                  >
                    <span>Use &ldquo;{modalSearchQuery.trim()}&rdquo; as custom service</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-3.5 border-t border-[#EDE9FE] bg-white/90 flex items-center justify-between text-xs">
              <span className="text-[11px] text-[#7B6B9B] font-medium">
                Showing <strong className="text-[#1E1042]">{modalFiltered.length}</strong> services
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-10 sm:h-8 min-h-[40px] sm:min-h-[32px] px-4 rounded-xl border border-[#DDD6FE] bg-[#F8F5FF] hover:bg-[#F3EEFF] text-[#4C3A73] text-xs font-bold transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
