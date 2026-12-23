"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, FeatureFlagItem } from "@/services/adminService";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  useEffect(() => {
    adminService
      .getFeatureFlags()
      .then(setFlags)
      .catch((err) => setError(err?.response?.data?.message || "Could not load feature flags."))
      .finally(() => setLoading(false));
  }, []);

  const toggleFlag = async (flag: FeatureFlagItem) => {
    setUpdatingKey(flag.key);
    setError(null);
    try {
      const updated = await adminService.updateFeatureFlag(flag.key, !flag.enabled);
      setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update flag.");
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <AdminShell
      title="Feature Flags"
      subtitle="Instant ON/OFF kill switches without redeploying code."
    >
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E7E5E0] divide-y divide-stone-100 overflow-hidden shadow-2xs">
        {loading && (
          <div className="p-6 text-center text-xs text-stone-400 font-semibold">
            Loading feature flags...
          </div>
        )}

        {!loading &&
          flags.map((flag) => (
            <div
              key={flag.key}
              className="p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-[#141210]">{flag.label}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-500">
                    {flag.key}
                  </span>
                </div>
                {flag.description && (
                  <p className="text-xs text-stone-500 font-medium mt-0.5">{flag.description}</p>
                )}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={flag.enabled}
                disabled={updatingKey === flag.key}
                onClick={() => void toggleFlag(flag)}
                className={cn(
                  "relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-50",
                  flag.enabled ? "bg-[#B45309]" : "bg-stone-300"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform",
                    flag.enabled ? "left-6" : "left-1"
                  )}
                />
              </button>
            </div>
          ))}
      </div>
    </AdminShell>
  );
}
