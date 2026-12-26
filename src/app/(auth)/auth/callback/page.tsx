"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/modules/authentication/AuthContext";
import { setAuthCookie } from "@/services/authService";
import { clearAllQuickCaches } from "@/lib/quickSync";
import { AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { AppWaveBackground } from "@/components/layout/AppWaveBackground";
import { GoogleSuccessOverlay } from "@/components/auth/GoogleSuccessOverlay";
import { resolvePostAuthDestination } from "@/lib/postAuthRedirect";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const token = searchParams.get("token");
    const errorParam = searchParams.get("error");
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (errorParam) {
      setError(decodeURIComponent(errorParam));
      timer = setTimeout(() => {
        router.push("/login?error=" + encodeURIComponent(errorParam));
      }, 3000);
      return () => {
        if (timer) clearTimeout(timer);
      };
    }

    if (token) {
      // Prevent previous account's cached user/email from flashing on account switch
      clearAllQuickCaches();
      try {
        localStorage.removeItem("myvello_user");
      } catch {}
      localStorage.setItem("myvello_token", token);
      setAuthCookie(token);
      setShowSuccess(true);
      void refreshUser().catch(() => {
        // Proceed to dashboard after overlay finishes even if profile fetch lags
      });
    } else {
      setError("No authentication token received. Redirecting to sign in...");
      timer = setTimeout(() => {
        router.push("/login");
      }, 2500);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [searchParams, refreshUser, router]);

  if (showSuccess) {
    return (
      <GoogleSuccessOverlay
        email={user?.email}
        onComplete={() => {
          router.replace(resolvePostAuthDestination("/dashboard"));
        }}
      />
    );
  }

  return (
    <div className="theme-auth min-h-screen min-h-dvh w-full relative overflow-hidden bg-[#FDFBF7] flex items-center justify-center p-6 select-none">
      {/* Soft Ambient Vector Wave Background matching the rest of the application */}
      <AppWaveBackground theme="obsidian" />

      {/* Clean, Minimalist Centered Card */}
      <div className="relative z-10 w-full max-w-[360px] bg-white/90 backdrop-blur-xl rounded-2xl border border-white/80 p-8 sm:p-9 shadow-[0_16px_36px_-6px_rgba(20,18,16,0.08),0_4px_12px_-2px_rgba(20,18,16,0.04)] text-center animate-fade-in">
        {/* Brand Logo */}
        <div className="mb-6 flex justify-center">
          <BrandLogo className="h-8 w-auto" href="" />
        </div>

        {error ? (
          /* Error State */
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto border border-rose-200/80 shadow-xs">
              <AlertCircle className="w-6 h-6 stroke-[2.2]" />
            </div>

            <div>
              <h2 className="text-base font-bold text-[#141210] tracking-tight">
                Authentication Failed
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{error}</p>
            </div>

            <div className="pt-2">
              <Link
                href="/login"
                className="w-full h-10 btn-gradient-obsidian text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                Return to Sign In
              </Link>
            </div>
          </div>
        ) : (
          /* Minimalist Loading State */
          <div className="space-y-4">
            {/* Elegant Amber Ring Spinner */}
            <div className="flex items-center justify-center py-2">
              <div className="w-8 h-8 rounded-full border-2 border-amber-500/25 border-t-amber-700 animate-spin" />
            </div>

            {/* Clean Typography */}
            <div>
              <h2 className="text-base font-bold text-[#141210] tracking-tight">
                Signing you in...
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Verifying session and preparing your records
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GoogleAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen min-h-dvh bg-[#FDFBF7] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-amber-500/25 border-t-amber-700 rounded-full animate-spin" />
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
