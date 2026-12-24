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

const MODULE_LABELS: Record<string, { title: string; noun: string }> = {
  emis: { title: "EMI Limit Reached", noun: "EMIs" },
  vehicles: { title: "Garage Limit Reached", noun: "vehicles" },
  subscriptions: { title: "Subscription Limit Reached", noun: "subscriptions" },
  documents: { title: "Document Vault Limit Reached", noun: "documents" },
  family_members: { title: "Family Limit Reached", noun: "family members" },
};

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

  const meta = MODULE_LABELS[detail.module || ""] || {
    title: "Plan Limit Reached",
    noun: "items",
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      onClick={() => setDetail(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-[24px] bg-white border border-[#EAE2D3] shadow-[0_24px_56px_-14px_rgba(20,18,16,0.3)] overflow-hidden relative"
      >
        {/* Top Brand Accent Bar (Matches Email Template 1:1) */}
        <div
          className="h-1.5 w-full"
          style={{
            backgroundImage: "linear-gradient(90deg, #F59E0B 0%, #B45309 50%, #141210 100%)",
          }}
        />

        <button
          type="button"
          onClick={() => setDetail(null)}
          aria-label="Close"
          className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-400 hover:text-[#141210] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-7 text-center">
          <div className="mx-auto mb-3.5 w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[#B45309]">
            <Crown className="w-6 h-6" />
          </div>

          <h2 className="text-[22px] font-black text-[#141210] tracking-tight leading-tight">
            {meta.title}
          </h2>
          <p className="mt-2 text-[13.5px] text-[#57534E] leading-relaxed">
            You&apos;ve used all available <strong>{meta.noun}</strong> on your current plan. Upgrade to unlock higher limits across all modules.
          </p>

          {/* Dark Obsidian & Amber Usage Box (Matches Email Template 1:1) */}
          {typeof detail.used === "number" && typeof detail.limit === "number" && (
            <div
              className="mt-5 rounded-[18px] border border-[#5C3A16] p-5 text-center"
              style={{
                backgroundImage: "linear-gradient(135deg, #2B1D0E 0%, #141210 62%, #0D0B09 100%)",
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#FBBF24] mb-2.5">
                Current Plan Usage
              </p>
              <div className="inline-block bg-white border-2 border-[#D97706] rounded-xl px-6 py-2 text-2xl font-black text-[#141210] tabular-nums tracking-wide">
                {detail.used} / {detail.limit}
              </div>
              <p className="text-[11px] font-medium text-[#D6CEC2] mt-2.5">
                Upgrade anytime &bull; Instant activation
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/account/billing"
              onClick={() => setDetail(null)}
              className="w-full h-11 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_16px_-4px_rgba(180,83,9,0.45)] transition-opacity hover:opacity-95"
              style={{
                backgroundImage: "linear-gradient(102deg, #D97706 0%, #B45309 52%, #92400E 100%)",
              }}
            >
              <span>Upgrade Plan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setDetail(null)}
              className="w-full h-9 rounded-xl text-xs font-bold text-stone-500 hover:text-[#141210] hover:bg-stone-50 cursor-pointer"
            >
              Maybe Later
            </button>
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Your existing {meta.noun} remain safe &amp; accessible.
          </p>
        </div>
      </div>
    </div>
  );
}
