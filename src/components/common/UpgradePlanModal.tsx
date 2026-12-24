"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Crown, ShieldCheck, X } from "lucide-react";

interface PlanLimitDetail {
  message?: string;
  module?: string;
  used?: number;
  limit?: number;
  plan_id?: string;
}

export function UpgradePlanModal() {
  const [detail, setDetail] = useState<PlanLimitDetail | null>(null);

  useEffect(() => {
    const handleLimit = (e: Event) => {
      const custom = e as CustomEvent<PlanLimitDetail>;
      setDetail(custom.detail || { message: "You've reached your current plan limit." });
    };
    window.addEventListener("myvello:plan_limit_reached", handleLimit);
    return () => window.removeEventListener("myvello:plan_limit_reached", handleLimit);
  }, []);

  if (!detail) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      onClick={() => setDetail(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-[#E7E5E0] shadow-2xl p-6 sm:p-7 text-center relative"
      >
        <button
          type="button"
          onClick={() => setDetail(null)}
          aria-label="Close"
          className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-400 hover:text-[#141210] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[#B45309]">
          <Crown className="w-7 h-7" />
        </div>

        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[#92400E] text-[10.5px] font-extrabold uppercase tracking-wider mb-3">
          Plan Limit Reached
        </span>

        <h2 className="text-xl font-black text-[#141210] tracking-tight">
          Upgrade to keep adding records
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
          {detail.message || "You've reached your current plan limit. Upgrade your plan to unlock higher quotas."}
        </p>

        {typeof detail.used === "number" && typeof detail.limit === "number" && (
          <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-extrabold text-[#141210] tabular-nums">
            <span>Usage:</span>
            <span className="text-rose-600">
              {detail.used} / {detail.limit}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/account/billing"
            onClick={() => setDetail(null)}
            className="w-full h-11 rounded-xl bg-[#141210] hover:bg-stone-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>View Plans &amp; Upgrade</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDetail(null)}
            className="w-full h-10 rounded-xl text-xs font-bold text-stone-500 hover:text-[#141210] hover:bg-stone-50 cursor-pointer"
          >
            Maybe Later
          </button>
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Your existing records are always safe and accessible.
        </p>
      </div>
    </div>
  );
}
