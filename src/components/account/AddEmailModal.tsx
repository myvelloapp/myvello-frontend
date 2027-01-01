"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, Mail, ShieldCheck, X } from "@/components/icons/SolarIcons";
import { profileService } from "@/services/profileService";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

interface AddEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: (email: string) => void;
}

export function AddEmailModal({ isOpen, onClose, onVerified }: AddEmailModalProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setStep("email");
      setEmail("");
      setOtp("");
      setError(null);
      setIsSubmitting(false);
      setResendCooldown(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  if (!isOpen || !mounted) return null;

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await profileService.sendEmailLinkOtp(trimmed);
      setEmail(trimmed);
      setOtp("");
      setStep("otp");
      setResendCooldown(30);
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { message?: string; errors?: { email?: string[] } } };
      };
      setError(
        errorObj.response?.data?.errors?.email?.[0] ||
          errorObj.response?.data?.message ||
          "Could not send verification code. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await profileService.verifyEmailLinkOtp(cleanOtp);
      onVerified(res.email);
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(
        errorObj.response?.data?.message || "Invalid verification code. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const primaryBtnClass = pickTheme(
    "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20",
    "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/20",
    "bg-[#EA580C] hover:bg-[#9A3412] shadow-orange-600/20",
    "bg-[#881337] hover:bg-[#6B0F2B] shadow-rose-900/20",
    "bg-[#141210] hover:bg-[#292524] shadow-stone-900/20"
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-sm rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 animate-sheet-up sm:animate-popup-enter space-y-4",
          pickTheme(
            "bg-[#EDF8F2] border-emerald-100/80",
            "bg-[#F3EFFC] border-violet-100/80",
            "bg-[#FFF8F1] border-amber-100/80",
            "bg-[#FDF6F7] border-[#F7E5E9]",
            "bg-[#FAF8F4] border-[#E7E5E0]"
          )
        )}
      >
        <div
          className={cn(
            "w-10 h-1 rounded-full mx-auto sm:hidden",
            pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
          )}
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 border",
                pickTheme(
                  "bg-emerald-50 border-emerald-200/80 text-[#0B8F3B]",
                  "bg-violet-50 border-violet-200/80 text-[#6D28D9]",
                  "bg-orange-50 border-orange-200/80 text-[#EA580C]",
                  "bg-rose-50 border-rose-200/80 text-[#881337]",
                  "bg-amber-50 border-amber-200/80 text-[#B45309]"
                )
              )}
            >
              {step === "email" ? (
                <Mail className="w-4.5 h-4.5" />
              ) : (
                <ShieldCheck className="w-4.5 h-4.5" />
              )}
            </div>
            <div>
              <h3
                className={cn(
                  "text-[15px] font-black leading-tight",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                {step === "email" ? "Add Email Address" : "Verify Email Code"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {step === "email"
                  ? "Used to send backup due-date reminders automatically."
                  : `Enter the 6-digit code sent to ${email}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-slate-800 border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === "email" ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <div>
              <label
                htmlFor="link-email-input"
                className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="link-email-input"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                className="w-full min-h-[44px] h-11 px-3.5 rounded-xl bg-white border border-slate-200/90 text-[15px] sm:text-[13.5px] font-semibold text-[#141210] placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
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
              className={cn(
                "w-full min-h-[44px] h-11 rounded-full text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-60",
                primaryBtnClass
              )}
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <span>Send Verification Code</span>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <div>
              <label
                htmlFor="link-email-otp"
                className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
              >
                6-Digit Verification Code
              </label>
              <input
                id="link-email-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError(null);
                }}
                placeholder="Enter 6-digit code"
                className="w-full min-h-[48px] h-12 px-4 rounded-xl bg-white border border-slate-200/90 text-center text-xl font-black tracking-[0.35em] pl-[calc(1rem+0.35em)] font-mono text-[#141210] placeholder:text-slate-300 placeholder:tracking-normal placeholder:text-sm placeholder:font-sans placeholder:font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              />
              <p className="text-[11px] text-slate-400 font-medium mt-1.5 text-center">
                Code expires in <span className="font-bold text-slate-600">30 minutes</span>
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2 text-rose-700 text-[11.5px] font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || otp.length !== 6}
              className={cn(
                "w-full min-h-[44px] h-11 rounded-full text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-60",
                primaryBtnClass
              )}
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify &amp; Enable Reminders</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11.5px] pt-1 px-0.5">
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setError(null);
                  setOtp("");
                }}
                disabled={isSubmitting}
                className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Change email
              </button>
              <button
                type="button"
                onClick={() => void handleSendOtp()}
                disabled={isSubmitting || resendCooldown > 0}
                className="font-bold text-[#B45309] hover:text-[#92400E] disabled:text-slate-400 cursor-pointer disabled:cursor-default"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
