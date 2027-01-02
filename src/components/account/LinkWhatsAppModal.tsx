"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ExternalLink, RefreshCw, X } from "@/components/icons/SolarIcons";
import { authService } from "@/services/authService";
import { WhatsAppSuccessOverlay } from "@/components/auth/WhatsAppSuccessOverlay";
import {
  CountryCodePicker,
  CountryDialOption,
  resolveCountryFromGeo,
  validateLocalPhone,
} from "@/components/ui/CountryCodePicker";
import { detectGeoPreferences, fetchGeoIpPreferences } from "@/lib/currencyTimezoneData";

const emptySubscribe = () => () => {};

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

interface LinkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLinked: (phone: string) => void;
}

export function LinkWhatsAppModal({ isOpen, onClose, onLinked }: LinkWhatsAppModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const initialCountry = useMemo(() => {
    const geo = detectGeoPreferences();
    return resolveCountryFromGeo(geo.country, geo.currency);
  }, []);

  const [step, setStep] = useState<"input" | "waiting" | "verified" | "error">("input");
  const [selectedCountry, setSelectedCountry] = useState<CountryDialOption>(initialCountry);
  const [hasManualCountry, setHasManualCountry] = useState(false);
  const [phoneDigits, setPhoneDigits] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [linkedPhone, setLinkedPhone] = useState("");

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingSuccessRef = useRef(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const clearPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen || hasManualCountry) return;
    let cancelled = false;
    fetchGeoIpPreferences().then((geo) => {
      if (cancelled || !geo || hasManualCountry) return;
      setSelectedCountry(resolveCountryFromGeo(geo.country, geo.currency));
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, hasManualCountry]);

  useEffect(() => {
    if (!isOpen) {
      clearPolling();
      pendingSuccessRef.current = false;
      setStep("input");
      setPhoneDigits("");
      setError(null);
      setIsSubmitting(false);
      setVerificationId(null);
      setCode(null);
      setWaUrl(null);
      setSecondsLeft(0);
      setLinkedPhone("");
    }
    return () => clearPolling();
  }, [isOpen]);

  useEffect(() => {
    if (step !== "waiting" || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (step !== "waiting" || !verificationId) {
      clearPolling();
      return;
    }

    const triggerIfVisible = () => {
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
        triggerIfVisible();
        return;
      }
      try {
        const res = await authService.checkWhatsAppAuthStatus(verificationId);
        if (res.status === "verified") {
          clearPolling();
          const savedPhone =
            (res.user as { phone?: string | null } | undefined)?.phone ||
            `${selectedCountry.dial.replace(/\D/g, "")}${phoneDigits}`;
          setLinkedPhone(savedPhone);
          pendingSuccessRef.current = true;
          triggerIfVisible();
        } else if (res.status === "mismatch" || res.status === "expired" || res.status === "consumed") {
          clearPolling();
          setError(
            res.message ||
              (res.status === "mismatch"
                ? "The WhatsApp message came from a different number."
                : "This verification code has expired. Please try again.")
          );
          setStep("error");
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const handleReturn = () => {
      if (pendingSuccessRef.current) {
        triggerIfVisible();
      } else if (document.visibilityState === "visible") {
        void poll();
      }
    };

    document.addEventListener("visibilitychange", handleReturn);
    window.addEventListener("focus", handleReturn);
    pollTimerRef.current = setInterval(poll, 3000);

    return () => {
      clearPolling();
      document.removeEventListener("visibilitychange", handleReturn);
      window.removeEventListener("focus", handleReturn);
    };
  }, [step, verificationId, selectedCountry.dial, phoneDigits]);

  if (!isOpen || !mounted) return null;

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const localDigits = phoneDigits.replace(/\D/g, "");
    const validationErr = validateLocalPhone(localDigits, selectedCountry);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    const fullPhone = `${selectedCountry.dial}${localDigits}`;
    setIsSubmitting(true);

    let waWindow: Window | null = null;
    try {
      waWindow = window.open("", "_blank");
    } catch {
      waWindow = null;
    }

    try {
      const data = await authService.startWhatsAppAuth({
        phone: fullPhone,
        purpose: "link_phone",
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
            // Fallback link handles blocked popups
          }
        }
      } else {
        waWindow?.close();
      }
    } catch (err: unknown) {
      waWindow?.close();
      const errorObj = err as {
        response?: { data?: { message?: string; errors?: { phone?: string[] } } };
      };
      setError(
        errorObj.response?.data?.errors?.phone?.[0] ||
          errorObj.response?.data?.message ||
          "Could not start WhatsApp verification. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === "verified") {
    return (
      <WhatsAppSuccessOverlay
        phone={linkedPhone ? `+${linkedPhone.replace(/^\+/, "")}` : undefined}
        title="WhatsApp Linked!"
        subtitle="You can now sign in to this account using WhatsApp too."
        footerLabel="Returning to your account…"
        durationMs={2100}
        onComplete={() => {
          onLinked(linkedPhone);
          onClose();
        }}
      />
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${mins}:${secs.toString().padStart(2, "0")}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-visible p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 animate-sheet-up sm:animate-popup-enter space-y-4 bg-[#FAF8F4] border-[#E7E5E0]"
      >
        <div className="w-10 h-1 rounded-full mx-auto sm:hidden bg-[#141210]/15" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
              <WhatsAppLogo className="w-5.5 h-5.5" />
            </div>
            <div>
              <h3 className="text-[15px] font-black leading-tight text-[#141210]">
                Link WhatsApp Number
              </h3>
              <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                Sign in to this same account later using WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="w-9 h-9 rounded-[12px] bg-white text-stone-500 hover:text-[#141210] border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === "input" && (
          <form onSubmit={handleStart} className="space-y-3">
            <div className="relative flex items-center w-full min-h-[44px] h-11 rounded-xl border border-amber-300/90 bg-white focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-500/20">
              <CountryCodePicker
                value={selectedCountry}
                theme="amber"
                onChange={(c) => {
                  setSelectedCountry(c);
                  setHasManualCountry(true);
                  setPhoneDigits((prev) => prev.replace(/\D/g, "").slice(0, c.maxDigits));
                  setError(null);
                }}
                onAfterSelect={() => phoneInputRef.current?.focus()}
              />

              <div className="w-px h-5 bg-amber-300/60 shrink-0" />

              <input
                ref={phoneInputRef}
                type="tel"
                inputMode="numeric"
                autoFocus
                maxLength={selectedCountry.maxDigits}
                value={phoneDigits}
                onChange={(e) => {
                  let cleaned = e.target.value.replace(/\D/g, "");
                  const dialDigits = selectedCountry.dial.replace(/\D/g, "");
                  if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith(dialDigits)) {
                    cleaned = cleaned.slice(dialDigits.length);
                  }
                  if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith("0")) {
                    cleaned = cleaned.replace(/^0+/, "");
                  }
                  setPhoneDigits(cleaned.slice(0, selectedCountry.maxDigits));
                  if (error) setError(null);
                }}
                placeholder="WhatsApp number"
                className="flex-1 min-w-0 h-full px-3 bg-transparent text-[15px] sm:text-[13.5px] font-bold text-[#141210] placeholder:text-stone-400 placeholder:font-normal focus:outline-none tabular-nums"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2 text-rose-700 text-[11.5px] font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] h-11 rounded-full bg-[#141210] hover:bg-[#292524] text-white text-xs font-bold shadow-md shadow-stone-900/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Starting...</span>
                </>
              ) : (
                <span>Verify on WhatsApp</span>
              )}
            </button>
          </form>
        )}

        {step === "waiting" && (
          <div className="space-y-3">
            <div className="rounded-xl bg-white border border-amber-200/80 p-3 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 text-stone-700 font-semibold min-w-0">
                <span className="w-3.5 h-3.5 border-2 border-amber-500/30 border-t-amber-700 rounded-full animate-spin shrink-0" />
                <span className="truncate">
                  Waiting for <span className="font-mono font-extrabold text-[#141210]">VERIFY {code}</span>…
                </span>
              </span>
              <span className="font-mono font-bold text-amber-800 tabular-nums shrink-0">{formattedTime}</span>
            </div>

            <div className="flex items-center justify-center gap-1 text-xs">
              <span className="text-stone-500 font-medium">Didn&apos;t open?</span>
              <a
                href={waUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-extrabold text-[#B45309] hover:text-[#92400E] underline underline-offset-2"
              >
                <span>Open WhatsApp again</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {step === "error" && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error || "Verification failed."}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep("input");
              }}
              className="w-full h-10 rounded-full bg-[#141210] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
