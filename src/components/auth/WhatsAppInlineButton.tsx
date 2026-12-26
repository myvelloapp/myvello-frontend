"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  RefreshCw,
  X,
} from "lucide-react";
import { authService } from "@/services/authService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { WhatsAppSuccessOverlay } from "@/components/auth/WhatsAppSuccessOverlay";
import {
  detectGeoPreferences,
  fetchGeoIpPreferences,
} from "@/lib/currencyTimezoneData";
import { cn } from "@/lib/utils";
import { resolvePostAuthDestination } from "@/lib/postAuthRedirect";

interface CountryDialOption {
  iso: string;
  name: string;
  dial: string;
  flag: string;
  currency: string;
  minDigits: number;
  maxDigits: number;
  example: string;
}

const COUNTRY_DIAL_CODES: CountryDialOption[] = [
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

function validateLocalPhone(digits: string, country: CountryDialOption): string | null {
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

function resolveCountryFromGeo(country?: string, currency?: string): CountryDialOption {
  const countryLower = (country || "").toLowerCase().trim();
  if (countryLower) {
    const byName = COUNTRY_DIAL_CODES.find(
      (c) =>
        c.name.toLowerCase() === countryLower ||
        countryLower.includes(c.name.toLowerCase()) ||
        (countryLower === "united arab emirates" && c.iso === "AE")
    );
    if (byName) return byName;
  }
  if (currency) {
    const byCurrency = COUNTRY_DIAL_CODES.find(
      (c) => c.currency.toUpperCase() === currency.toUpperCase()
    );
    if (byCurrency) return byCurrency;
  }
  return COUNTRY_DIAL_CODES[0]; // Default India (+91)
}

function CountryFlag({ iso, name }: { iso: string; name: string }) {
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

function WhatsAppLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#25D366"
        d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
      />
      <path
        fill="#FFFFFF"
        d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"
      />
    </svg>
  );
}

/**
 * Official WhatsApp-style filled paper-plane Send icon.
 */
function WhatsAppSendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

type InlineStep = "idle" | "input" | "waiting" | "verified" | "error";

interface WhatsAppInlineButtonProps {
  mode: "login" | "register";
}

export function WhatsAppInlineButton({ mode }: WhatsAppInlineButtonProps) {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const initialCountry = useMemo(() => {
    const geo = detectGeoPreferences();
    return resolveCountryFromGeo(geo.country, geo.currency);
  }, []);

  const [step, setStep] = useState<InlineStep>("idle");
  const [selectedCountry, setSelectedCountry] =
    useState<CountryDialOption>(initialCountry);
  const [hasManualCountry, setHasManualCountry] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [phoneDigits, setPhoneDigits] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isNewUser, setIsNewUser] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingSuccessRef = useRef(false);
  const countryDropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const clearPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // Refine country code asynchronously using existing IP geo detection
  useEffect(() => {
    if (hasManualCountry) return;
    let cancelled = false;
    fetchGeoIpPreferences().then((geo) => {
      if (cancelled || !geo || hasManualCountry) return;
      setSelectedCountry(resolveCountryFromGeo(geo.country, geo.currency));
    });
    return () => {
      cancelled = true;
    };
  }, [hasManualCountry]);

  // Close country dropdown on outside click
  useEffect(() => {
    if (!isCountryOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCountryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isCountryOpen]);

  // Countdown timer (single interval per waiting session instead of recreating every second)
  useEffect(() => {
    if (step !== "waiting") return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [step]);

  // Poll GET /api/v1/auth/whatsapp/status/{id} every 3 seconds
  // Wait until user actually returns to this tab/window before playing the celebration overlay
  useEffect(() => {
    if (step !== "waiting" || !verificationId) {
      clearPolling();
      return;
    }

    const triggerCelebrationIfVisible = () => {
      if (!pendingSuccessRef.current) return;
      const isVisible = document.visibilityState === "visible";
      const isFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
      if (isVisible && isFocused) {
        pendingSuccessRef.current = false;
        clearPolling();
        setStep("verified");
      }
    };

    const poll = async () => {
      if (pendingSuccessRef.current) {
        triggerCelebrationIfVisible();
        return;
      }
      try {
        const res = await authService.checkWhatsAppAuthStatus(verificationId);
        if (res.status === "verified") {
          clearPolling();
          setIsNewUser(Boolean(res.is_new_user));
          pendingSuccessRef.current = true;
          triggerCelebrationIfVisible();
        } else if (
          res.status === "mismatch" ||
          res.status === "expired" ||
          res.status === "consumed"
        ) {
          clearPolling();
          setErrorMessage(
            res.message ||
              (res.status === "mismatch"
                ? "Message came from a different WhatsApp number."
                : "Code expired. Please try again.")
          );
          setStep("error");
        }
      } catch {
        // Ignore transient network errors and retry on next interval
      }
    };

    const handleReturnToTab = () => {
      if (pendingSuccessRef.current) {
        triggerCelebrationIfVisible();
      } else if (document.visibilityState === "visible") {
        void poll();
      }
    };

    document.addEventListener("visibilitychange", handleReturnToTab);
    window.addEventListener("focus", handleReturnToTab);
    pollTimerRef.current = setInterval(poll, 3000);

    return () => {
      clearPolling();
      document.removeEventListener("visibilitychange", handleReturnToTab);
      window.removeEventListener("focus", handleReturnToTab);
    };
  }, [step, verificationId]);

  const handleSuccessComplete = async () => {
    await refreshUser();
    router.replace(resolvePostAuthDestination("/dashboard"));
  };

  useEffect(() => () => clearPolling(), []);

  const handleOpenInline = () => {
    setErrorMessage(null);
    setStep("input");
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleCancel = () => {
    clearPolling();
    pendingSuccessRef.current = false;
    setIsCountryOpen(false);
    setErrorMessage(null);
    setVerificationId(null);
    setCode(null);
    setWaUrl(null);
    setIsNewUser(false);
    setStep("idle");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const localDigits = phoneDigits.replace(/\D/g, "");
    const validationErr = validateLocalPhone(localDigits, selectedCountry);
    if (validationErr) {
      setErrorMessage(validationErr);
      return;
    }

    const fullPhone = `${selectedCountry.dial}${localDigits}`;
    setIsSubmitting(true);

    // Pre-open tab synchronously inside user gesture so iOS Safari/mobile popup blockers allow it
    let waWindow: Window | null = null;
    try {
      waWindow = window.open("", "_blank");
    } catch {
      waWindow = null;
    }

    try {
      const data = await authService.startWhatsAppAuth({
        phone: fullPhone,
        purpose: "auth",
      });
      setVerificationId(data.verification_id);
      setCode(data.code);
      setWaUrl(data.wa_url);
      setSecondsLeft(data.ttl_seconds || 600);
      setStep("waiting");

      if (data.wa_url) {
        if (waWindow && !waWindow.closed) {
          try {
            waWindow.opener = null;
            waWindow.location.href = data.wa_url;
          } catch {
            waWindow.close();
          }
        } else {
          try {
            window.open(data.wa_url, "_blank", "noopener,noreferrer");
          } catch {
            // Fallback link in waiting state handles blocked popups
          }
        }
      } else {
        waWindow?.close();
      }
    } catch (err: unknown) {
      waWindow?.close();
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(
        errorObj.response?.data?.message ||
          "Could not start WhatsApp verification. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${mins}:${secs.toString().padStart(2, "0")}`;

  // Idle: exact light bordered Amber button matching the Google button style
  if (step === "idle") {
    return (
      <button
        type="button"
        onClick={handleOpenInline}
        className="w-full min-h-[48px] sm:min-h-[44px] h-[48px] sm:h-11 flex items-center justify-center gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 hover:bg-amber-100/70 hover:border-amber-400 text-[#141210] text-[13.5px] sm:text-sm font-extrabold shadow-2xs transition-all cursor-pointer active:scale-[0.98] touch-manipulation"
      >
        <WhatsAppLogo className="w-[18px] h-[18px] shrink-0" />
        <span className="font-extrabold">
          {mode === "register" ? "Continue with WhatsApp" : "Continue with WhatsApp"}
        </span>
      </button>
    );
  }

  // Inline Input: Country Code (geo-detected) + Phone Number + WhatsApp Send Icon Button
  if (step === "input") {
    return (
      <div className="space-y-1.5 animate-dropdown-down">
        <form
          onSubmit={handleSubmit}
          className={cn(
            "relative flex items-center w-full min-h-[50px] sm:min-h-[44px] h-[50px] sm:h-11 rounded-xl border bg-amber-50/50 transition-all shadow-2xs",
            errorMessage
              ? "border-rose-400 ring-2 ring-rose-500/15"
              : "border-amber-300/90 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-500/20 focus-within:bg-white"
          )}
        >
          {/* Country Code Dropdown (Geo-Detected) */}
          <div ref={countryDropdownRef} className="relative h-full shrink-0">
            <button
              type="button"
              onClick={() => setIsCountryOpen((v) => !v)}
              aria-label="Select country code"
              className="h-full pl-3 sm:pl-2.5 pr-2 sm:pr-1.5 flex items-center gap-1.5 sm:gap-1 text-[13px] sm:text-xs font-extrabold text-[#141210] hover:bg-amber-100/60 rounded-l-[11px] transition-colors cursor-pointer touch-manipulation"
            >
              <CountryFlag iso={selectedCountry.iso} name={selectedCountry.name} />
              <span className="tabular-nums">{selectedCountry.dial}</span>
              <ChevronDown
                className={cn(
                  "w-3 h-3 text-stone-500 transition-transform",
                  isCountryOpen && "rotate-180 text-amber-700"
                )}
              />
            </button>

            {isCountryOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-50 w-56 max-h-56 overflow-y-auto bg-white rounded-xl border border-amber-200/80 shadow-[0_14px_32px_-8px_rgba(20,18,16,0.2)] p-1 space-y-0.5 animate-dropdown-down">
                {COUNTRY_DIAL_CODES.map((c) => {
                  const active = c.iso === selectedCountry.iso;
                  return (
                    <button
                      key={c.iso}
                      type="button"
                      onClick={() => {
                        setSelectedCountry(c);
                        setHasManualCountry(true);
                        setPhoneDigits((prev) => prev.replace(/\D/g, "").slice(0, c.maxDigits));
                        setErrorMessage(null);
                        setIsCountryOpen(false);
                        inputRef.current?.focus();
                      }}
                      className={cn(
                        "w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer",
                        active
                          ? "bg-amber-50 text-[#141210] font-bold border border-amber-200/70"
                          : "hover:bg-stone-50 text-stone-700 font-semibold"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CountryFlag iso={c.iso} name={c.name} />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-stone-500 shrink-0 tabular-nums">
                        {c.dial}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="w-px h-5 bg-amber-300/60 shrink-0" />

          {/* Phone Number Input (Strict digits & country max length) */}
          <input
            ref={inputRef}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={selectedCountry.maxDigits}
            value={phoneDigits}
            onChange={(e) => {
              let cleaned = e.target.value.replace(/\D/g, "");
              const dialDigits = selectedCountry.dial.replace(/\D/g, "");
              // Strip pasted country code if user pastes full +91XXXXXXXXXX
              if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith(dialDigits)) {
                cleaned = cleaned.slice(dialDigits.length);
              }
              // Strip single leading zero when pasted locally
              if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith("0")) {
                cleaned = cleaned.replace(/^0+/, "");
              }
              setPhoneDigits(cleaned.slice(0, selectedCountry.maxDigits));
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="WhatsApp number"
            className="flex-1 min-w-0 h-full px-3 sm:px-2.5 bg-transparent text-[16px] sm:text-[13px] font-bold text-[#141210] placeholder:text-stone-400 placeholder:font-medium focus:outline-none tabular-nums"
          />

          {/* Close / Cancel tiny icon */}
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Cancel WhatsApp login"
            className="w-8 h-8 sm:w-7 sm:h-7 mr-1 rounded-full hover:bg-stone-200/60 text-stone-400 hover:text-stone-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-manipulation"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>

          {/* Right-side WhatsApp Paper-Plane Send Icon Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Send WhatsApp verification"
            title="Send verification code on WhatsApp"
            className="w-9.5 h-9.5 sm:w-9 sm:h-9 mr-1 rounded-[9px] bg-[#25D366] hover:bg-[#1FB857] text-white flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-60 active:scale-95 transition-all shrink-0 touch-manipulation"
          >
            {isSubmitting ? (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <WhatsAppSendIcon className="w-4 h-4 translate-x-[0.5px]" />
            )}
          </button>
        </form>

        {errorMessage && (
          <div className="flex items-center gap-1.5 text-[#F43F5E] text-[11px] font-semibold px-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    );
  }

  // Inline Waiting State (WhatsApp auto-opened; compact fallback link shown)
  if (step === "waiting") {
    return (
      <div className="rounded-xl border border-amber-300/80 bg-amber-50/70 p-3 space-y-2 animate-dropdown-down">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <WhatsAppLogo className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[11px] font-extrabold text-[#141210] truncate">
              {selectedCountry.dial} {phoneDigits}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-amber-800 bg-white border border-amber-200/80 rounded-full px-2 py-0.5 tabular-nums shrink-0">
            {formattedTime}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] px-0.5">
          <span className="flex items-center gap-1.5 text-stone-700 font-semibold">
            <span className="w-3 h-3 border-2 border-amber-500/30 border-t-amber-700 rounded-full animate-spin shrink-0" />
            <span>
              Waiting for{" "}
              <span className="font-mono font-extrabold text-[#141210]">
                VERIFY {code}
              </span>
              …
            </span>
          </span>
          <button
            type="button"
            onClick={handleCancel}
            className="font-bold text-amber-800 hover:text-[#141210] cursor-pointer shrink-0"
          >
            Change
          </button>
        </div>

        <div className="pt-1 border-t border-amber-200/70 flex items-center justify-center gap-1 text-[11px]">
          <span className="text-stone-500 font-medium">Didn&apos;t open?</span>
          <a
            href={waUrl || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-extrabold text-[#128C7E] hover:text-[#075E54] underline underline-offset-2 transition-colors"
          >
            <span>Open WhatsApp again</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    );
  }

  // Verified State — Full-screen PhonePe-style green celebration overlay
  if (step === "verified") {
    return (
      <>
        <div className="w-full min-h-[48px] sm:min-h-[44px] h-[48px] sm:h-11 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-900 text-[13px] sm:text-xs font-extrabold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>WhatsApp Verified!</span>
        </div>
        <WhatsAppSuccessOverlay
          phone={`${selectedCountry.dial} ${phoneDigits}`}
          isNewUser={isNewUser}
          onComplete={handleSuccessComplete}
        />
      </>
    );
  }

  // Error State
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 space-y-2 animate-dropdown-down">
      <div className="flex items-start gap-2 text-rose-700 text-[11.5px] font-semibold">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{errorMessage || "Verification failed."}</span>
      </div>
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setStep("input");
        }}
        className="w-full h-11 sm:h-9 rounded-lg btn-gradient-obsidian text-white text-sm sm:text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Try Again</span>
      </button>
    </div>
  );
}
