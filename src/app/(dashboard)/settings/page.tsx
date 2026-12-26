"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useRouter, redirect } from "next/navigation";
import {
  Lock,
  Trash2,
  AlertCircle,
  KeyRound,
  Check,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  X,
} from "@/components/icons/SolarIcons";
import { InlineSelectorDrawer } from "@/components/common/InlineSelectorDrawer";
import { SettingsSkeleton } from "@/components/account/AccountSkeleton";
import { AddEmailModal } from "@/components/account/AddEmailModal";
import { LinkWhatsAppModal } from "@/components/account/LinkWhatsAppModal";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { profileService } from "@/services/profileService";
import { cn } from "@/lib/utils";
import {
  formatTimezoneLabel,
  getAllWorldCurrencies,
  getAllWorldTimezones,
  getCurrencyInfo,
  normalizeTimezoneAlias,
} from "@/lib/currencyTimezoneData";

const emptySubscribe = () => () => {};

function SettingsPageContent() {
  const router = useRouter();
  const { user: authUser, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  const [isPasswordOpen, setIsPasswordOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("section") === "security";
    }
    return false;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab === "notifications") {
        router.replace("/notifications?preferences=true");
      }
    }
  }, [router]);

  const initialCurrency = authUser?.preferred_currency || "INR";
  const initialTimezone = normalizeTimezoneAlias(authUser?.timezone, initialCurrency);

  // Profile Form State (Seeded immediately from AuthContext for 0ms render)
  const [name, setName] = useState(authUser?.name || "");
  const [email, setEmail] = useState(authUser?.email || "");
  const [phone, setPhone] = useState((authUser as { phone?: string | null } | null)?.phone || "");
  const [isAddEmailOpen, setIsAddEmailOpen] = useState(false);
  const [isLinkWhatsAppOpen, setIsLinkWhatsAppOpen] = useState(false);
  const [currency, setCurrency] = useState(initialCurrency);
  const [timezone, setTimezone] = useState(initialTimezone);
  const [savedSnapshot, setSavedSnapshot] = useState({
    name: authUser?.name || "",
    currency: initialCurrency,
    timezone: initialTimezone,
  });
  const [isCurrencyLocked, setIsCurrencyLocked] = useState(
    Boolean(authUser?.is_currency_locked)
  );
  const [activeEmisCount, setActiveEmisCount] = useState(
    authUser?.active_emis_count || 0
  );
  const [hasPassword, setHasPassword] = useState(true);

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Delete Account State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Inline Feedback Banner
  const [feedbackMessage, setFeedbackMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  // Inline Expandable Regional Pickers (EMI Wizard BankSelector / Payment Method style)
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const [isTimezoneOpen, setIsTimezoneOpen] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState("");

  // UI States
  const [isLoading, setIsLoading] = useState(!authUser);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const authUserRef = useRef(authUser);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  const selectedCurrencyInfo = useMemo(() => {
    return (
      getCurrencyInfo(currency) || {
        code: currency || "INR",
        symbol: currency || "₹",
      }
    );
  }, [currency]);

  // Compute full 160+ currency & 400+ timezone lists lazily ONLY when the user opens a drawer
  const currencyOptions = useMemo(() => {
    if (!isCurrencyOpen) return [];
    return getAllWorldCurrencies().map((c) => ({
      value: c.code,
      label: `${c.code} (${c.symbol})`,
      badge: c.flag,
    }));
  }, [isCurrencyOpen]);

  const timezoneOptions = useMemo(() => {
    if (!isTimezoneOpen) return [];
    return getAllWorldTimezones(currency).map((t) => ({
      value: t.value,
      label: t.label,
      badge: t.badge,
    }));
  }, [isTimezoneOpen, currency]);

  const filteredCurrencyOptions = useMemo(() => {
    if (!isCurrencyOpen) return [];
    const q = currencySearch.toLowerCase().trim();
    if (!q) return currencyOptions;
    return currencyOptions.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q)
    );
  }, [isCurrencyOpen, currencyOptions, currencySearch]);

  const filteredTimezoneOptions = useMemo(() => {
    if (!isTimezoneOpen) return [];
    const q = timezoneSearch.toLowerCase().trim();
    if (!q) return timezoneOptions;
    return timezoneOptions.filter(
      (tz) =>
        tz.label.toLowerCase().includes(q) ||
        tz.value.toLowerCase().includes(q) ||
        (tz.badge && tz.badge.toLowerCase().includes(q))
    );
  }, [isTimezoneOpen, timezoneOptions, timezoneSearch]);

  const selectedTimezoneLabel = useMemo(() => {
    return formatTimezoneLabel(timezone);
  }, [timezone]);

  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    const suggestedTz = normalizeTimezoneAlias(undefined, newCurrency);
    if (suggestedTz) {
      setTimezone(suggestedTz);
    }
  };

  const loadProfile = useCallback(async (isSilent = false) => {
    try {
      const data = await profileService.getProfile();
      const newName = data.name || "";
      const newEmail = data.email || "";
      const cur = data.preferred_currency || "INR";
      const normalizedTz = normalizeTimezoneAlias(data.timezone, cur);

      // Never overwrite unsaved user edits during background focus/sync refreshes
      if (!isSilent || !isDirtyRef.current) {
        setName(newName);
        setCurrency(cur);
        setTimezone(normalizedTz);
        setSavedSnapshot({ name: newName, currency: cur, timezone: normalizedTz });
      }
      setEmail(newEmail);
      setPhone(data.phone || "");
      setHasPassword(Boolean(data.has_password));
      setIsCurrencyLocked(Boolean(data.is_currency_locked));
      setActiveEmisCount(data.active_emis_count || 0);
    } catch {
      const fallbackUser = authUserRef.current;
      if (fallbackUser) {
        const fallbackName = fallbackUser.name || "";
        const cur = fallbackUser.preferred_currency || "INR";
        const normalizedTz = normalizeTimezoneAlias(fallbackUser.timezone, cur);

        if (!isSilent || !isDirtyRef.current) {
          setName(fallbackName);
          setCurrency(cur);
          setTimezone(normalizedTz);
          setSavedSnapshot({
            name: fallbackName,
            currency: cur,
            timezone: normalizedTz,
          });
        }
        setEmail(fallbackUser.email || "");
        setIsCurrencyLocked(Boolean(fallbackUser.is_currency_locked));
        setActiveEmisCount(fallbackUser.active_emis_count || 0);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile(Boolean(authUserRef.current));
  }, [loadProfile]);

  useEffect(() => {
    let lastSyncAt = Date.now();
    const handleEventSync = () => {
      if (Date.now() - lastSyncAt < 1_000) return;
      lastSyncAt = Date.now();
      void loadProfile(true);
    };
    const handleFocusSync = () => {
      if (document.hidden || Date.now() - lastSyncAt < 20_000) return;
      lastSyncAt = Date.now();
      void loadProfile(true);
    };
    window.addEventListener("focus", handleFocusSync);
    window.addEventListener("myvello:refresh_profile", handleEventSync);

    return () => {
      window.removeEventListener("focus", handleFocusSync);
      window.removeEventListener("myvello:refresh_profile", handleEventSync);
    };
  }, [loadProfile]);

  useEffect(() => {
    if (feedbackMessage) {
      const timer = setTimeout(() => setFeedbackMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMessage]);

  const isProfileDirty =
    name !== savedSnapshot.name ||
    currency !== savedSnapshot.currency ||
    timezone !== savedSnapshot.timezone;

  useEffect(() => {
    isDirtyRef.current = isProfileDirty;
  }, [isProfileDirty]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedbackMessage({ text: "Full Name cannot be empty.", type: "error" });
      return;
    }

    setIsSavingProfile(true);
    setFeedbackMessage(null);

    try {
      const trimmedName = name.trim();
      await profileService.updateProfile({
        name: trimmedName,
        preferred_currency: currency,
        timezone,
      });
      setName(trimmedName);
      setSavedSnapshot({ name: trimmedName, currency, timezone });
      await refreshUser();
      showToast("Profile updated");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setFeedbackMessage({
        text: errorObj.response?.data?.message || "Failed to update profile.",
        type: "error",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMessage(null);

    if (newPassword !== confirmPassword) {
      setFeedbackMessage({ text: "New passwords do not match.", type: "error" });
      return;
    }

    if (newPassword.length < 8) {
      setFeedbackMessage({
        text: "New password must be at least 8 characters.",
        type: "error",
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      await profileService.updatePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsPasswordOpen(false);
      showToast("Password updated");
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { message?: string; errors?: Record<string, string[]> } };
      };
      const errMessage =
        errorObj.response?.data?.errors?.current_password?.[0] ||
        errorObj.response?.data?.message ||
        "Failed to update password.";
      setFeedbackMessage({ text: errMessage, type: "error" });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await profileService.deleteAccount();
      setIsDeleteModalOpen(false);
      await logout();
      router.push("/register");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setDeleteError(
        errorObj.response?.data?.message || "Could not delete account. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && !name && !email) {
    return <SettingsSkeleton />;
  }

  return (
    <>
      <div className="select-none">
        {/* Inline Validation / Feedback Banner */}
        {feedbackMessage && (
          <div className="px-4 sm:px-6 pt-3">
            <div
              className={cn(
                "p-3 rounded-[14px] border text-xs font-bold flex items-center gap-2 animate-emi-stat-in",
                feedbackMessage.type === "success"
                  ? isDashboardTheme ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#451A03] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]"
                  : "bg-rose-50 text-rose-700 border-rose-200/80"
              )}
            >
              {feedbackMessage.type === "success" ? (
                <Check
                  className={cn(
                    "w-4 h-4 stroke-[2.5] shrink-0",
                    pickTheme("text-[#0B8F3B]", "text-[#6D28D9]", "text-[#EA580C]", "text-[#881337]", "text-[#B45309]")
                  )}
                />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
          </div>
        )}

        {/* Section 1: Clean EMI-Wizard-Style Inline Key-Value Rows */}
        <form
          onSubmit={handleSaveProfile}
          className="divide-y divide-slate-100 px-4 sm:px-6 animate-emi-loan-in"
        >
          {/* Row 1: Full Name * */}
          <div className="min-h-[52px] py-2 flex items-center justify-between gap-3">
            <label
              htmlFor="settings-full-name"
              className="flex items-center gap-1 text-xs sm:text-[13px] font-medium text-slate-500 shrink-0"
            >
              <span>Full Name</span>
              <span className="text-rose-500 font-bold text-xs">*</span>
            </label>

            <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
              <input
                id="settings-full-name"
                type="text"
                required
                inputMode="text"
                autoCapitalize="words"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter name"
                className={cn(
                  "w-full max-w-[260px] sm:max-w-[360px] text-right bg-transparent border-0 text-[14px] sm:text-[15px] font-black placeholder:text-slate-400 placeholder:font-semibold focus:outline-none touch-manipulation",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              />
              {name && (
                <button
                  type="button"
                  onClick={() => setName("")}
                  aria-label="Clear full name"
                  className="w-6 h-6 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Email (Locked when verified; Add Email CTA for WhatsApp-only users) */}
          <div className="min-h-[52px] py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-xs sm:text-[13px] font-medium text-slate-500">Email</span>
              {email && <span className="text-rose-500 font-bold text-xs">*</span>}
            </div>

            {email ? (
              <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                <span
                  className={cn(
                    "text-[13.5px] sm:text-[14.5px] font-bold truncate",
                    pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                  )}
                >
                  {email}
                </span>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                  For reminders
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddEmailOpen(true)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 touch-manipulation",
                    pickTheme(
                      "bg-emerald-50 hover:bg-emerald-100 text-[#0E6A39] border-emerald-200/80",
                      "bg-violet-50 hover:bg-violet-100 text-[#5B21B6] border-violet-200/80",
                      "bg-orange-50 hover:bg-orange-100 text-[#9A3412] border-orange-200/80",
                      "bg-rose-50 hover:bg-rose-100 text-[#881337] border-rose-200/80",
                      "bg-amber-50 hover:bg-amber-100 text-[#92400E] border-amber-300/80"
                    )
                  )}
                >
                  Add Email
                </button>
              </div>
            )}
          </div>

          {/* WhatsApp row: locked when linked/primary; Link WhatsApp CTA for Email/Google-only users */}
          <div className="min-h-[52px] py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs sm:text-[13px] font-medium text-slate-500">WhatsApp</span>
            </div>

            {phone ? (
              <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                <span
                  className={cn(
                    "text-[13.5px] sm:text-[14.5px] font-bold truncate tabular-nums",
                    pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                  )}
                >
                  +{phone.replace(/^\+/, "")}
                </span>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                  For WhatsApp login
                </span>
                <button
                  type="button"
                  onClick={() => setIsLinkWhatsAppOpen(true)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 touch-manipulation",
                    pickTheme(
                      "bg-emerald-50 hover:bg-emerald-100 text-[#0E6A39] border-emerald-200/80",
                      "bg-violet-50 hover:bg-violet-100 text-[#5B21B6] border-violet-200/80",
                      "bg-orange-50 hover:bg-orange-100 text-[#9A3412] border-orange-200/80",
                      "bg-rose-50 hover:bg-rose-100 text-[#881337] border-rose-200/80",
                      "bg-amber-50 hover:bg-amber-100 text-[#92400E] border-amber-300/80"
                    )
                  )}
                >
                  Link WhatsApp
                </button>
              </div>
            )}
          </div>

          {/* Row 3: Currency * */}
          <div>
            {isCurrencyLocked ? (
              <div className="min-h-[52px] py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs sm:text-[13px] font-medium text-slate-500">
                    Currency
                  </span>
                  <span className="text-rose-500 font-bold text-xs">*</span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      `Currency is locked while ${activeEmisCount} loan${activeEmisCount !== 1 ? "s" : ""} exist`
                    )
                  }
                  className="flex items-center justify-end gap-1.5 min-w-0 cursor-pointer touch-manipulation"
                  title="Locked while active loans exist"
                >
                  <span
                    className={cn(
                      "text-[14px] sm:text-[15px] font-black",
                      pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                    )}
                  >
                    {selectedCurrencyInfo?.code} ({selectedCurrencyInfo?.symbol})
                  </span>
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsTimezoneOpen(false);
                    setIsCurrencyOpen((prev) => !prev);
                  }}
                  aria-expanded={isCurrencyOpen}
                  className="w-full min-h-[52px] py-2 flex items-center justify-between gap-3 text-left cursor-pointer touch-manipulation"
                >
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs sm:text-[13px] font-medium text-slate-500">
                      Currency
                    </span>
                    <span className="text-rose-500 font-bold text-xs">*</span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                    <span
                      className={cn(
                        "text-[14px] sm:text-[15px] font-black truncate",
                        pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                      )}
                    >
                      {selectedCurrencyInfo?.code} ({selectedCurrencyInfo?.symbol})
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                        isCurrencyOpen &&
                          (pickTheme("rotate-180 text-[#0E6A39]", "rotate-180 text-[#6D28D9]", "rotate-180 text-[#EA580C]", "rotate-180 text-[#881337]", "rotate-180 text-[#B45309]"))
                      )}
                    />
                  </div>
                </button>

                {isCurrencyOpen && (
                  <InlineSelectorDrawer
                    options={filteredCurrencyOptions}
                    selectedValue={currency}
                    searchQuery={currencySearch}
                    onSearchChange={setCurrencySearch}
                    searchPlaceholder="Search 160+ world currencies..."
                    emptyText="No matching currency found."
                    badgePlacement="left"
                    onSelect={(val) => {
                      handleCurrencyChange(val);
                      setIsCurrencyOpen(false);
                      setCurrencySearch("");
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Row 4: Timezone * (Inline Expandable BankSelector / Payment Method Drawer Style) */}
          <div>
            <button
              type="button"
              onClick={() => {
                setIsCurrencyOpen(false);
                setIsTimezoneOpen((prev) => !prev);
              }}
              aria-expanded={isTimezoneOpen}
              className="w-full min-h-[52px] py-2 flex items-center justify-between gap-3 text-left cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs sm:text-[13px] font-medium text-slate-500">
                  Timezone
                </span>
                <span className="text-rose-500 font-bold text-xs">*</span>
              </div>

              <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                <span
                  className={cn(
                    "text-[13.5px] sm:text-[14px] font-bold truncate",
                    pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                  )}
                >
                  {selectedTimezoneLabel}
                </span>
                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                    isTimezoneOpen &&
                      (pickTheme("rotate-180 text-[#0E6A39]", "rotate-180 text-[#6D28D9]", "rotate-180 text-[#EA580C]", "rotate-180 text-[#881337]", "rotate-180 text-[#B45309]"))
                  )}
                />
              </div>
            </button>

            {isTimezoneOpen && (
              <InlineSelectorDrawer
                options={filteredTimezoneOptions}
                selectedValue={timezone}
                searchQuery={timezoneSearch}
                onSearchChange={setTimezoneSearch}
                searchPlaceholder="Search city, region, or GMT offset..."
                emptyText="No matching timezone found."
                badgePlacement="right"
                onSelect={(val) => {
                  setTimezone(val);
                  setIsTimezoneOpen(false);
                  setTimezoneSearch("");
                }}
              />
            )}
          </div>

          {/* Save Changes Action Pill (Reveals cleanly when any profile field changes) */}
          {(isProfileDirty || isSavingProfile) && (
            <div className="py-3 flex items-center justify-end gap-2.5 animate-emi-stat-in">
              <button
                type="button"
                disabled={isSavingProfile}
                onClick={() => {
                  setName(savedSnapshot.name);
                  setCurrency(savedSnapshot.currency);
                  setTimezone(savedSnapshot.timezone);
                }}
                className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer active:scale-95 transition-all"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isSavingProfile}
                className={cn(
                  "h-9 px-5 rounded-full text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 touch-manipulation transition-all disabled:opacity-60",
                  pickTheme(
                    "btn-gradient-glow shadow-emerald-600/20",
                    "btn-gradient-violet shadow-violet-600/20",
                    "btn-gradient-amber shadow-orange-600/20",
                    "btn-gradient-maroon shadow-[#881337]/20",
                    "btn-gradient-obsidian shadow-amber-700/25"
                  )
                )}
              >
                {isSavingProfile ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          )}
        </form>

        {/* Section 2: Security & Vault Inside the Same White Card */}
        <div
          style={{ animationDelay: "45ms" }}
          className="border-t border-slate-100 px-4 sm:px-6 pt-4 sm:pt-5 pb-4 sm:pb-5 space-y-2.5 animate-emi-loan-in"
        >
          <h3
            className={cn(
              "text-[15px] sm:text-base font-black",
              pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
            )}
          >
            Security &amp; Vault
          </h3>

          <div className="space-y-1">
            {/* 1. Change Password Row + Expandable Inline Form */}
            <div>
              <button
                type="button"
                onClick={() => setIsPasswordOpen((prev) => !prev)}
                aria-expanded={isPasswordOpen}
                className={cn(
                  "w-full py-2.5 px-2 -mx-2 rounded-[14px] flex items-center justify-between gap-3 transition-colors text-left cursor-pointer touch-manipulation",
                  pickTheme("hover:bg-[#F8FCFA]", "hover:bg-[#FAF8FE]", "hover:bg-[#FFFBF5]", "hover:bg-[#FDF6F7]", "hover:bg-[#FAF9F7]")
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-[12px] border flex items-center justify-center shrink-0",
                      pickTheme(
                        "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
                        "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]",
                        "bg-[#FFF3EB] text-[#9A3412] border-orange-200/90",
                        "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]",
                        "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]"
                      )
                    )}
                  >
                    <KeyRound className="w-4.5 h-4.5 stroke-[2.1]" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className={cn(
                        "text-[13px] sm:text-sm font-bold block leading-tight",
                        pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                      )}
                    >
                      Change Password
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5 truncate">
                      Minimum 8 characters
                    </span>
                  </div>
                </div>

                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0",
                    isPasswordOpen &&
                      (pickTheme("rotate-180 text-[#0B8F3B]", "rotate-180 text-[#6D28D9]", "rotate-180 text-[#EA580C]", "rotate-180 text-[#881337]", "rotate-180 text-[#B45309]"))
                  )}
                />
              </button>

              {isPasswordOpen && (
                <form
                  onSubmit={handleChangePassword}
                  className={cn(
                    "mt-1.5 mb-2 p-3.5 rounded-[16px] border space-y-2.5 animate-emi-stat-in",
                    pickTheme(
                      "border-emerald-100/80 bg-[#FAFCFB]",
                      "border-violet-100/80 bg-[#FAF8FE]",
                      "border-amber-100/80 bg-[#FFFBF5]",
                      "border-[#F7E5E9] bg-[#FDF6F7]",
                      "border-[#E7E5E0] bg-[#FAF9F7]"
                    )
                  )}
                >
                  {hasPassword && (
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        required
                        autoCapitalize="none"
                        autoCorrect="off"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        className={cn(
                          "w-full h-10 text-xs font-semibold px-3 pr-10 rounded-[12px] border border-slate-200/90 focus:outline-none focus:ring-2 bg-white touch-manipulation",
                          pickTheme(
                            "focus:ring-emerald-500/15 focus:border-[#0B8F3B]",
                            "focus:ring-violet-500/15 focus:border-[#6D28D9]",
                            "focus:ring-orange-500/15 focus:border-[#EA580C]",
                            "focus:ring-[#881337]/15 focus:border-[#881337]",
                            "focus:ring-amber-500/15 focus:border-[#B45309]"
                          )
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword((p) => !p)}
                        aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                        className="w-10 h-10 absolute right-0 top-0 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        autoCapitalize="none"
                        autoCorrect="off"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (8+ chars)"
                        className={cn(
                          "w-full h-10 text-xs font-semibold px-3 pr-10 rounded-[12px] border border-slate-200/90 focus:outline-none focus:ring-2 bg-white touch-manipulation",
                          pickTheme(
                            "focus:ring-emerald-500/15 focus:border-[#0B8F3B]",
                            "focus:ring-violet-500/15 focus:border-[#6D28D9]",
                            "focus:ring-orange-500/15 focus:border-[#EA580C]",
                            "focus:ring-[#881337]/15 focus:border-[#881337]",
                            "focus:ring-amber-500/15 focus:border-[#B45309]"
                          )
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((p) => !p)}
                        aria-label={showNewPassword ? "Hide password" : "Show password"}
                        className="w-10 h-10 absolute right-0 top-0 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <input
                      type="password"
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className={cn(
                        "w-full h-10 text-xs font-semibold px-3 rounded-[12px] border border-slate-200/90 focus:outline-none focus:ring-2 bg-white touch-manipulation",
                        pickTheme(
                          "focus:ring-emerald-500/15 focus:border-[#0B8F3B]",
                          "focus:ring-violet-500/15 focus:border-[#6D28D9]",
                          "focus:ring-orange-500/15 focus:border-[#EA580C]"
                        )
                      )}
                    />
                  </div>

                  <div className="flex justify-end pt-0.5">
                    <button
                      type="submit"
                      disabled={isSavingPassword}
                      className={cn(
                        "w-full sm:w-auto min-h-[38px] h-9.5 px-5 rounded-full text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 touch-manipulation transition-all disabled:opacity-60",
                        pickTheme(
                          "btn-gradient-glow shadow-emerald-600/20",
                          "btn-gradient-violet shadow-violet-600/20",
                          "btn-gradient-amber shadow-orange-600/20"
                        )
                      )}
                    >
                      {isSavingPassword ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <span>Update Password</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* 2. Delete Account */}
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setIsDeleteModalOpen(true);
              }}
              className="w-full py-2.5 px-2 -mx-2 rounded-[14px] hover:bg-rose-50/50 flex items-center justify-between gap-3 transition-colors text-left cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[12px] bg-rose-50 text-rose-600 border border-rose-200/75 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4.5 h-4.5 stroke-[2.1]" />
                </div>
                <div className="min-w-0">
                  <span className="text-[13px] sm:text-sm font-bold text-rose-600 block leading-tight">
                    Delete Account
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-0.5 truncate">
                    Permanently remove profile &amp; data
                  </span>
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Bottom Sheet (Portaled to document.body to escape transform containing block) */}
      {isDeleteModalOpen &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "relative w-full max-w-md rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter",
                isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
              )}
            >
              <div
                className={cn(
                  "w-10 h-1 rounded-full mx-auto sm:hidden",
                  pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                )}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="delete-account-title"
                      className={cn(
                        "text-base font-black",
                        pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                      )}
                    >
                      Delete Account?
                    </h3>
                    <span className="inline-block mt-0.5 text-[11px] font-bold text-rose-600">
                      Permanent &amp; irreversible action
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  disabled={isDeleting}
                  aria-label="Close"
                  className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-slate-800 border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white rounded-[18px] border border-rose-200/70 p-3.5 text-xs text-slate-600 leading-relaxed">
                Deleting your account permanently removes your profile, all personal EMI records, and removes your access from shared groups.
              </div>

              {deleteError && (
                <div className="p-3 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{deleteError}</span>
                </div>
              )}

              <form onSubmit={handleDeleteAccount} className="pt-1">
                <button
                  type="submit"
                  disabled={isDeleting}
                  className="w-full min-h-[46px] h-11.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Yes, Delete My Account</span>
                  )}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
      {/* Add & Verify Email Modal (WhatsApp-only users) */}
      <AddEmailModal
        isOpen={isAddEmailOpen}
        onClose={() => setIsAddEmailOpen(false)}
        onVerified={async (verifiedEmail) => {
          setEmail(verifiedEmail);
          await refreshUser();
          window.dispatchEvent(new CustomEvent("myvello:refresh_profile"));
          showToast("Email verified! Reminders enabled.");
        }}
      />
      {/* Link & Verify WhatsApp Modal (Email/Google-only users) */}
      <LinkWhatsAppModal
        isOpen={isLinkWhatsAppOpen}
        onClose={() => setIsLinkWhatsAppOpen(false)}
        onLinked={async (linkedPhone) => {
          setPhone(linkedPhone);
          await refreshUser();
          window.dispatchEvent(new CustomEvent("myvello:refresh_profile"));
          showToast("WhatsApp linked! You can now sign in with WhatsApp.");
        }}
      />
    </>
  );
}

export default function SettingsPage({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  if (embedded) {
    return <SettingsPageContent />;
  }

  // Redirect standalone /settings visits to unified Account page (Settings first)
  redirect("/account?tab=settings");
}
