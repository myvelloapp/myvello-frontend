"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Check, AlertCircle, Loader2, Mail, Receipt, Users, Clock } from "lucide-react";
import { profileService, NotificationPreferences } from "@/services/profileService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { PushNotificationCard } from "@/components/notifications/PushNotificationCard";
import { ReminderTimePickerPanel } from "@/components/common/ReminderTimePickerPanel";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { cn } from "@/lib/utils";

interface NotificationPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  email_enabled: false,
  browser_push_enabled: false,
  mobile_push_enabled: true,
  rem_7_days: true,
  rem_3_days: true,
  rem_1_day: true,
  rem_due_date: true,
  rem_overdue: true,
  email_receipts: false,
  group_payment_push: true,
  default_reminder_time: DEFAULT_REMINDER_TIME,
};

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const { user, refreshUser } = useAuth();
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [email, setEmail] = useState<string>(user?.email || "");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isReminderTimeOpen, setIsReminderTimeOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    Promise.resolve().then(() => {
      if (!isMounted) return;
      setIsLoading(true);
      setErrorMessage(null);
      setIsReminderTimeOpen(false);
    });

    profileService
      .getProfile()
      .then((data) => {
        if (!isMounted) return;
        if (data.email) setEmail(data.email);
        if (data.notification_preferences) {
          const np = data.notification_preferences as Partial<NotificationPreferences>;
          setPreferences({
            email_enabled: np.email_enabled !== undefined ? Boolean(np.email_enabled) : false,
            browser_push_enabled:
              np.browser_push_enabled !== undefined ? Boolean(np.browser_push_enabled) : false,
            mobile_push_enabled:
              np.mobile_push_enabled !== undefined ? Boolean(np.mobile_push_enabled) : true,
            rem_7_days: np.rem_7_days !== undefined ? Boolean(np.rem_7_days) : true,
            rem_3_days: np.rem_3_days !== undefined ? Boolean(np.rem_3_days) : true,
            rem_1_day: np.rem_1_day !== undefined ? Boolean(np.rem_1_day) : true,
            rem_due_date: np.rem_due_date !== undefined ? Boolean(np.rem_due_date) : true,
            rem_overdue: np.rem_overdue !== undefined ? Boolean(np.rem_overdue) : true,
            email_receipts: np.email_receipts !== undefined ? Boolean(np.email_receipts) : false,
            group_payment_push: np.group_payment_push !== undefined ? Boolean(np.group_payment_push) : true,
            default_reminder_time:
              normalizeReminderTime(np.default_reminder_time) || DEFAULT_REMINDER_TIME,
          });
        } else {
          setPreferences(DEFAULT_PREFERENCES);
        }
      })
      .catch((err) => {
        console.warn("Could not load latest preferences:", err);
        if (isMounted) setPreferences(DEFAULT_PREFERENCES);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      await profileService.updateNotifications(preferences);
      await refreshUser().catch(() => {});
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_profile"));
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
      }
      onSaved?.("Automated reminder schedule updated successfully!");
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(
        errorObj.response?.data?.message ||
          "Failed to save reminder preferences. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const alertItems = [
    {
      id: "rem_7_days",
      title: "7 days before due date",
      desc: "Early heads-up to verify balance and auto-debit readiness.",
      checked: preferences.rem_7_days,
      onChange: (checked: boolean) => setPreferences((p) => ({ ...p, rem_7_days: checked })),
    },
    {
      id: "rem_3_days",
      title: "3 days before due date",
      desc: "Timely alert before bank clearing cut-off.",
      checked: preferences.rem_3_days,
      onChange: (checked: boolean) => setPreferences((p) => ({ ...p, rem_3_days: checked })),
    },
    {
      id: "rem_1_day",
      title: "1 day before due date",
      desc: "Urgent reminder to ensure funds are available tomorrow.",
      checked: preferences.rem_1_day,
      onChange: (checked: boolean) => setPreferences((p) => ({ ...p, rem_1_day: checked })),
    },
    {
      id: "rem_due_date",
      title: "On the due date",
      desc: "Alert at your scheduled reminder time on payment day.",
      checked: preferences.rem_due_date,
      onChange: (checked: boolean) => setPreferences((p) => ({ ...p, rem_due_date: checked })),
    },
    {
      id: "rem_overdue",
      title: "1 day after due date if unpaid",
      desc: "Grace period warning to prevent late fees.",
      checked: preferences.rem_overdue,
      onChange: (checked: boolean) => setPreferences((p) => ({ ...p, rem_overdue: checked })),
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-cadence-title"
      onClick={() => !isSaving && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-lg rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter",
          isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
        )}
      >
        {/* Sheet Top Header (Matches MarkAsPaidModal & Group Modals) */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
          <div
            className={cn(
              "w-10 h-1 rounded-full mx-auto mb-3 sm:hidden",
              isDashboardTheme ? "bg-[#141210]/15" : isVehicleTheme ? "bg-[#4A0D1D]/15" : isDocumentTheme ? "bg-amber-950/15" : isSubscriptionTheme ? "bg-violet-950/15" : "bg-emerald-950/15"
            )}
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="reminder-cadence-title"
                className={cn(
                  "text-[20px] sm:text-[22px] font-black tracking-tight leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Reminder Settings
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Choose how and when Myvello alerts you.
              </p>
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              aria-label="Close reminder settings"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50",
                isDashboardTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
              )}
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2
                  className={cn(
                    "w-6 h-6 animate-spin",
                    isDashboardTheme ? "text-[#B45309]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-orange-700" : isSubscriptionTheme ? "text-violet-700" : "text-emerald-700"
                  )}
                />
                <span className="text-xs font-semibold">Loading preferences...</span>
              </div>
            ) : (
              <>
                {/* Channels Card Group */}
                <div
                  className="space-y-2 animate-emi-loan-in"
                  style={{ animationDelay: "35ms" }}
                >
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
                    Notification Channels
                  </h4>

                  <div className="space-y-2">
                    <PushNotificationCard
                      browserPushEnabled={Boolean(preferences.browser_push_enabled)}
                      mobilePushEnabled={preferences.mobile_push_enabled !== false}
                      onBrowserPushChange={(enabled) =>
                        setPreferences((prev) => ({
                          ...prev,
                          browser_push_enabled: enabled,
                        }))
                      }
                      onMobilePushChange={(enabled) =>
                        setPreferences((prev) => ({
                          ...prev,
                          mobile_push_enabled: enabled,
                        }))
                      }
                      onChannelActivated={(channel) => {
                        setPreferences((prev) => {
                          const nextPrefs = {
                            ...prev,
                            [channel === "browser"
                              ? "browser_push_enabled"
                              : "mobile_push_enabled"]: true,
                          };
                          profileService
                            .updateNotifications(nextPrefs)
                            .then(() => refreshUser().catch(() => {}))
                            .catch(() => {});
                          return nextPrefs;
                        });
                      }}
                    />

                    <div
                      className={cn(
                        "bg-white rounded-[20px] border divide-y divide-slate-100 overflow-hidden",
                        isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                      )}
                    >
                      {/* Master Email Toggle */}
                      <label
                        className={cn(
                          "p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors touch-manipulation",
                          isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border transition-colors",
                              preferences.email_enabled
                                ? isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                                : "bg-slate-100 text-slate-400 border-slate-200/80"
                            )}
                          >
                            <Mail className="w-4 h-4 stroke-[2.2]" />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={cn(
                                "text-xs sm:text-[13px] font-bold block leading-tight",
                                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                              )}
                            >
                              Email Notifications
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block mt-0.5 truncate">
                              {email || "Add & verify an email in Account to enable"}
                            </span>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          disabled={!email}
                          checked={Boolean(email && preferences.email_enabled)}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              email_enabled: e.target.checked,
                            }))
                          }
                          className={cn(
                            "w-5 h-5 rounded-md cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed",
                            isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
                          )}
                        />
                      </label>

                      {/* Email Payment Receipts */}
                      <label
                        className={cn(
                          "p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors touch-manipulation",
                          isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border transition-colors",
                              preferences.email_receipts
                                ? isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                                : "bg-slate-100 text-slate-400 border-slate-200/80"
                            )}
                          >
                            <Receipt className="w-4 h-4 stroke-[2.2]" />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={cn(
                                "text-xs sm:text-[13px] font-bold block leading-tight",
                                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                              )}
                            >
                              Email Payment Receipts
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block mt-0.5 truncate">
                              Confirmation receipt &amp; UTR for your records
                            </span>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={preferences.email_receipts}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              email_receipts: e.target.checked,
                            }))
                          }
                          className={cn(
                            "w-5 h-5 rounded-md cursor-pointer shrink-0",
                            isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
                          )}
                        />
                      </label>

                      {/* Group Member Payment Alerts */}
                      <label
                        className={cn(
                          "p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors touch-manipulation",
                          isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border transition-colors",
                              preferences.group_payment_push
                                ? isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                                : "bg-slate-100 text-slate-400 border-slate-200/80"
                            )}
                          >
                            <Users className="w-4 h-4 stroke-[2.2]" />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={cn(
                                "text-xs sm:text-[13px] font-bold block leading-tight",
                                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                              )}
                            >
                              Group Payment Alerts
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block mt-0.5 truncate">
                              Push alerts when group members mark EMIs paid
                            </span>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={preferences.group_payment_push}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              group_payment_push: e.target.checked,
                            }))
                          }
                          className={cn(
                            "w-5 h-5 rounded-md cursor-pointer shrink-0",
                            isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
                          )}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Cadence Schedule Card Group */}
                <div
                  className="space-y-2 animate-emi-loan-in"
                  style={{ animationDelay: "95ms" }}
                >
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
                    Due Date Alert Schedule
                  </h4>

                  <div
                    className={cn(
                      "bg-white rounded-[20px] border divide-y divide-slate-100 overflow-hidden",
                      isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                    )}
                  >
                    {alertItems.map((item) => (
                      <label
                        key={item.id}
                        className={cn(
                          "p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors touch-manipulation",
                          isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]"
                        )}
                      >
                        <div className="min-w-0">
                          <span
                            className={cn(
                              "text-xs sm:text-[13px] font-bold block leading-tight",
                              item.checked
                                ? isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                                : "text-slate-600"
                            )}
                          >
                            {item.title}
                          </span>
                          <span className="text-[11px] text-slate-400 block mt-0.5 leading-snug">
                            {item.desc}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) => item.onChange(e.target.checked)}
                          className={cn(
                            "w-5 h-5 rounded-md cursor-pointer shrink-0",
                            isDashboardTheme ? "text-[#B45309] accent-[#B45309]" : isVehicleTheme ? "text-[#881337] accent-[#881337]" : isDocumentTheme ? "text-orange-700 accent-[#EA580C]" : isSubscriptionTheme ? "text-violet-700 accent-[#6D28D9]" : "text-emerald-700 accent-[#0B8F3B]"
                          )}
                        />
                      </label>
                    ))}

                    {/* Default Reminder Time Slot (Syncs with Add New EMI) */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setIsReminderTimeOpen((prev) => !prev)}
                        className={cn(
                          "w-full p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left touch-manipulation",
                          isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-[11px] border flex items-center justify-center shrink-0",
                              isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                            )}
                          >
                            <Clock className="w-4 h-4 stroke-[2.2]" />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={cn(
                                "text-xs sm:text-[13px] font-bold block leading-tight",
                                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                              )}
                            >
                              Default Reminder Time
                            </span>
                            <span className="text-[11px] text-slate-400 block mt-0.5 truncate">
                              Default time for loans &amp; scheduled alerts
                            </span>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full border text-[11.5px] font-black shrink-0",
                            isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#141210]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#4A0D1D]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#451A03]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] text-[#1E1042]" : "bg-[#E9F9EF] border-[#CBEFE0] text-[#02361B]"
                          )}
                        >
                          {formatReminderTimeDisplay(
                            preferences.default_reminder_time || DEFAULT_REMINDER_TIME
                          )}
                        </span>
                      </button>

                      {isReminderTimeOpen && (
                        <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-100 bg-slate-50/70 animate-emi-stat-in">
                          <ReminderTimePickerPanel
                            theme={isDashboardTheme ? "obsidian" : isVehicleTheme ? "maroon" : isDocumentTheme ? "amber" : isSubscriptionTheme ? "violet" : "emerald"}
                            value={preferences.default_reminder_time || DEFAULT_REMINDER_TIME}
                            onSelect={(nextTime) => {
                              if (nextTime) {
                                setPreferences((prev) => ({
                                  ...prev,
                                  default_reminder_time: nextTime,
                                }));
                              }
                              setIsReminderTimeOpen(false);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sticky Bottom CTA Bar (Matches MarkAsPaidModal) */}
          <div
            className={cn(
              "px-4 sm:px-6 py-3.5 bg-white/95 backdrop-blur-md border-t shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]",
              isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
            )}
          >
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className={cn(
                "w-full h-12 px-5 rounded-2xl text-white text-sm font-bold shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] touch-manipulation transition-all disabled:opacity-60",
                isDashboardTheme ? "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25" : isVehicleTheme ? "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/20" : isDocumentTheme ? "bg-[#EA580C] hover:bg-[#9A3412] shadow-orange-600/20" : isSubscriptionTheme ? "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/20" : "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20"
              )}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Save Preferences</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
