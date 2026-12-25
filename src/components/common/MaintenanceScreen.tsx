"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/common/BrandLogo";
import { AppWaveBackground } from "@/components/layout/AppWaveBackground";
import { invalidateFeatureFlagsCache } from "@/hooks/useFeatureFlags";
import { Clock, Lock, RefreshCw, ShieldCheck, Wrench } from "@/components/icons/SolarIcons";

interface MaintenanceScreenProps {
  /** Show a subtle "Team Admin? Sign in" action (used on /login and /register) */
  onAdminBypass?: () => void;
  adminBypassHref?: string;
  adminBypassLabel?: string;
  /** Optional subtitle override */
  subtitle?: string;
}

export function MaintenanceScreen({
  onAdminBypass,
  adminBypassHref,
  adminBypassLabel = "Team Admin? Sign in",
  subtitle = "We're performing scheduled maintenance to make MyVello faster and more reliable. Your data is completely safe — we'll be back shortly.",
}: MaintenanceScreenProps) {
  const [checking, setChecking] = useState(false);

  const handleCheckAgain = () => {
    setChecking(true);
    invalidateFeatureFlagsCache();
    window.setTimeout(() => {
      window.location.reload();
    }, 300);
  };

  return (
    <div className="min-h-screen min-h-dvh w-full flex flex-col items-center justify-center p-5 sm:p-6 bg-[#FDFBF7] relative overflow-hidden">
      {/* Subtle organic brand background */}
      <AppWaveBackground theme="obsidian" />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="bg-white/95 backdrop-blur-md border border-[#E7E2D9] rounded-[28px] p-7 sm:p-9 shadow-[0_20px_50px_-20px_rgba(28,25,23,0.12)] text-center">
          {/* Brand Logo */}
          <div className="mb-6 flex items-center justify-center">
            <BrandLogo className="h-9 w-auto" href="" theme="dashboard" />
          </div>

          {/* Icon Badge */}
          <div className="mx-auto mb-5 relative w-16 h-16">
            <div className="absolute inset-0 rounded-2xl bg-amber-100/70 animate-pulse" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border border-amber-200/90 flex items-center justify-center text-[#B45309] shadow-sm">
              <Wrench className="w-7 h-7" />
            </div>
          </div>

          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200/80 px-3 py-1 text-[11px] font-bold text-[#92400E] uppercase tracking-wider mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-600" />
            </span>
            Scheduled Maintenance
          </div>

          {/* Heading & Copy */}
          <h1 className="text-2xl sm:text-[26px] font-black text-[#1C1917] tracking-tight leading-tight">
            We&apos;re upgrading MyVello
          </h1>
          <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
            {subtitle}
          </p>

          {/* Compact Trust / Status Rows */}
          <div className="mt-6 rounded-2xl bg-[#FAF8F4] border border-[#EDE8DF] divide-y divide-[#EDE8DF] text-left">
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-[#57534E]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Your Data
              </span>
              <span className="font-bold text-[#1C1917]">Safe &amp; encrypted</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-[#57534E]">
                <Clock className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                Estimated Downtime
              </span>
              <span className="font-bold text-[#1C1917]">Back shortly</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-[#57534E]">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 ml-0.5 mr-1" />
                System Status
              </span>
              <span className="font-bold text-[#B45309]">Update in progress</span>
            </div>
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={handleCheckAgain}
            disabled={checking}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C1917] hover:bg-[#292524] disabled:opacity-70 text-white text-sm font-bold px-5 py-3 transition-all cursor-pointer active:scale-[0.99] shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking status..." : "Check Again"}
          </button>

          {/* Subtle Admin Bypass (for /login and /register) */}
          {(onAdminBypass || adminBypassHref) && (
            <div className="mt-5 pt-4 border-t border-[#F0ECE4]">
              {onAdminBypass ? (
                <button
                  type="button"
                  onClick={onAdminBypass}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C] hover:text-[#1C1917] transition-colors cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  {adminBypassLabel}
                </button>
              ) : (
                <Link
                  href={adminBypassHref!}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C] hover:text-[#1C1917] transition-colors"
                >
                  <Lock className="w-3 h-3" />
                  {adminBypassLabel}
                </Link>
              )}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-[11px] font-medium text-[#78716C]">
          Need urgent help? Contact{" "}
          <a
            href="mailto:myvelloapp@gmail.com"
            className="font-semibold text-[#57534E] hover:text-[#1C1917] underline underline-offset-2 transition-colors"
          >
            myvelloapp@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
