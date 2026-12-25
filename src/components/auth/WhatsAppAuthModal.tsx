"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { authService } from "@/services/authService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { resolvePostAuthDestination } from "@/lib/postAuthRedirect";
import { WhatsAppSuccessOverlay } from "@/components/auth/WhatsAppSuccessOverlay";

interface WhatsAppAuthModalProps {
  isOpen: boolean;
  mode: "login" | "register";
  onClose: () => void;
}

type ModalStep = "input" | "waiting" | "verified" | "error";

export function WhatsAppAuthModal({
  isOpen,
  mode,
  onClose,
}: WhatsAppAuthModalProps) {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [step, setStep] = useState<ModalStep>("input");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+91 ");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isNewUser, setIsNewUser] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingSuccessRef = useRef(false);

  const clearPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      clearPolling();
      pendingSuccessRef.current = false;
      setStep("input");
      setErrorMessage(null);
      setVerificationId(null);
      setCode(null);
      setWaUrl(null);
      setSecondsLeft(0);
      setIsNewUser(false);
    }
    return () => clearPolling();
  }, [isOpen]);

  // Countdown timer during waiting step
  useEffect(() => {
    if (step !== "waiting" || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [step, secondsLeft]);

  // Poll GET /api/v1/auth/whatsapp/status/{id} every 3 seconds
  // Wait until user returns to this tab/window before playing the celebration overlay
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
        } else if (res.status === "mismatch" || res.status === "expired" || res.status === "consumed") {
          clearPolling();
          setErrorMessage(
            res.message ||
              (res.status === "mismatch"
                ? "The WhatsApp message came from a different number."
                : "This verification code has expired. Please try again.")
          );
          setStep("error");
        }
      } catch {
        // Ignore transient network errors and retry on next tick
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
    onClose();
    router.replace(resolvePostAuthDestination("/dashboard"));
  };

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setErrorMessage("Please enter a valid WhatsApp number with country code.");
      return;
    }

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
        phone: phone.trim(),
        ...(mode === "register" && name.trim().length >= 2 ? { name: name.trim() } : {}),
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

  const handleRetry = () => {
    clearPolling();
    setErrorMessage(null);
    setVerificationId(null);
    setCode(null);
    setWaUrl(null);
    setStep("input");
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${mins}:${secs.toString().padStart(2, "0")}`;

  return createPortal(
    <div
      className="theme-auth fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-950/60 backdrop-blur-xs animate-popup-backdrop select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full sm:max-w-md bg-[#FDFBF7] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-amber-200/80 shadow-2xl overflow-hidden animate-sheet-up sm:animate-popup-enter">
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-[#F59E0B] via-[#B45309] to-[#141210]" />

        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#141210] text-[#FBBF24] flex items-center justify-center shrink-0 shadow-sm">
              <MessageCircle className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2
                id="wa-auth-title"
                className="text-lg font-black text-[#141210] tracking-tight leading-tight"
              >
                {mode === "register" ? "Sign up with WhatsApp" : "Sign in with WhatsApp"}
              </h2>
              <p className="text-[11.5px] text-slate-500 font-medium mt-0.5">
                Instant, passwordless &amp; 100% free verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WhatsApp login"
            className="w-8 h-8 rounded-full hover:bg-amber-100/70 text-slate-500 hover:text-[#141210] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-6 pt-2">
          {step === "input" && (
            <form onSubmit={handleStart} className="space-y-3.5">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-extrabold text-[#1C1917] mb-1.5">
                    Your Name <span className="text-slate-400 font-medium">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full min-h-[44px] h-11 px-3.5 rounded-xl border border-slate-200/90 bg-white text-[15px] sm:text-[13px] font-semibold text-[#141210] placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-extrabold text-[#1C1917] mb-1.5">
                  WhatsApp Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter WhatsApp number"
                  autoFocus
                  className="w-full min-h-[44px] h-11 px-3.5 rounded-xl border border-slate-200/90 bg-white text-[15px] sm:text-[13px] font-semibold text-[#141210] placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                />
                <p className="text-[11px] text-slate-400 font-medium mt-1.5">
                  Include your country code (e.g. +91 for India).
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2 text-rose-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] h-12 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition-all shadow-md shadow-amber-700/25"
              >
                {isSubmitting ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Continue on WhatsApp</span>
                  </>
                )}
              </button>
            </form>
          )}

          {step === "waiting" && (
            <div className="space-y-4 text-center py-1">
              <div className="bg-[#141210] border border-amber-800/70 rounded-2xl p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400 mb-1.5">
                  Your Verification Code
                </p>
                <p className="text-3xl font-black tracking-[0.22em] text-white font-mono pl-[0.22em]">
                  VERIFY {code}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-amber-200/75 p-3 flex items-center justify-center gap-2.5 text-xs text-slate-600 font-semibold">
                <span className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-700 rounded-full animate-spin shrink-0" />
                <span>Waiting for your WhatsApp message…</span>
                <span className="font-mono font-bold text-amber-800 tabular-nums">
                  {formattedTime}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Press <strong>Send</strong> on the pre-filled message in WhatsApp, then come right back here.
              </p>

              <div className="flex items-center justify-center gap-1 text-xs">
                <span className="text-slate-500 font-medium">Didn&apos;t open?</span>
                <a
                  href={waUrl || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#128C7E] hover:text-[#075E54] underline underline-offset-2 transition-colors"
                >
                  <span>Open WhatsApp again</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <button
                type="button"
                onClick={handleRetry}
                className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
              >
                Use a different number
              </button>
            </div>
          )}

          {step === "verified" && (
            <div className="py-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
              </div>
              <h3 className="text-lg font-black text-[#141210]">
                WhatsApp Verified!
              </h3>
              <WhatsAppSuccessOverlay
                phone={phone.trim()}
                isNewUser={isNewUser}
                onComplete={handleSuccessComplete}
              />
            </div>
          )}

          {step === "error" && (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-rose-700 leading-relaxed">
                {errorMessage || "Verification failed. Please try again."}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="w-full min-h-[44px] h-11 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Try Again</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
