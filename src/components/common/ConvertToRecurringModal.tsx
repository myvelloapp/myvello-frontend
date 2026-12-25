"use client";

import React, { useState, useEffect } from "react";
import { X, Repeat, CheckCircle2 } from "@/components/icons/SolarIcons";
import { detectedEventService } from "@/services/detectedEventService";

interface ConvertToRecurringModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialMerchant?: string;
  initialAmount?: number;
  initialDate?: string;
  initialModule?: "subscription" | "emi";
}

export function ConvertToRecurringModal({
  isOpen,
  onClose,
  onSuccess,
  initialMerchant = "",
  initialAmount = 0,
  initialDate,
  initialModule = "subscription",
}: ConvertToRecurringModalProps) {
  const [isRecurring, setIsRecurring] = useState(true);
  const [targetModule, setTargetModule] = useState<"subscription" | "emi">(initialModule);
  const [merchant, setMerchant] = useState(initialMerchant);
  const [amount, setAmount] = useState(String(initialAmount || ""));
  const [cycle, setCycle] = useState("monthly");
  const [tenureMonths, setTenureMonths] = useState("12");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMerchant(initialMerchant);
    setAmount(String(initialAmount || ""));
    setTargetModule(initialModule);
  }, [initialMerchant, initialAmount, initialModule, isOpen]);

  if (!isOpen) return null;

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRecurring || !merchant.trim() || !amount) return;
    setSubmitting(true);
    try {
      const res = await detectedEventService.ingest({
        source: "manual_convert",
        source_app: "wallet_converter",
        suggested_module: targetModule,
        confidence_score: 0.96,
        auto_approve: false,
        extracted_data: {
          merchant_name: merchant.trim(),
          amount: Number(amount),
          currency: "INR",
          transaction_date: initialDate || new Date().toISOString().split("T")[0],
          transaction_type: targetModule === "emi" ? "emi_debit" : "autopay_mandate",
          billing_cycle: cycle as any,
          emi_hint:
            targetModule === "emi"
              ? { tenure_months: Number(tenureMonths) || 12, lender: merchant.trim() }
              : null,
        },
      });

      const event = res.queued[0];
      if (event) {
        await detectedEventService.approve(event.id, {
          target_module: targetModule,
          loan_tenure_months: Number(tenureMonths) || 12,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to convert into recurring commitment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-emerald-100 max-w-md w-full p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#02361B]">Convert Expense to Recurring</h3>
            <p className="text-xs text-slate-500">Promote this transaction into automatic Wallet tracking.</p>
          </div>
        </div>

        <form onSubmit={handleConvert} className="space-y-4">
          <label className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
            <span className="text-xs font-bold text-[#02361B]">Mark as Recurring Commitment</span>
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            {(["subscription", "emi"] as const).map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setTargetModule(mod)}
                className={`py-2 rounded-xl text-xs font-bold border capitalize cursor-pointer ${
                  targetModule === mod
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {mod === "emi" ? "EMI / Loan" : "Subscription"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Merchant / Lender</label>
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {targetModule === "subscription" ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Billing Cycle</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="quarterly">Quarterly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Total Tenure (Months)</label>
              <input
                type="number"
                min={1}
                max={360}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={!isRecurring || submitting}
            className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#02361B] hover:bg-emerald-800 text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            {submitting
              ? "Converting..."
              : `Add to ${targetModule === "emi" ? "EMI Management" : "Subscriptions"}`}
          </button>
        </form>
      </div>
    </div>
  );
}
