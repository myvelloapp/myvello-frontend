"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, FeatureFlagItem } from "@/services/adminService";
import { invalidateFeatureFlagsCache } from "@/hooks/useFeatureFlags";
import {
  AlertCircle,
  AlertTriangle,
  Car,
  CheckCircle2,
  Crown,
  Mail,
  RefreshCw,
} from "lucide-react";
import { Shield } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

function WhatsAppIcon() {
  return (
    <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#25D366" d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z" />
      <path fill="#FFFFFF" d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
      <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const FLAG_META: Record<string, { group: "auth" | "modules" | "system"; impact: string; icon: React.ReactNode; iconBg: string }> = {
  whatsapp_auth_enabled: {
    group: "auth",
    impact: "Hides button on Login/Register & blocks /auth/whatsapp/start",
    icon: <WhatsAppIcon />,
    iconBg: "bg-emerald-50 border-emerald-200/80",
  },
  google_auth_enabled: {
    group: "auth",
    impact: "Hides button on Login/Register & blocks /auth/google/redirect",
    icon: <GoogleIcon />,
    iconBg: "bg-blue-50 border-blue-200/80",
  },
  vehicle_lookup_enabled: {
    group: "modules",
    impact: "Controls external RC/vehicle lookup API requests (requires provider API key in .env)",
    icon: <Car className="w-4 h-4 text-[#881337]" />,
    iconBg: "bg-rose-50 border-rose-200/80",
  },
  email_reminders_enabled: {
    group: "modules",
    impact: "Controls scheduled reminder email delivery",
    icon: <Mail className="w-4 h-4 text-[#B45309]" />,
    iconBg: "bg-amber-50 border-amber-200/80",
  },
  enforce_plan_limits: {
    group: "modules",
    impact: "Enforces Free / Pro / Ultra quotas & triggers the Upgrade modal when reached",
    icon: <Crown className="w-4 h-4 text-[#B45309]" />,
    iconBg: "bg-amber-50 border-amber-200/80",
  },
  maintenance_mode: {
    group: "system",
    impact: "Shows maintenance screen to regular users (Admins stay unblocked)",
    icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
    iconBg: "bg-rose-50 border-rose-200/80",
  },
};

export default function AdminFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    adminService
      .getFeatureFlags()
      .then(setFlags)
      .catch((err) => setError(err?.response?.data?.message || "Could not load feature flags."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggleFlag = async (flag: FeatureFlagItem) => {
    setUpdatingKey(flag.key);
    setError(null);
    try {
      const updated = await adminService.updateFeatureFlag(flag.key, !flag.enabled);
      setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
      invalidateFeatureFlagsCache();
      setToast(`${updated.label} turned ${updated.enabled ? "ON" : "OFF"}. Live immediately.`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update flag.");
    } finally {
      setUpdatingKey(null);
    }
  };

  const summary = useMemo(() => {
    const maintenance = Boolean(flags.find((f) => f.key === "maintenance_mode")?.enabled);
    const featureFlags = flags.filter((f) => f.key !== "maintenance_mode");
    const enabled = featureFlags.filter((f) => f.enabled).length;
    const disabled = featureFlags.length - enabled;
    return { enabled, disabled, maintenance };
  }, [flags]);

  const grouped = useMemo(() => {
    const auth = flags.filter((f) => (FLAG_META[f.key]?.group || "modules") === "auth");
    const modules = flags.filter((f) => (FLAG_META[f.key]?.group || "modules") === "modules");
    const system = flags.filter((f) => (FLAG_META[f.key]?.group || "modules") === "system");
    return { auth, modules, system };
  }, [flags]);

  const renderRow = (flag: FeatureFlagItem, danger = false) => {
    const meta = FLAG_META[flag.key] || {
      group: "modules",
      impact: flag.description || "",
      icon: <Shield className="w-4 h-4 text-stone-500" />,
      iconBg: "bg-stone-100 border-stone-200",
    };

    const isDangerActive = danger && flag.enabled;

    return (
      <div
        key={flag.key}
        className={cn(
          "p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors",
          isDangerActive && "bg-rose-50/60"
        )}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
              meta.iconBg
            )}
          >
            {meta.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-[#141210]">{flag.label}</span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-extrabold border",
                  flag.enabled
                    ? danger
                      ? "bg-rose-100 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-stone-100 text-stone-500 border-stone-200"
                )}
              >
                {flag.enabled ? (danger ? "Active — Site Paused" : "Enabled") : "Disabled"}
              </span>
              {flag.key === "vehicle_lookup_enabled" && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-amber-50 text-amber-700 border-amber-200">
                  API Not Set
                </span>
              )}
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-500 hidden sm:inline">
                {flag.key}
              </span>
            </div>
            <p className="text-xs text-stone-600 font-medium mt-0.5">
              {flag.description}
            </p>
            <p className="text-[11px] text-stone-400 mt-1">
              {meta.impact}
              {flag.updated_at ? ` · Updated ${new Date(flag.updated_at).toLocaleString("en-IN")}` : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={flag.enabled}
          aria-label={`Toggle ${flag.label}`}
          disabled={updatingKey === flag.key}
          onClick={() => void toggleFlag(flag)}
          className={cn(
            "relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-50",
            flag.enabled
              ? danger
                ? "bg-rose-600"
                : "bg-[#B45309]"
              : "bg-stone-300"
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
    );
  };

  return (
    <AdminShell
      title="Feature Flags"
      subtitle="Real-time switches enforced on both backend API & frontend UI without redeploying."
      headerAction={
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Enabled</p>
          <p className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">{summary.enabled}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Disabled</p>
          <p className="text-2xl font-black text-stone-700 mt-1 tabular-nums">{summary.disabled}</p>
        </div>
        <div
          className={cn(
            "rounded-2xl border p-4 shadow-2xs",
            summary.maintenance ? "bg-rose-50 border-rose-200" : "bg-white border-[#E7E5E0]"
          )}
        >
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Maintenance</p>
          <p
            className={cn(
              "text-lg sm:text-xl font-black mt-1.5",
              summary.maintenance ? "text-rose-700" : "text-emerald-700"
            )}
          >
            {summary.maintenance ? "ON (Paused)" : "OFF (Normal)"}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
          ))}
        </div>
      )}

      {!loading && (
        <div className="space-y-4">
          {grouped.auth.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
              <div className="px-5 py-3 border-b border-stone-100 bg-[#FAF8F4]/70">
                <h2 className="text-xs font-black uppercase tracking-wider text-stone-600">
                  Authentication Channels
                </h2>
              </div>
              <div className="divide-y divide-stone-100">
                {grouped.auth.map((f) => renderRow(f))}
              </div>
            </div>
          )}

          {grouped.modules.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
              <div className="px-5 py-3 border-b border-stone-100 bg-[#FAF8F4]/70">
                <h2 className="text-xs font-black uppercase tracking-wider text-stone-600">
                  Modules &amp; Delivery
                </h2>
              </div>
              <div className="divide-y divide-stone-100">
                {grouped.modules.map((f) => renderRow(f))}
              </div>
            </div>
          )}

          {grouped.system.length > 0 && (
            <div className="bg-white rounded-2xl border border-rose-200/80 overflow-hidden shadow-2xs">
              <div className="px-5 py-3 border-b border-rose-100 bg-rose-50/50">
                <h2 className="text-xs font-black uppercase tracking-wider text-rose-700">
                  System Control
                </h2>
              </div>
              <div className="divide-y divide-rose-100">
                {grouped.system.map((f) => renderRow(f, true))}
              </div>
            </div>
          )}
        </div>
      )}
      {/* Floating Toast Notification (bottom-right on desktop, bottom-center on mobile) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#141210] text-white border border-stone-800 shadow-[0_12px_32px_-8px_rgba(20,18,16,0.35)] text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </AdminShell>
  );
}
