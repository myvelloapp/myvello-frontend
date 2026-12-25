"use client";

import React, { useState, useMemo, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";
import { profileService } from "@/services/profileService";
import { InlineSelectorDrawer } from "@/components/common/InlineSelectorDrawer";
import {
  formatLocalTime,
  formatTimezoneLabel,
  getAllWorldCurrencies,
  getAllWorldTimezones,
  getCurrencyInfo,
  getCurrencySymbol,
  detectGeoPreferences,
  fetchGeoIpPreferences,
  normalizeTimezoneAlias,
  DetectedGeoInfo,
} from "@/lib/currencyTimezoneData";
import { cn } from "@/lib/utils";
import { consumePostAuthRedirect } from "@/lib/postAuthRedirect";

const emptySubscribe = () => () => {};

function AutoBadge({ label = "Auto", title }: { label?: string; title?: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold leading-none shrink-0"
    >
      <Sparkles className="w-2.5 h-2.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

/**
 * First-time sign-in onboarding bottom sheet for confirming regional currency and time zone.
 * Matches Myvello's #FDFBF7 Obsidian & Warm Amber/Gold dashboard base theme.
 */
export function CurrencyOnboardingModal() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const initialGeo = useMemo(() => {
    const geo = detectGeoPreferences();
    return {
      ...geo,
      timezone: normalizeTimezoneAlias(geo.timezone, geo.currency),
    };
  }, []);

  const [customSelection, setCustomSelection] = useState<{
    currency?: string;
    timezone?: string;
  }>({});
  const [ipGeo, setIpGeo] = useState<DetectedGeoInfo | null>(null);

  const detectedGeo = ipGeo ?? initialGeo;
  const hasSavedNonDefault = Boolean(
    user?.preferred_currency && user.preferred_currency !== "INR"
  );
  const selectedCurrency =
    customSelection.currency ??
    (hasSavedNonDefault ? user!.preferred_currency : detectedGeo.currency);
  const selectedTimezone =
    customSelection.timezone ??
    (hasSavedNonDefault && user?.timezone
      ? normalizeTimezoneAlias(user.timezone, selectedCurrency)
      : detectedGeo.timezone);

  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const [isTimezoneOpen, setIsTimezoneOpen] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState("");

  const [currentTime, setCurrentTime] = useState<string>(() =>
    formatLocalTime(initialGeo.timezone)
  );
  const [alignNotice, setAlignNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRedetecting, setIsRedetecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const alignNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (alignNoticeTimerRef.current) {
        clearTimeout(alignNoticeTimerRef.current);
      }
    };
  }, []);

  const showAlignNotice = (message: string) => {
    setAlignNotice(message);
    if (alignNoticeTimerRef.current) {
      clearTimeout(alignNoticeTimerRef.current);
    }
    alignNoticeTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setAlignNotice(null);
      }
    }, 3000);
  };

  // Refine asynchronously with IP geolocation when using default/browser geo
  useEffect(() => {
    if (!user || user.has_completed_onboarding || hasSavedNonDefault) return;

    let cancelled = false;
    fetchGeoIpPreferences().then((fetchedIpGeo) => {
      if (cancelled || !fetchedIpGeo || !fetchedIpGeo.currency) return;
      const cleanTz = normalizeTimezoneAlias(
        fetchedIpGeo.timezone,
        fetchedIpGeo.currency
      );
      setIpGeo({ ...fetchedIpGeo, timezone: cleanTz });
    });

    return () => {
      cancelled = true;
    };
  }, [user, hasSavedNonDefault]);

  // Keep live local time preview ticking every second while visible
  useEffect(() => {
    if (!mounted || !user || user.has_completed_onboarding) return;
    const tick = () => setCurrentTime(formatLocalTime(selectedTimezone));
    const initId = requestAnimationFrame(tick);
    const interval = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(initId);
      clearInterval(interval);
    };
  }, [mounted, user, selectedTimezone]);

  const currencyInfo = useMemo(() => {
    return (
      getCurrencyInfo(selectedCurrency) || {
        code: selectedCurrency || "INR",
        name: selectedCurrency || "Indian Rupee",
        symbol: getCurrencySymbol(selectedCurrency),
      }
    );
  }, [selectedCurrency]);

  const selectedTimezoneLabel = useMemo(
    () => formatTimezoneLabel(selectedTimezone),
    [selectedTimezone]
  );

  const currencyOptions = useMemo(() => {
    if (!isCurrencyOpen) return [];
    return getAllWorldCurrencies().map((c) => ({
      value: c.code,
      label: `${c.code} (${c.symbol}) — ${c.name}`,
      badge: c.flag,
    }));
  }, [isCurrencyOpen]);

  const timezoneOptions = useMemo(() => {
    if (!isTimezoneOpen) return [];
    return getAllWorldTimezones(selectedCurrency).map((t) => ({
      value: t.value,
      label: t.label,
      badge: t.badge,
    }));
  }, [isTimezoneOpen, selectedCurrency]);

  const filteredCurrencyOptions = useMemo(() => {
    if (!isCurrencyOpen) return [];
    const q = currencySearch.toLowerCase().trim();
    if (!q) return currencyOptions;
    return currencyOptions.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q)
    );
  }, [isCurrencyOpen, currencyOptions, currencySearch]);

  const filteredTimezoneOptions = useMemo(() => {
    if (!isTimezoneOpen) return [];
    const q = timezoneSearch.toLowerCase().trim();
    if (!q) return timezoneOptions;
    return timezoneOptions.filter(
      (tz) =>
        tz.label.toLowerCase().includes(q) ||
        tz.value.toLowerCase().includes(q) ||
        (tz.badge && tz.badge.toLowerCase().includes(q))
    );
  }, [isTimezoneOpen, timezoneOptions, timezoneSearch]);

  const handleCurrencyChange = (newCurrency: string) => {
    const nextTz = normalizeTimezoneAlias(
      newCurrency === detectedGeo.currency ? detectedGeo.timezone : undefined,
      newCurrency
    );
    setCustomSelection({
      currency: newCurrency,
      timezone: nextTz || selectedTimezone,
    });
    if (nextTz) {
      showAlignNotice(`Timezone auto-aligned to ${nextTz.replace(/_/g, " ")}`);
    }
  };

  const handleRedetectRegion = async () => {
    if (isRedetecting) return;
    setIsRedetecting(true);
    setErrorMessage(null);
    setIsCurrencyOpen(false);
    setIsTimezoneOpen(false);
    setCustomSelection({});

    const browserGeo = detectGeoPreferences();
    const browserCleanTz = normalizeTimezoneAlias(browserGeo.timezone, browserGeo.currency);

    try {
      const fetchedIpGeo = await fetchGeoIpPreferences();
      if (!isMountedRef.current) return;
      if (fetchedIpGeo && fetchedIpGeo.currency) {
        const cleanTz = normalizeTimezoneAlias(
          fetchedIpGeo.timezone,
          fetchedIpGeo.currency
        );
        setIpGeo({ ...fetchedIpGeo, timezone: cleanTz });
        showAlignNotice(
          `Auto-detected ${fetchedIpGeo.country || fetchedIpGeo.currency} • ${cleanTz.replace(/_/g, " ")}`
        );
      } else {
        setIpGeo({ ...browserGeo, timezone: browserCleanTz });
        showAlignNotice(
          `Auto-detected ${browserGeo.currency} • ${browserCleanTz.replace(/_/g, " ")}`
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsRedetecting(false);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await profileService.completeOnboarding({
        preferred_currency: selectedCurrency,
        timezone: selectedTimezone,
      });
      await refreshUser();
      const pendingDest = consumePostAuthRedirect("");
      if (pendingDest) {
        router.push(pendingDest);
      } else if (typeof window !== "undefined" && window.location.pathname.startsWith("/account/billing")) {
        // Stay right on the selected Plan & Billing checkout page
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(
        errorObj.response?.data?.message || "Could not save preferences. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted || !user || user.has_completed_onboarding) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-950/60 backdrop-blur-xs animate-popup-backdrop select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-currency-title"
    >
      <div className="relative w-full sm:max-w-lg bg-[#FDFBF7] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-amber-200/75 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter">
        {/* Sheet Top Header */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
          <div className="w-10 h-1 bg-[#141210]/15 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="space-y-1">
            <h2
              id="onboarding-currency-title"
              className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#141210] leading-tight"
            >
              Set Your Currency &amp; Region
            </h2>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Powers your EMI calculations, payment schedules, and reminder alerts.
            </p>
          </div>
        </div>

        {/* Scrollable Sheet Body + Sticky Footer */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-3 space-y-3">
            {/* Detected Location Banner Pill */}
            {detectedGeo && (
              <div className="bg-white rounded-[20px] border border-amber-200/75 shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)] p-3.5 flex items-center gap-2.5 animate-emi-loan-in">
                <div className="w-8 h-8 rounded-[10px] bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-[#141210] leading-snug">
                      Detected{" "}
                      {detectedGeo.country ? `${detectedGeo.country} • ` : ""}
                      {detectedGeo.currency} ({getCurrencySymbol(detectedGeo.currency)})
                    </span>
                    <AutoBadge title="Auto-detected from your location" />
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
                    {detectedGeo.timezone.replace(/_/g, " ")} — customize anytime below
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRedetectRegion}
                  disabled={isRedetecting}
                  title="Re-detect location, currency & timezone"
                  aria-label="Re-detect location, currency and timezone"
                  className="w-8 h-8 rounded-full hover:bg-amber-50 text-slate-400 hover:text-amber-700 flex items-center justify-center transition-colors cursor-pointer touch-manipulation shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={cn("w-4 h-4", isRedetecting && "animate-spin text-amber-700")} />
                </button>
              </div>
            )}

            {/* Inline Feedback / Auto-Align Notice */}
            {alignNotice && (
              <div className="p-3 rounded-[16px] bg-amber-50 border border-amber-200/90 text-amber-800 text-xs font-bold flex items-center gap-2 animate-emi-stat-in">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-700" />
                <span>{alignNotice}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-emi-stat-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Main White Key-Value Card (Matches Settings & Receipt Card Standard) */}
            <div
              style={{ animationDelay: "40ms" }}
              className="bg-white rounded-[22px] border border-amber-200/75 shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)] divide-y divide-stone-100 px-4 sm:px-6 animate-emi-loan-in"
            >
              {/* Row 1: Currency * */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTimezoneOpen(false);
                    setIsCurrencyOpen((prev) => !prev);
                  }}
                  aria-expanded={isCurrencyOpen}
                  className="w-full min-h-[54px] py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer touch-manipulation"
                >
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs sm:text-[13px] font-medium text-slate-500">
                      Currency
                    </span>
                    <span className="text-rose-500 font-bold text-xs">*</span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                    <span className="text-[14px] sm:text-[15px] font-black text-[#141210] truncate">
                      {currencyInfo.code} ({currencyInfo.symbol})
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                        isCurrencyOpen && "rotate-180 text-amber-700"
                      )}
                    />
                  </div>
                </button>

                {isCurrencyOpen && (
                  <InlineSelectorDrawer
                    options={filteredCurrencyOptions}
                    selectedValue={selectedCurrency}
                    searchQuery={currencySearch}
                    onSearchChange={setCurrencySearch}
                    searchPlaceholder="Search 160+ world currencies..."
                    emptyText="No matching currency found."
                    badgePlacement="left"
                    theme="obsidian"
                    onSelect={(val) => {
                      handleCurrencyChange(val);
                      setIsCurrencyOpen(false);
                      setCurrencySearch("");
                    }}
                  />
                )}
              </div>

              {/* Row 2: Timezone * */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCurrencyOpen(false);
                    setIsTimezoneOpen((prev) => !prev);
                  }}
                  aria-expanded={isTimezoneOpen}
                  className="w-full min-h-[54px] py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer touch-manipulation"
                >
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs sm:text-[13px] font-medium text-slate-500">
                      Timezone
                    </span>
                    <span className="text-rose-500 font-bold text-xs">*</span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                    <span className="text-[13.5px] sm:text-[14px] font-bold text-[#141210] truncate">
                      {selectedTimezoneLabel}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                        isTimezoneOpen && "rotate-180 text-amber-700"
                      )}
                    />
                  </div>
                </button>

                {isTimezoneOpen && (
                  <InlineSelectorDrawer
                    options={filteredTimezoneOptions}
                    selectedValue={selectedTimezone}
                    searchQuery={timezoneSearch}
                    onSearchChange={setTimezoneSearch}
                    searchPlaceholder="Search city, region, or GMT offset..."
                    emptyText="No matching timezone found."
                    badgePlacement="right"
                    theme="obsidian"
                    onSelect={(val) => {
                      setCustomSelection((prev) => ({ ...prev, timezone: val }));
                      setIsTimezoneOpen(false);
                      setTimezoneSearch("");
                    }}
                  />
                )}
              </div>

              {/* Row 3: Live Local Time & Currency Preview */}
              <div className="min-h-[52px] py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full bg-amber-600 animate-pulse shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="text-xs sm:text-[13px] font-medium text-slate-500 block">
                      Local Time
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium truncate block">
                      {currencyInfo.name}
                    </span>
                  </div>
                </div>

                <span className="text-xs sm:text-[13px] font-black font-mono text-amber-800 tabular-nums shrink-0">
                  {currentTime || "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Sticky Primary Footer CTA */}
          <div className="px-4 sm:px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 shrink-0">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[46px] h-11.5 rounded-full btn-gradient-obsidian text-white text-xs sm:text-sm font-bold shadow-lg shadow-amber-700/25 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2 touch-manipulation disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving Preferences...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Confirm &amp; Continue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export default CurrencyOnboardingModal;
