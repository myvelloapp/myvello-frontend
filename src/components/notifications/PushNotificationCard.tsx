"use client";

import React, { useState, useEffect } from "react";
import { Smartphone, Loader2 } from "@/components/icons/SolarIcons";
import {
  BellIcon as Bell,
  GlobalIcon as Globe,
  CheckCircleIcon as CheckCircle2,
  DangerCircleIcon as AlertCircle,
} from "@solar-icons/react/linear";
import {
  isPushSupported,
  getExistingSubscription,
  subscribeToPush,
  syncPushSubscriptionToBackend,
} from "@/lib/pushNotifications";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface PushNotificationCardProps {
  browserPushEnabled: boolean;
  mobilePushEnabled: boolean;
  onBrowserPushChange: (enabled: boolean) => void;
  onMobilePushChange: (enabled: boolean) => void;
  onChannelActivated?: (channel: "browser" | "mobile") => void;
  className?: string;
}

/**
 * Renders separate opt-in controls for Desktop Browser Push Alerts and Mobile Push Alerts.
 */
export function PushNotificationCard({
  browserPushEnabled,
  mobilePushEnabled,
  onBrowserPushChange,
  onMobilePushChange,
  onChannelActivated,
  className,
}: PushNotificationCardProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const [supported, setSupported] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [enablingChannel, setEnablingChannel] = useState<"browser" | "mobile" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;

    const isSupp = isPushSupported();
    const mobileUa = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    Promise.resolve().then(() => {
      if (!active) return;
      setSupported(isSupp);
      setIsMobileDevice(mobileUa);
      if (isSupp && "Notification" in window) {
        setPermission(Notification.permission);
      }
    });

    if (isSupp && "Notification" in window) {
      getExistingSubscription().then(async (sub) => {
        if (!active) return;
        setHasSubscription(Boolean(sub));
        if (sub) {
          await syncPushSubscriptionToBackend(sub);
        } else if (Notification.permission === "granted") {
          const res = await subscribeToPush();
          if (active && res.success && res.subscription) {
            setHasSubscription(true);
          }
        }
      });
    }

    return () => {
      active = false;
    };
  }, []);

  const handleEnableChannel = async (channel: "browser" | "mobile") => {
    setEnablingChannel(channel);
    setStatusMessage(null);
    setIsError(false);

    try {
      const res = await subscribeToPush();
      if (res.success && res.subscription) {
        setHasSubscription(true);
        setPermission("granted");
        if (channel === "browser") {
          onBrowserPushChange(true);
          onChannelActivated?.("browser");
          setStatusMessage("Browser push notifications enabled for this device!");
        } else {
          onMobilePushChange(true);
          onChannelActivated?.("mobile");
          setStatusMessage("Mobile push notifications enabled for this device!");
        }
        setTimeout(() => setStatusMessage(null), 4000);
      } else {
        setIsError(true);
        setStatusMessage(res.error || "Could not activate push notifications.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unexpected error enabling push notifications.";
      setIsError(true);
      setStatusMessage(msg);
    } finally {
      setEnablingChannel(null);
    }
  };

  const isDeviceSubscribed = hasSubscription && permission === "granted";
  const isBlocked = permission === "denied";

  const showBrowserEnableBtn =
    !isMobileDevice && supported && !isDeviceSubscribed && !isBlocked;
  const showMobileEnableBtn =
    isMobileDevice && supported && !isDeviceSubscribed && !isBlocked;

  return (
    <div
      className={cn(
        "bg-white rounded-[20px] border divide-y divide-slate-100 overflow-hidden select-none",
        isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/85 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/85 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]",
        className
      )}
    >
      {/* Channel 1: Desktop Browser Push Notifications (Separate Opt-in) */}
      <div className="p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              "w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border transition-colors",
              browserPushEnabled && (isMobileDevice || isDeviceSubscribed)
                ? isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                : "bg-slate-100 text-slate-400 border-slate-200/80"
            )}
          >
            <Globe className="w-4 h-4 stroke-[2.2]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={cn(
                  "text-xs sm:text-[13px] font-bold leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Browser Notifications
              </span>
              {!isMobileDevice && isBlocked ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
                  Blocked
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/70">
                  Desktop Web
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-medium leading-snug mt-0.5 truncate">
              {!isMobileDevice && isBlocked
                ? "Unblock notifications in your browser address bar."
                : "Pop-up reminders in desktop browsers."}
            </p>
          </div>
        </div>

        {showBrowserEnableBtn ? (
          <button
            type="button"
            onClick={() => handleEnableChannel("browser")}
            disabled={enablingChannel !== null}
            className={cn(
              "min-h-[34px] h-8.5 px-4 rounded-full text-white text-xs font-bold shadow-xs active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50",
              isDashboardTheme ? "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25" : isVehicleTheme ? "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/20" : isDocumentTheme ? "bg-[#EA580C] hover:bg-[#9A3412] shadow-orange-600/20" : isSubscriptionTheme ? "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/20" : "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20"
            )}
          >
            {enablingChannel === "browser" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                <span>Enabling...</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" />
                <span>Enable</span>
              </>
            )}
          </button>
        ) : (
          <input
            type="checkbox"
            aria-label="Enable desktop browser notifications"
            checked={browserPushEnabled}
            onChange={(e) => onBrowserPushChange(e.target.checked)}
            className={cn(
              "w-5 h-5 rounded-md cursor-pointer shrink-0",
              isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
            )}
          />
        )}
      </div>

      {/* Channel 2: Mobile Push Alerts (Android & iOS) */}
      <div className="p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              "w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border transition-colors",
              mobilePushEnabled
                ? isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                : "bg-slate-100 text-slate-400 border-slate-200/80"
            )}
          >
            <Smartphone className="w-4 h-4 stroke-[2.2]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={cn(
                  "text-xs sm:text-[13px] font-bold leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Mobile Push Alerts
              </span>
              {isMobileDevice && isBlocked ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
                  Blocked
                </span>
              ) : (
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                    isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                  )}
                >
                  Android &amp; iOS
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-medium leading-snug mt-0.5 truncate">
              {isMobileDevice && isBlocked
                ? "Allow notifications in your phone browser settings."
                : "Lock-screen alerts on your phone."}
            </p>
          </div>
        </div>

        {showMobileEnableBtn ? (
          <button
            type="button"
            onClick={() => handleEnableChannel("mobile")}
            disabled={enablingChannel !== null}
            className={cn(
              "min-h-[34px] h-8.5 px-4 rounded-full text-white text-xs font-bold shadow-xs active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50",
              isDashboardTheme ? "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25" : isVehicleTheme ? "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/20" : isDocumentTheme ? "bg-[#EA580C] hover:bg-[#9A3412] shadow-orange-600/20" : isSubscriptionTheme ? "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/20" : "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20"
            )}
          >
            {enablingChannel === "mobile" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                <span>Enabling...</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" />
                <span>Enable</span>
              </>
            )}
          </button>
        ) : (
          <input
            type="checkbox"
            aria-label="Enable mobile push alerts"
            checked={mobilePushEnabled}
            onChange={(e) => onMobilePushChange(e.target.checked)}
            className={cn(
              "w-5 h-5 rounded-md cursor-pointer shrink-0",
              isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
            )}
          />
        )}
      </div>

      {/* Inline Feedback Banner */}
      {statusMessage && (
        <div
          className={cn(
            "px-3.5 py-2.5 text-[11px] font-medium flex items-center gap-1.5 animate-emi-stat-in",
            isError
              ? "bg-rose-50/70 text-rose-600"
              : isDashboardTheme ? "bg-[#FAF9F7] text-[#92400E]" : isVehicleTheme ? "bg-[#FDF6F7] text-[#881337]" : isDocumentTheme ? "bg-[#FFFBF5] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#FAF8FE] text-[#5B21B6]" : "bg-[#F4FBF7] text-[#0E6A39]"
          )}
        >
          {isError ? (
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
          ) : (
            <CheckCircle2
              className={cn(
                "w-3.5 h-3.5 shrink-0",
                isDashboardTheme ? "text-[#B45309]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0B8F3B]"
              )}
            />
          )}
          <span className="leading-tight">{statusMessage}</span>
        </div>
      )}
    </div>
  );
}
