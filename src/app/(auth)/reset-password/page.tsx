"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { authService } from "@/services/authService";
import { BrandLogo } from "@/components/common/BrandLogo";
import { AppWaveBackground } from "@/components/layout/AppWaveBackground";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";
  const isInvalidLink = !token || !email;

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.resetPassword({
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      setIsSuccess(true);
      setTimeout(() => {
        router.replace("/login");
      }, 2200);
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { message?: string; errors?: Record<string, string[]> } };
      };
      const firstErr = errorObj.response?.data?.errors
        ? Object.values(errorObj.response.data.errors).flat()[0]
        : null;
      setErrorMessage(
        firstErr ||
          errorObj.response?.data?.message ||
          "This reset link is invalid or has expired. Please request a new one."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="theme-auth min-h-screen min-h-dvh w-full relative overflow-hidden bg-[#FDFBF7] flex items-center justify-center px-4 py-8 select-none">
      <AppWaveBackground theme="obsidian" />

      <div className="relative z-10 w-full max-w-[420px] mx-auto space-y-6">
        <div className="flex justify-center">
          <BrandLogo className="h-8.5 sm:h-9 w-auto" href="/" />
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-amber-200/70 p-7 sm:p-9 shadow-[0_12px_40px_-8px_rgba(20,18,16,0.08)] space-y-5">
          {isInvalidLink ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-500 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div className="space-y-1">
                <h1 className="text-xl font-black text-[#141210] tracking-tight">
                  Invalid Reset Link
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This password reset link is incomplete or expired. Please request a fresh link.
                </p>
              </div>
              <Link
                href="/forgot-password"
                className="w-full min-h-[44px] h-11 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold flex items-center justify-center shadow-md shadow-amber-700/20"
              >
                Request New Reset Link
              </Link>
            </div>
          ) : isSuccess ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-black text-[#141210] tracking-tight">
                  Password Reset!
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Your password has been updated. Redirecting you to sign in…
                </p>
              </div>
              <Link
                href="/login"
                className="inline-block text-xs font-extrabold text-amber-700 hover:text-amber-900"
              >
                Go to Sign In →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="text-center space-y-2 pb-1">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-800 mx-auto">
                  <KeyRound className="w-6 h-6 stroke-[2]" />
                </div>
                <h1 className="text-2xl font-black text-[#141210] tracking-tight">
                  Set new password
                </h1>
                <p className="text-xs text-slate-500 truncate px-2">
                  for <span className="font-bold text-slate-700">{email}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoFocus
                    minLength={8}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Minimum 8 characters"
                    className="w-full min-h-[44px] h-11 pl-3.5 pr-10 rounded-xl border border-slate-200/90 bg-white text-[15px] sm:text-[13px] font-semibold text-[#141210] placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={8}
                    value={passwordConfirmation}
                    onChange={(e) => {
                      setPasswordConfirmation(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Re-enter new password"
                    className="w-full min-h-[44px] h-11 pl-3.5 pr-10 rounded-xl border border-slate-200/90 bg-white text-[15px] sm:text-[13px] font-semibold text-[#141210] placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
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
                className="w-full min-h-[46px] h-11.5 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition-all shadow-md shadow-amber-700/25"
              >
                {isSubmitting ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <span>Update Password</span>
                )}
              </button>

              <p className="text-center text-xs text-slate-500 pt-1">
                Remember your password?{" "}
                <Link href="/login" className="font-extrabold text-amber-700 hover:text-amber-900">
                  Sign In
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen min-h-dvh bg-[#FDFBF7] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-amber-500/25 border-t-amber-700 rounded-full animate-spin" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
