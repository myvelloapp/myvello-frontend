"use client";

import React, { useState, useEffect } from "react";
import { X, Zap, CheckCircle2, Layers } from "lucide-react";
import {
  detectedEventService,
  type SubscriptionTemplateItem,
} from "@/services/detectedEventService";
import { subscriptionService } from "@/services/subscriptionService";
import { useWorkspace } from "@/context/WorkspaceContext";

interface PopularTemplatesModalProps {
  isOpen: boolean;
  initialMode?: "subscription";
  onClose: () => void;
  onSuccess: () => void;
}

export function PopularTemplatesModal({
  isOpen,
  onClose,
  onSuccess,
}: PopularTemplatesModalProps) {
  const { activeWorkspace } = useWorkspace();
  const [subTemplates, setSubTemplates] = useState<SubscriptionTemplateItem[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; slug: string }>>([]);
  const [selectedPlanMap, setSelectedPlanMap] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    detectedEventService
      .getTemplates()
      .then((res) => {
        setSubTemplates(res.subscriptions || []);
      })
      .catch(() => {});

    subscriptionService
      .getCategories()
      .then((cats) => setCategories(cats))
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleQuickAddSub = async (tpl: SubscriptionTemplateItem) => {
    setBusyId(tpl.id);
    try {
      const planIdx = selectedPlanMap[tpl.id] ?? 0;
      const plan = tpl.plans?.[planIdx] || {
        label: tpl.name,
        amount: tpl.amount,
        cycle: tpl.billing_cycle,
      };
      const matchedCategory = categories.find((c) => c.slug === tpl.category_slug);

      const today = new Date();
      const nextDate = new Date(today);
      if (plan.cycle === "yearly") nextDate.setFullYear(nextDate.getFullYear() + 1);
      else nextDate.setMonth(nextDate.getMonth() + 1);

      await subscriptionService.createSubscription({
        name: tpl.name,
        merchant: tpl.merchant,
        category_id: matchedCategory?.id ?? categories[0]?.id ?? null,
        amount: plan.amount,
        currency: tpl.currency,
        billing_cycle: plan.cycle as any,
        billing_interval: 1,
        start_date: today.toISOString().split("T")[0],
        next_payment_date: nextDate.toISOString().split("T")[0],
        payment_method: "AutoPay",
        auto_renewal: true,
        source: "template",
        ownership_type: activeWorkspace?.type === "family" ? "family_shared" : "personal",
        family_id: activeWorkspace?.type === "family" ? Number(activeWorkspace.id) : null,
      });

      onSuccess();
      onClose();
    } catch (e: any) {
      alert(e?.response?.data?.message || "Failed to add template subscription.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-emerald-100 max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#02361B]">One-Tap Subscription Templates</h3>
            <p className="text-xs text-slate-500">
              Select an official Indian plan and add recurring services in 2 clicks.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white">
            <Layers className="w-3.5 h-3.5" />
            Popular Subscriptions ({subTemplates.length})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subTemplates.map((tpl) => {
            const planIdx = selectedPlanMap[tpl.id] ?? 0;
            const activePlan = tpl.plans?.[planIdx] || {
              label: "Standard",
              amount: tpl.amount,
              cycle: tpl.billing_cycle,
            };

            return (
              <div
                key={tpl.id}
                className="p-4 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-colors bg-slate-50/40 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl text-white font-black text-xs flex items-center justify-center shrink-0"
                      style={{ backgroundColor: tpl.logo_color }}
                    >
                      {tpl.short_code}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#02361B]">{tpl.name}</h4>
                      <span className="text-[11px] text-slate-500 capitalize">
                        ₹{activePlan.amount} / {activePlan.cycle}
                      </span>
                    </div>
                  </div>
                </div>

                {tpl.plans && tpl.plans.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.plans.map((p, idx) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          setSelectedPlanMap((prev) => ({ ...prev, [tpl.id]: idx }))
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          planIdx === idx
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        {p.label} • ₹{p.amount}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  disabled={busyId === tpl.id}
                  onClick={() => handleQuickAddSub(tpl)}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-[#02361B] hover:bg-emerald-800 text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  {busyId === tpl.id ? "Adding..." : `Add ₹${activePlan.amount} Plan`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
