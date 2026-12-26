"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  KeyRound,
  Lock,
} from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";
import { authService } from "@/services/authService";
import { BrandLogo } from "@/components/common/BrandLogo";
import { BackButton } from "@/components/common/BackButton";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import { cn } from "@/lib/utils";

export function ForgotPasswordSkeleton() {
  return (
    <div
      className="w-full max-w-[340px] sm:max-w-[360px] mx-auto my-auto py-4 select-none animate-pulse"
      aria-busy="true"
      aria-label="Loading password recovery form"
    >
      {/* Logo skeleton */}
      <div className="mb-6 flex justify-center">
        <div className="h-8 sm:h-9 w-32 rounded-xl bg-slate-200/80" />
      </div>

      {/* Heading skeleton */}
      <div className="space-y-2 mb-2 flex flex-col items-center">
        <div className="h-7 sm:h-8 w-48 rounded-lg bg-slate-200/85" />
        <div className="h-7 sm:h-8 w-36 rounded-lg bg-slate-200/85" />
      </div>

      {/* Subtitle skeleton */}
      <div className="space-y-1.5 mb-4">
        <div className="h-3 w-full rounded bg-slate-200/70" />
        <div className="h-3 w-4/5 rounded bg-slate-200/70" />
      </div>

      {/* Form Fields skeleton - matching exact space-y-3.5 */}
      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <div className="h-3.5 w-24 rounded bg-slate-200/80" />
          <div className="h-11 w-full rounded-xl bg-slate-100 border border-slate-200/60" />
        </div>

        {/* Submit button skeleton */}
        <div className="pt-0.5">
          <div className="h-12 w-full rounded-xl bg-slate-200/90" />
        </div>
      </div>

      {/* Sign in footer skeleton */}
      <div className="h-4 w-44 rounded bg-slate-200/70 mx-auto mt-3.5" />
    </div>
  );
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Field interaction tracking
  const [emailTouched, setEmailTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Smooth redirection if already logged in
  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && user) {
      router.replace("/dashboard");
    }
  }, [isAuthLoading, isAuthenticated, user, router]);

  // Memoized Email Error Computation
  const emailError = useMemo(() => {
    if (!emailTouched && !submitted) return null;
    const trimmed = email.trim();
    if (!trimmed) return "Email address is required.";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) return "Please enter a valid email address.";
    return null;
  }, [email, emailTouched, submitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage(null);

    const emailTrimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const emailErr = !emailTrimmed
      ? "Email address is required."
      : !emailRegex.test(emailTrimmed)
      ? "Please enter a valid email address."
      : null;

    if (emailErr) {
      return;
    }

    setIsLoading(true);
    try {
      await authService.forgotPassword(emailTrimmed.toLowerCase());
      setIsSubmitted(true);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMessage(
        error.response?.data?.message || "Failed to send reset link. Verify your email is registered."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="theme-auth min-h-dvh lg:h-dvh lg:overflow-hidden w-full flex flex-col lg:flex-row bg-[#FDFBF7] relative overflow-x-hidden select-none">
      {/* Left Column: Password Recovery Form Section (Native Wrap & Thumb-Friendly Layout) */}
      <div className="w-full lg:w-[460px] xl:w-[500px] 2xl:w-[560px] shrink-0 min-h-dvh lg:h-dvh bg-[#FDFBF7] relative flex flex-col justify-between px-4 sm:px-8 lg:px-10 xl:px-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,calc(1rem+env(safe-area-inset-bottom)))] overflow-y-auto overflow-x-hidden">
        {/* Dashboard Obsidian + Gold Flowing Wave Background */}
        <div aria-hidden="true" className="fixed inset-0 lg:absolute lg:inset-0 pointer-events-none z-0 overflow-hidden bg-[#FDFBF7]">
          <div className="absolute inset-0 opacity-85 bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FFFFFF_0%,#FDFBF7_100%)]" />
          <TopRightFlowingWaves theme="obsidian" gradientPrefix="auth-forgot" className="lg:w-full" />
          <BottomLeftFlowingWaves theme="obsidian" gradientPrefix="auth-forgot" className="lg:w-full" />
        </div>

        {/* Mobile Brand Header Band (reaches vertical midpoint of Back button with desktop pattern) */}
        <div
          aria-hidden="true"
          className="lg:hidden absolute top-0 inset-x-0 h-[calc(max(1rem,env(safe-area-inset-top))+30px)] sm:h-[calc(max(1rem,env(safe-area-inset-top))+22px)] bg-theme-gradient overflow-hidden z-[1] pointer-events-none shadow-[0_6px_18px_-8px_rgba(18,11,5,0.35)] border-b border-amber-400/20"
        >
          <div className="absolute inset-0 bg-auth-pattern" style={{ backgroundSize: "680px" }} />
        </div>

        {/* Top Header: Safe-Area Compliant 44px Back Button */}
        <div className="relative z-10 pt-2 sm:pt-0">
          <BackButton
            variant="auth"
            fallback="/login"
            ariaLabel="Back to Sign In"
          />
        </div>

        {/* Main Content: High-Fidelity Skeleton OR Form Body */}
        {isAuthLoading ? (
          <div className="relative z-10 my-auto">
            <ForgotPasswordSkeleton />
          </div>
        ) : (
          <div className="relative z-10 w-full max-w-[340px] sm:max-w-[360px] mx-auto my-auto py-4">
            {/* Logo */}
            <div className="mb-6 flex justify-center">
              <BrandLogo className="h-8 sm:h-9 w-auto" />
            </div>

            {isSubmitted ? (
              /* Success State (Touch-Optimized for Mobile) */
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="w-13 h-13 mx-auto rounded-2xl btn-gradient-obsidian text-white flex items-center justify-center shadow-md shadow-amber-700/25">
                  <CheckCircle2 className="w-7 h-7 text-white stroke-[2.5]" />
                </div>

                <div className="text-center">
                  <h1 className="text-2xl sm:text-[28px] font-black text-[#141210] tracking-tight leading-[1.2] mb-2">
                    Recovery link
                    <br />
                    sent
                  </h1>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    We sent password reset instructions to{" "}
                    <strong className="text-slate-800 font-bold">{email.toLowerCase()}</strong>. Please check your inbox and click the secure link to set your new password.
                  </p>
                </div>

                <div className="pt-2 space-y-3">
                  <Link
                    href="/login"
                    className="w-full min-h-[48px] h-12 btn-gradient-obsidian text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-700/25 active:scale-[0.98] transition-all touch-manipulation"
                  >
                    Return to Sign In
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setSubmitted(false);
                      setEmailTouched(false);
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center text-center text-xs font-bold text-slate-500 hover:text-slate-800 active:opacity-75 transition-colors py-2 cursor-pointer touch-manipulation"
                  >
                    Didn&apos;t receive the email? Try another address
                  </button>
                </div>
              </div>
            ) : (
              /* Reset Request Form */
              <div>
                <h1 className="text-2xl sm:text-[28px] font-black text-[#141210] tracking-tight leading-[1.2] mb-2 text-center">
                  Reset your
                  <br />
                  password
                </h1>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed text-center">
                  Enter your registered email address and we&apos;ll send you instructions to recover your account.
                </p>

                <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                      Email Address <span className="text-rose-500 font-bold ml-0.5">*</span>
                    </label>
                    <input
                      type="email"
                      inputMode="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (!emailTouched) setEmailTouched(true);
                      }}
                      onBlur={() => setEmailTouched(true)}
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={cn(
                        "w-full min-h-[44px] h-11 px-3.5 rounded-xl border font-semibold transition-all shadow-2xs focus:outline-none touch-manipulation",
                        "text-[16px] sm:text-[13px] text-slate-900 placeholder:text-slate-400 placeholder:font-normal",
                        emailError
                          ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50/20 text-rose-900"
                          : "border-slate-200/90 bg-white hover:border-slate-300 focus:bg-white focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                      )}
                    />
                    {emailError && (
                      <div className="flex items-center gap-1.5 text-[#F43F5E] text-xs font-semibold mt-1.5 animate-in fade-in duration-150">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{emailError}</span>
                      </div>
                    )}
                  </div>

                  {/* Server Error Message */}
                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-[#F43F5E] text-xs font-semibold animate-in fade-in duration-150">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{errorMessage}</span>
                    </div>
                  )}

                  {/* Submit Button (48px Touch Target, Native Gradient Glow) */}
                  <div className="pt-0.5">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] h-12 btn-gradient-obsidian text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] transition-all touch-manipulation shadow-md shadow-amber-700/25"
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        "Send Recovery Link"
                      )}
                    </button>
                  </div>
                </form>

                {/* Back to Sign In Link */}
                <p className="text-center text-xs text-slate-600 pt-3.5">
                  Remember your password?{" "}
                  <Link
                    href="/login"
                    className="font-bold text-amber-700 hover:text-amber-900 active:opacity-75 transition-colors py-2 inline-block touch-manipulation"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Empty bottom space to balance vertical alignment */}
        <div className="relative z-10 h-4 sm:h-6" />
      </div>

      {/* Right Column: Fixed Brand Gradient Background with Pattern Overlay (Desktop Only) */}
      <div className="hidden lg:flex flex-1 relative z-10 overflow-hidden min-h-dvh lg:h-dvh bg-theme-gradient flex-col justify-between p-10 xl:p-14 2xl:p-16 text-white select-none">
        <div className="absolute inset-0 bg-auth-pattern" />
      </div>
    </div>
  );
}
