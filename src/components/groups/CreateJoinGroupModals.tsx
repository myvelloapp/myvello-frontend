"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Mail as MailOutline } from "lucide-react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Link as LinkIcon,
  MessageCircle,
  Plus,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { NavGroupsIcon } from "@/components/icons/NavIcons";
import {
  GROUP_FEATURE_ORDER,
  GroupFeatureType,
  getGroupNameSuggestions,
} from "@/lib/groupFeatures";
import {
  FeatureNameSuggestions,
  FeatureScopeSelector,
} from "@/components/groups/GroupFormFields";
import {
  COUNTRY_DIAL_CODES,
  CountryCodePicker,
  CountryDialOption,
  resolveCountryFromGeo,
  validateLocalPhone,
} from "@/components/ui/CountryCodePicker";
import {
  detectGeoPreferences,
  fetchGeoIpPreferences,
} from "@/lib/currencyTimezoneData";
import { familyService, FamilySummary } from "@/services/familyService";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function buildWhatsAppInviteMessage(params: {
  familyName: string;
  inviteCode?: string | null;
  token?: string | null;
}): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://myvello.app";
  const joinUrl = params.token
    ? `${origin}/family?token=${params.token}`
    : params.inviteCode
    ? `${origin}/family?code=${params.inviteCode}`
    : `${origin}/family`;

  const codeSnippet = params.inviteCode
    ? `\n🔑 *Or enter Code in-app:*\n*${params.inviteCode}*\n`
    : "";

  return `👋 *You've been invited to join '${params.familyName}' on MyVello!*

Collaborate on our shared group commitments and reminders together.

Tap here to join:
${joinUrl}
${codeSnippet}
_MyVello app — Your Life. Your Records. One Place._`;
}

interface SheetModalShellProps {
  title: string;
  subtitle: React.ReactNode;
  titleId?: string;
  isBusy?: boolean;
  zIndexClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Shared Myvello modal/bottom-sheet shell matching Mark EMI as Paid
 * (#EDF8F2 canvas, floating X button, grouped cards, sticky bottom bar).
 */
function SheetModalShell({
  title,
  subtitle,
  titleId,
  isBusy = false,
  zIndexClass = "z-[100]",
  onClose,
  children,
}: SheetModalShellProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isBusy, onClose]);

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none",
        isDashboardTheme
          ? "bg-[#0A0908]/60"
          : isVehicleTheme
          ? "bg-[#4A0D1D]/50"
          : isDocumentTheme
          ? "bg-[#451A03]/50"
          : isSubscriptionTheme
          ? "bg-[#1E1042]/55"
          : "bg-[#02361B]/50",
        zIndexClass
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={cn(
          "relative w-full max-w-lg rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up",
          isDashboardTheme ? "bg-[#FDFBF7] border-[#ECE3CC]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/90" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/90" : "bg-[#EDF8F2] border-emerald-100/90"
        )}
      >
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
                id={titleId}
                className={cn(
                  "text-[22px] sm:text-[24px] font-black tracking-tight leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                {title}
              </h3>
              <p
                className={cn(
                  "text-xs font-medium mt-0.5 truncate",
                  isDashboardTheme ? "text-[#786852]" : isVehicleTheme ? "text-[#7E525E]" : isDocumentTheme ? "text-[#8C6A4A]" : isSubscriptionTheme ? "text-[#6B5B8A]" : "text-[#5A7D6B]"
                )}
              >
                {subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50",
                isDashboardTheme ? "text-[#141210] hover:text-[#92400E] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] hover:text-[#881337] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] hover:text-[#EA580C] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] hover:text-[#6D28D9] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
              )}
              aria-label="Close modal"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {children}
      </div>
    </div>,
    document.body
  );
}

interface CreateGroupModalProps {
  isOpen: boolean;
  defaultFeature?: GroupFeatureType;
  onClose: () => void;
  onCreated: (created: FamilySummary) => Promise<void> | void;
}

function CreateGroupSheetBody({
  defaultFeature,
  onClose,
  onCreated,
}: {
  defaultFeature: GroupFeatureType;
  onClose: () => void;
  onCreated: (created: FamilySummary) => Promise<void> | void;
}) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const [name, setName] = useState("");
  const [selectedFeatures, setSelectedFeatures] = useState<GroupFeatureType[]>([
    defaultFeature,
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleFeature = (feature: GroupFeatureType) => {
    setSelectedFeatures((prev) => {
      if (prev.includes(feature)) {
        if (prev.length === 1) return prev;
        return prev.filter((f) => f !== feature);
      }
      return GROUP_FEATURE_ORDER.filter((f) => prev.includes(f) || f === feature);
    });
  };

  const placeholderExample =
    getGroupNameSuggestions(selectedFeatures)[0] || "Family Loans";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!name.trim()) {
      setErrorMsg("Please enter a name for your group.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const created = await familyService.createFamily(
        name.trim(),
        selectedFeatures
      );
      await onCreated(created);
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMsg(errorObj.response?.data?.message || "Failed to create group.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SheetModalShell
      title="Create New Group"
      subtitle="Dedicate to a single module or share members across pages"
      titleId="create-group-modal-title"
      isBusy={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Feature Scope Picker (Multi-select) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h4
                className={cn(
                  "text-[14px] font-black",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Use Group For <span className="text-rose-500">*</span>
              </h4>
              <span className="text-[10.5px] font-semibold text-slate-500">
                Tap 1 or multiple
              </span>
            </div>

            <FeatureScopeSelector
              selectedFeatures={selectedFeatures}
              onToggleFeature={toggleFeature}
              compact
            />
          </div>

          {/* Group Name White Card */}
          <div className="space-y-2">
            <h4
              className={cn(
                "text-[14px] font-black px-0.5",
                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
              )}
            >
              Group Name <span className="text-rose-500">*</span>
            </h4>

            <div
              className={cn(
                "bg-white rounded-[20px] border overflow-hidden divide-y divide-slate-100",
                isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
              )}
            >
              <div className="min-h-[52px] px-4 flex items-center gap-3">
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0",
                    isDashboardTheme ? "bg-[#F4F1EB] border-[#E7E5E0] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-amber-50 border-amber-200/70 text-orange-700" : isSubscriptionTheme ? "bg-violet-50 border-violet-200/70 text-violet-700" : "bg-emerald-50 border-emerald-200/70 text-emerald-700"
                  )}
                >
                  <Users className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  required
                  autoFocus
                  autoCapitalize="words"
                  placeholder={`e.g. ${placeholderExample}`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className={cn(
                    "flex-1 min-w-0 py-3 bg-transparent text-[15px] sm:text-sm font-bold placeholder:text-slate-400 placeholder:font-medium focus:outline-none",
                    isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                />
                {name && (
                  <button
                    type="button"
                    onClick={() => setName("")}
                    aria-label="Clear group name"
                    className="w-6 h-6 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="p-3.5">
                <FeatureNameSuggestions
                  selectedFeatures={selectedFeatures}
                  currentName={name}
                  onSelect={(preset) => {
                    setName(preset);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  compact
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA Bar matching Mark EMI as Paid */}
        <div
          className={cn(
            "px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t shrink-0",
            isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
          )}
        >
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className={cn(
              "w-full h-12 min-h-[48px] rounded-2xl text-white text-sm font-extrabold shadow-md transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation",
              isDashboardTheme ? "btn-gradient-obsidian shadow-[#141210]/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/25" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/25" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/25" : "btn-gradient-glow shadow-emerald-600/25"
            )}
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Creating Group...</span>
              </>
            ) : (
              <>
                <span>Create Group</span>
                <Plus className="w-4 h-4 stroke-[2.8]" />
              </>
            )}
          </button>
        </div>
      </form>
    </SheetModalShell>
  );
}

export function CreateGroupModal({
  isOpen,
  defaultFeature = "emi",
  onClose,
  onCreated,
}: CreateGroupModalProps) {
  const mounted = useIsMounted();
  if (!mounted || !isOpen) return null;

  return (
    <CreateGroupSheetBody
      key={defaultFeature}
      defaultFeature={defaultFeature}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}

interface JoinGroupModalProps {
  isOpen: boolean;
  initialToken?: string;
  onClose: () => void;
  onJoined: (result: {
    family_id: number;
    family_name: string;
    features?: GroupFeatureType[];
  }) => Promise<void> | void;
}

function JoinGroupSheetBody({
  initialToken,
  onClose,
  onJoined,
}: {
  initialToken: string;
  onClose: () => void;
  onJoined: (result: {
    family_id: number;
    family_name: string;
    features?: GroupFeatureType[];
  }) => Promise<void> | void;
}) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const [joinToken, setJoinToken] = useState(initialToken);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinToken.trim()) return;

    setIsJoining(true);
    setJoinError(null);
    try {
      const res = await familyService.acceptInvitation(joinToken.trim());
      await onJoined(res);
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setJoinError(
        errorObj.response?.data?.message ||
          "Invalid or expired group code or invitation token."
      );
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <SheetModalShell
      title="Join Group"
      subtitle="Enter 6-character code or paste an invite link"
      titleId="join-group-modal-title"
      isBusy={isJoining}
      onClose={onClose}
    >
      <form onSubmit={handleJoin} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
          {joinError && (
            <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{joinError}</span>
            </div>
          )}

          <div className="space-y-2">
            <h4
              className={cn(
                "text-[14px] font-black px-0.5",
                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
              )}
            >
              Group Code or Link <span className="text-rose-500">*</span>
            </h4>

            <div
              className={cn(
                "bg-white rounded-[20px] border divide-y",
                isDashboardTheme ? "border-[#EAE3D7]/70 divide-[#EFE9DF] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F3DDE3]/75 divide-[#F5E4E8] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/75 divide-amber-100/60 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/75 divide-violet-100/60 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/75 divide-emerald-100/60 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
              )}
            >
              <label
                htmlFor="join-group-token-input"
                className="min-h-[56px] px-4 flex items-center gap-3 cursor-text rounded-t-[20px]"
              >
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0",
                    isDashboardTheme ? "bg-[#F4F1EB] border-[#E7E5E0] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-amber-50 border-amber-200/70 text-orange-700" : isSubscriptionTheme ? "bg-violet-50 border-violet-200/70 text-violet-700" : "bg-emerald-50 border-emerald-200/70 text-emerald-700"
                  )}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                </div>

                <input
                  id="join-group-token-input"
                  type="text"
                  required
                  autoFocus
                  inputMode="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="e.g. FAM-TI6FSK"
                  value={joinToken}
                  onChange={(e) => {
                    setJoinToken(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  className={cn(
                    "flex-1 min-w-0 py-3 bg-transparent font-mono text-[15px] sm:text-sm font-black placeholder:font-sans placeholder:font-medium focus:outline-none tracking-wide",
                    isDashboardTheme ? "text-[#141210] placeholder:text-[#8C7A63]" : isVehicleTheme ? "text-[#4A0D1D] placeholder:text-[#A07A85]" : isDocumentTheme ? "text-[#451A03] placeholder:text-[#A8896A]" : isSubscriptionTheme ? "text-[#1E1042] placeholder:text-[#8F84A8]" : "text-[#02361B] placeholder:text-[#7A9E8B]"
                  )}
                />

                {joinToken && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setJoinToken("");
                    }}
                    aria-label="Clear code"
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer",
                      isDashboardTheme ? "text-[#8C7A63] hover:text-[#141210] hover:bg-[#F4F1EB]" : isVehicleTheme ? "text-[#A07A85] hover:text-[#4A0D1D] hover:bg-[#FCEEF1]" : isDocumentTheme ? "text-[#A8896A] hover:text-[#451A03] hover:bg-amber-50" : isSubscriptionTheme ? "text-[#8F84A8] hover:text-[#1E1042] hover:bg-violet-50" : "text-[#7A9E8B] hover:text-[#02361B] hover:bg-emerald-50"
                    )}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </label>

              <div
                className={cn(
                  "px-4 py-3 flex items-center gap-2.5 text-[11px] font-medium rounded-b-[20px]",
                  isDashboardTheme ? "text-[#786852]" : isVehicleTheme ? "text-[#7E525E]" : isDocumentTheme ? "text-[#8C6A4A]" : isSubscriptionTheme ? "text-[#6B5B8A]" : "text-[#5A7D6B]"
                )}
              >
                <NavGroupsIcon.Outline
                  className={cn(
                    "w-3.5 h-3.5 shrink-0",
                    isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-orange-600" : isSubscriptionTheme ? "text-violet-600" : "text-emerald-600"
                  )}
                />
                <span>
                  Works with{" "}
                  <span
                    className={cn(
                      "font-mono font-bold",
                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  >
                    FAM-XXXXXX
                  </span>{" "}
                  codes or shared invite links.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA Bar matching Mark EMI as Paid */}
        <div
          className={cn(
            "px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t shrink-0",
            isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
          )}
        >
          <button
            type="submit"
            disabled={isJoining || !joinToken.trim()}
            className={cn(
              "w-full h-12 min-h-[48px] rounded-2xl text-white text-sm font-extrabold shadow-md transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation",
              isDashboardTheme ? "btn-gradient-obsidian shadow-[#141210]/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/25" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/25" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/25" : "btn-gradient-glow shadow-emerald-600/25"
            )}
          >
            {isJoining ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Joining Group...</span>
              </>
            ) : (
              <>
                <span>Join Group</span>
                <Check className="w-4 h-4 stroke-[2.8]" />
              </>
            )}
          </button>
        </div>
      </form>
    </SheetModalShell>
  );
}

export function JoinGroupModal({
  isOpen,
  initialToken = "",
  onClose,
  onJoined,
}: JoinGroupModalProps) {
  const mounted = useIsMounted();
  if (!mounted || !isOpen) return null;

  return (
    <JoinGroupSheetBody
      key={initialToken}
      initialToken={initialToken}
      onClose={onClose}
      onJoined={onJoined}
    />
  );
}

interface InviteMemberModalProps {
  group: { id: number; name: string; invite_code?: string } | null;
  onClose: () => void;
  onInvited: () => Promise<void> | void;
  onCopyToast?: (msg: string) => void;
}

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn(className, "shrink-0")}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m0 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.39c.01-4.54 3.7-8.24 8.26-8.24M8.53 7.33c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.16 1.73 2.65 4.2 3.71 2.08.9 2.5.72 2.95.67.45-.05 1.46-.6 1.66-1.17.21-.57.21-1.06.15-1.17-.06-.1-.23-.16-.47-.28s-1.46-.72-1.69-.8c-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.15.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.36-1.71-.15-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.47-.41-.41-.56-.42-.14 0-.31-.01-.47-.01" />
    </svg>
  );
}

function InviteMemberSheetBody({
  group,
  onClose,
  onInvited,
  onCopyToast,
}: {
  group: { id: number; name: string; invite_code?: string };
  onClose: () => void;
  onInvited: () => Promise<void> | void;
  onCopyToast?: (msg: string) => void;
}) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const pickerTheme = isDashboardTheme
    ? "obsidian"
    : isVehicleTheme
    ? "maroon"
    : isDocumentTheme
    ? "amber"
    : isSubscriptionTheme
    ? "violet"
    : "emerald";
  const initialCountry = React.useMemo(() => {
    const geo = detectGeoPreferences();
    return resolveCountryFromGeo(geo.country, geo.currency);
  }, []);
  const phoneInputRef = React.useRef<HTMLInputElement>(null);

  const [inviteChannel, setInviteChannel] = useState<"email" | "whatsapp">("whatsapp");
  const [inviteEmail, setInviteEmail] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryDialOption>(initialCountry);
  const [hasManualCountry, setHasManualCountry] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [isSending, setIsSending] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);

  useEffect(() => {
    if (hasManualCountry) return;
    let cancelled = false;
    fetchGeoIpPreferences().then((geo) => {
      if (cancelled || !geo || hasManualCountry) return;
      setSelectedCountry(resolveCountryFromGeo(geo.country, geo.currency));
    });
    return () => {
      cancelled = true;
    };
  }, [hasManualCountry]);

  const localPhoneDigits = phoneInput.replace(/\D/g, "");
  const normalizedPhoneDigits = localPhoneDigits
    ? `${selectedCountry.dial.replace(/\D/g, "")}${localPhoneDigits}`
    : "";

  const handleOpenWhatsApp = () => {
    if (localPhoneDigits) {
      const validationErr = validateLocalPhone(localPhoneDigits, selectedCountry);
      if (validationErr) {
        setWhatsappError(validationErr);
        phoneInputRef.current?.focus();
        return;
      }
    }
    setWhatsappError(null);
    const message = buildWhatsAppInviteMessage({
      familyName: group.name,
      inviteCode: group.invite_code,
    });
    const encoded = encodeURIComponent(message);
    const url = normalizedPhoneDigits
      ? `https://wa.me/${normalizedPhoneDigits}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    onCopyToast?.(
      normalizedPhoneDigits
        ? "Opening WhatsApp chat..."
        : "Opening WhatsApp share..."
    );
    onClose();
  };

  const copyInviteUrl = (token: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    navigator.clipboard.writeText(`${origin}/family?token=${token}`);
    onCopyToast?.("Invite link copied to clipboard!");
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteChannel === "whatsapp") {
      handleOpenWhatsApp();
      return;
    }
    if (!inviteEmail.trim()) return;

    setIsSending(true);
    setInviteError(null);
    try {
      const result = await familyService.inviteMember(
        group.id,
        inviteEmail.trim(),
        inviteRole
      );
      setGeneratedToken(result.invitation_token);
      setInvitedEmail(result.email);
      setSuccessMsg(`Invitation sent to ${result.email}!`);
      setInviteEmail("");
      await onInvited();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setInviteError(
        errorObj.response?.data?.message || "Failed to send invitation."
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SheetModalShell
      title="Invite Group Member"
      subtitle={
        <>
          Collaborate in{" "}
          <span
            className={cn(
              "font-bold",
              isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#EA580C]" : isSubscriptionTheme ? "text-[#6D28D9]" : "text-[#0E6A39]"
            )}
          >
            {group.name}
          </span>
        </>
      }
      titleId="invite-member-modal-title"
      isBusy={isSending}
      zIndexClass="z-[110]"
      onClose={onClose}
    >
      {successMsg && generatedToken ? (
        <div className="px-4 sm:px-6 pb-6 pt-1 space-y-4">
          <div
            className={cn(
              "bg-white rounded-[22px] border p-6 text-center space-y-3.5",
              isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
            )}
          >
            <div
              className={cn(
                "w-13 h-13 border rounded-2xl flex items-center justify-center mx-auto shadow-2xs",
                isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#EA580C]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] text-[#6D28D9]" : "bg-[#E7F8EE] border-[#BDEBD0] text-[#1C9E30]"
              )}
            >
              <CheckCircle2 className="w-7 h-7 stroke-[2.2]" />
            </div>
            <h4
              className={cn(
                "text-base font-black tracking-tight",
                isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
              )}
            >
              {successMsg}
            </h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              Share the direct invite link with{" "}
              <strong
                className={
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                }
              >
                {invitedEmail}
              </strong>
              :
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => copyInviteUrl(generatedToken)}
                className={cn(
                  "flex-1 min-h-[44px] px-3 rounded-xl bg-slate-50 border font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 touch-manipulation",
                  isDashboardTheme ? "hover:bg-[#F4F1EB] border-[#E7E5E0] text-[#141210]" : isVehicleTheme ? "hover:bg-[#FCEEF1] border-[#F7E5E9] text-[#4A0D1D]" : isDocumentTheme ? "hover:bg-amber-50 border-amber-200/80 text-[#451A03]" : isSubscriptionTheme ? "hover:bg-violet-50 border-violet-200/80 text-[#1E1042]" : "hover:bg-emerald-50 border-emerald-200/80 text-[#02361B]"
                )}
              >
                <Copy
                  className={cn(
                    "w-3.5 h-3.5",
                    isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-orange-600" : isSubscriptionTheme ? "text-violet-600" : "text-emerald-600"
                  )}
                />
                <span>Copy Link</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  buildWhatsAppInviteMessage({
                    familyName: group.name,
                    inviteCode: group.invite_code,
                    token: generatedToken,
                  })
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 touch-manipulation"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={cn(
              "w-full h-12 rounded-2xl text-white text-sm font-extrabold shadow-md flex items-center justify-center cursor-pointer active:scale-[0.99] touch-manipulation",
              isDashboardTheme ? "btn-gradient-obsidian shadow-[#141210]/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/25" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/25" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/25" : "btn-gradient-glow shadow-emerald-600/25"
            )}
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSendInvite} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
            {inviteError && (
              <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{inviteError}</span>
              </div>
            )}

            {/* Channel Switcher: Email (automatic) | WhatsApp (free direct chat) */}
            <div
              role="tablist"
              aria-label="Invite method"
              className={cn(
                "bg-white rounded-2xl border p-1 grid grid-cols-2 gap-1",
                isDashboardTheme
                  ? "border-[#EAE3D7]/70"
                  : isVehicleTheme
                  ? "border-[#F3DDE3]/75"
                  : isDocumentTheme
                  ? "border-amber-100/80"
                  : isSubscriptionTheme
                  ? "border-violet-100/80"
                  : "border-emerald-100/80"
              )}
            >
              <button
                type="button"
                role="tab"
                aria-selected={inviteChannel === "whatsapp"}
                onClick={() => {
                  setInviteChannel("whatsapp");
                  setInviteError(null);
                }}
                className={cn(
                  "h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation",
                  inviteChannel === "whatsapp"
                    ? "bg-[#E8FBEF] text-[#15803D] border border-[#B7ECCB] shadow-2xs"
                    : "text-[#786852] hover:bg-[#FAF8F4] border border-transparent"
                )}
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={inviteChannel === "email"}
                onClick={() => {
                  setInviteChannel("email");
                  setInviteError(null);
                }}
                className={cn(
                  "h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation",
                  inviteChannel === "email"
                    ? isDashboardTheme
                      ? "bg-[#F4F1EB] text-[#141210] border border-[#D8D1C4]/70 shadow-2xs"
                      : isVehicleTheme
                      ? "bg-[#FCEEF1] text-[#4A0D1D] border border-[#F2CFD7]/70 shadow-2xs"
                      : isDocumentTheme
                      ? "bg-[#FFF3EB] text-[#451A03] border border-[#FED7AA] shadow-2xs"
                      : isSubscriptionTheme
                      ? "bg-[#EFE7FE] text-[#1E1042] border border-[#DDD6FE] shadow-2xs"
                      : "bg-[#E7F8EE] text-[#02361B] border border-[#BDEBD0] shadow-2xs"
                    : "text-[#786852] hover:bg-[#FAF8F4] border border-transparent"
                )}
              >
                <MailOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Email</span>
              </button>
            </div>

            {inviteChannel === "whatsapp" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h4
                    className={cn(
                      "text-[14px] font-black",
                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  >
                    WhatsApp Number
                  </h4>
                  <span className="text-[10.5px] font-semibold text-[#8C7A63]">
                    Optional &bull; Free
                  </span>
                </div>

                <div
                  className={cn(
                    "relative flex items-center w-full min-h-[54px] h-[54px] rounded-[20px] border bg-white transition-all",
                    whatsappError
                      ? "border-rose-400 ring-2 ring-rose-500/15"
                      : isDashboardTheme
                      ? "border-[#EAE3D7]/80 focus-within:border-[#B45309]/60 focus-within:ring-2 focus-within:ring-[#B45309]/12 shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]"
                      : isVehicleTheme
                      ? "border-[#F3DDE3]/85 focus-within:border-[#881337]/60 focus-within:ring-2 focus-within:ring-[#881337]/12 shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]"
                      : isDocumentTheme
                      ? "border-amber-200/80 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-500/15 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]"
                      : isSubscriptionTheme
                      ? "border-violet-200/80 focus-within:border-violet-600 focus-within:ring-2 focus-within:ring-violet-500/15 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]"
                      : "border-emerald-200/80 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                  )}
                >
                  <CountryCodePicker
                    value={selectedCountry}
                    theme={pickerTheme}
                    onChange={(c) => {
                      setSelectedCountry(c);
                      setHasManualCountry(true);
                      setPhoneInput((prev) => prev.replace(/\D/g, "").slice(0, c.maxDigits));
                      if (whatsappError) setWhatsappError(null);
                    }}
                    onAfterSelect={() => phoneInputRef.current?.focus()}
                    className="rounded-l-[19px] pl-3.5"
                  />

                  <div
                    className={cn(
                      "w-px h-6 shrink-0",
                      isDashboardTheme ? "bg-[#EAE3D7]" : isVehicleTheme ? "bg-[#F3DDE3]" : isDocumentTheme ? "bg-amber-200/80" : isSubscriptionTheme ? "bg-violet-200/80" : "bg-emerald-200/80"
                    )}
                  />

                  <input
                    ref={phoneInputRef}
                    id="invite-whatsapp-phone"
                    type="tel"
                    autoFocus
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={selectedCountry.maxDigits}
                    placeholder="WhatsApp number"
                    value={phoneInput}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData("text");
                      if (!pasted) return;
                      e.preventDefault();
                      let cleaned = pasted.replace(/\D/g, "");
                      let activeCountry = selectedCountry;

                      if (pasted.trim().startsWith("+") && cleaned.length > 0) {
                        const matched = [...COUNTRY_DIAL_CODES]
                          .sort((a, b) => b.dial.length - a.dial.length)
                          .find((c) => cleaned.startsWith(c.dial.replace(/\D/g, "")));
                        if (matched) {
                          activeCountry = matched;
                          setSelectedCountry(matched);
                          setHasManualCountry(true);
                          cleaned = cleaned.slice(matched.dial.replace(/\D/g, "").length);
                        }
                      } else {
                        const dialDigits = activeCountry.dial.replace(/\D/g, "");
                        if (cleaned.length > activeCountry.maxDigits && cleaned.startsWith(dialDigits)) {
                          cleaned = cleaned.slice(dialDigits.length);
                        }
                      }

                      if (cleaned.length > activeCountry.maxDigits && cleaned.startsWith("0")) {
                        cleaned = cleaned.replace(/^0+/, "");
                      }
                      setPhoneInput(cleaned.slice(0, activeCountry.maxDigits));
                      if (whatsappError) setWhatsappError(null);
                    }}
                    onChange={(e) => {
                      let cleaned = e.target.value.replace(/\D/g, "");
                      const dialDigits = selectedCountry.dial.replace(/\D/g, "");
                      if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith(dialDigits)) {
                        cleaned = cleaned.slice(dialDigits.length);
                      }
                      if (cleaned.length > selectedCountry.maxDigits && cleaned.startsWith("0")) {
                        cleaned = cleaned.replace(/^0+/, "");
                      }
                      setPhoneInput(cleaned.slice(0, selectedCountry.maxDigits));
                      if (whatsappError) setWhatsappError(null);
                    }}
                    className={cn(
                      "flex-1 min-w-0 h-full px-3 bg-transparent text-[15px] sm:text-sm font-bold placeholder:font-medium focus:outline-none tabular-nums",
                      isDashboardTheme ? "text-[#141210] placeholder:text-[#8C7A63]" : isVehicleTheme ? "text-[#4A0D1D] placeholder:text-[#A07A85]" : isDocumentTheme ? "text-[#451A03] placeholder:text-[#A8896A]" : isSubscriptionTheme ? "text-[#1E1042] placeholder:text-[#8F84A8]" : "text-[#02361B] placeholder:text-[#7A9E8B]"
                    )}
                  />

                  {phoneInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneInput("");
                        setWhatsappError(null);
                        phoneInputRef.current?.focus();
                      }}
                      aria-label="Clear phone number"
                      className="w-6 h-6 mr-3 rounded-full text-[#8C7A63] hover:text-[#141210] hover:bg-[#F4F1EB] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {whatsappError ? (
                  <div className="flex items-center gap-1.5 text-[#F43F5E] text-[11px] font-semibold px-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{whatsappError}</span>
                  </div>
                ) : (
                  <p className="text-[11px] font-medium text-[#786852] px-1 leading-relaxed">
                    {normalizedPhoneDigits
                      ? "Opens this exact person’s WhatsApp chat with the invite link & code ready to send."
                      : "Leave empty to pick any contact or group directly inside WhatsApp."}
                  </p>
                )}
              </div>
            ) : (
            /* Recipient Card */
            <div className="space-y-2">
              <h4
                className={cn(
                  "text-[14px] font-black px-0.5",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Email Address <span className="text-rose-500">*</span>
              </h4>

              <div
                className={cn(
                  "bg-white rounded-[20px] border",
                  isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                )}
              >
                <label
                  htmlFor="invite-member-email"
                  className="min-h-[54px] px-4 flex items-center gap-3 cursor-text"
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0",
                      isDashboardTheme ? "bg-[#F4F1EB] border-[#EAE3D7]/75 text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F2CFD7]/75 text-[#881337]" : isDocumentTheme ? "bg-amber-50 border-amber-200/70 text-orange-700" : isSubscriptionTheme ? "bg-violet-50 border-violet-200/70 text-violet-700" : "bg-emerald-50 border-emerald-200/70 text-emerald-700"
                    )}
                  >
                    <MailOutline className="w-4 h-4" strokeWidth={1.9} />
                  </div>
                  <input
                    id="invite-member-email"
                    type="email"
                    required
                    autoFocus
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="spouse@gmail.com"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError(null);
                    }}
                    className={cn(
                      "flex-1 min-w-0 py-3 bg-transparent text-[15px] sm:text-sm font-semibold focus:outline-none",
                      isDashboardTheme ? "text-[#141210] placeholder:text-[#8C7A63]" : isVehicleTheme ? "text-[#4A0D1D] placeholder:text-[#A07A85]" : isDocumentTheme ? "text-[#451A03] placeholder:text-[#A8896A]" : isSubscriptionTheme ? "text-[#1E1042] placeholder:text-[#8F84A8]" : "text-[#02361B] placeholder:text-[#7A9E8B]"
                    )}
                  />
                </label>
              </div>
            </div>
            )}

            {/* Member Role Card (Shown on BOTH Email & WhatsApp tabs) */}
            <div className="space-y-2">
              <h4
                className={cn(
                  "text-[14px] font-black px-0.5",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Access Role
              </h4>

              <div
                className={cn(
                  "bg-white rounded-[20px] border p-2 grid grid-cols-2 gap-1.5",
                  isDashboardTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "border-amber-100/80 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => setInviteRole("member")}
                  className={cn(
                    "p-2.5 rounded-[14px] border text-left transition-all cursor-pointer flex items-center justify-between gap-2 touch-manipulation",
                    inviteRole === "member"
                      ? isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] shadow-2xs" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] shadow-2xs" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] shadow-2xs" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] shadow-2xs" : "bg-[#E7F8EE] border-[#BDEBD0] shadow-2xs"
                      : "bg-white border-transparent hover:bg-slate-50"
                  )}
                >
                  <div className="min-w-0">
                    <span
                      className={cn(
                        "font-bold text-xs block",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      Member
                    </span>
                    <span
                      className={cn(
                        "text-[10px] block truncate",
                        isDashboardTheme ? "text-[#786852]" : isVehicleTheme ? "text-[#7E525E]" : isDocumentTheme ? "text-[#8C6A4A]" : isSubscriptionTheme ? "text-[#6B5B8A]" : "text-[#5A7D6B]"
                      )}
                    >
                      View &amp; share items
                    </span>
                  </div>
                  {inviteRole === "member" && (
                    <span
                      className={cn(
                        "w-4.5 h-4.5 rounded-full text-white flex items-center justify-center shrink-0",
                        isDashboardTheme ? "bg-[#1C1917] text-amber-300" : isVehicleTheme ? "bg-[#881337]" : isDocumentTheme ? "bg-[#EA580C]" : isSubscriptionTheme ? "bg-[#6D28D9]" : "bg-[#1C9E30]"
                      )}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setInviteRole("admin")}
                  className={cn(
                    "p-2.5 rounded-[14px] border text-left transition-all cursor-pointer flex items-center justify-between gap-2 touch-manipulation",
                    inviteRole === "admin"
                      ? isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] shadow-2xs" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] shadow-2xs" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] shadow-2xs" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] shadow-2xs" : "bg-[#E7F8EE] border-[#BDEBD0] shadow-2xs"
                      : "bg-white border-transparent hover:bg-slate-50"
                  )}
                >
                  <div className="min-w-0">
                    <span
                      className={cn(
                        "font-bold text-xs block",
                        isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                      )}
                    >
                      Admin
                    </span>
                    <span
                      className={cn(
                        "text-[10px] block truncate",
                        isDashboardTheme ? "text-[#786852]" : isVehicleTheme ? "text-[#7E525E]" : isDocumentTheme ? "text-[#8C6A4A]" : isSubscriptionTheme ? "text-[#6B5B8A]" : "text-[#5A7D6B]"
                      )}
                    >
                      Also invite others
                    </span>
                  </div>
                  {inviteRole === "admin" && (
                    <span
                      className={cn(
                        "w-4.5 h-4.5 rounded-full text-white flex items-center justify-center shrink-0",
                        isDashboardTheme ? "bg-[#1C1917] text-amber-300" : isVehicleTheme ? "bg-[#881337]" : isDocumentTheme ? "bg-[#EA580C]" : isSubscriptionTheme ? "bg-[#6D28D9]" : "bg-[#1C9E30]"
                      )}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              </div>
              {inviteChannel === "whatsapp" && inviteRole === "admin" && (
                <p className="text-[10.5px] font-medium text-[#8C7A63] px-1">
                  Code joins as Member first — switch to Admin under Members after they join.
                </p>
              )}
            </div>
          </div>

          <div
            className={cn(
              "px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-md border-t shrink-0",
              isDashboardTheme ? "border-[#EAE3D7]/80" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
            )}
          >
            {inviteChannel === "whatsapp" ? (
              <button
                type="submit"
                className="w-full h-12 min-h-[48px] rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-sm font-extrabold shadow-md shadow-[#25D366]/25 transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 touch-manipulation"
              >
                <WhatsAppIcon className="w-4 h-4 text-white" />
                <span>Send Invite</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSending || !inviteEmail.trim()}
                className={cn(
                  "w-full h-12 min-h-[48px] rounded-2xl text-white text-sm font-extrabold shadow-md transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation",
                  isDashboardTheme ? "btn-gradient-obsidian shadow-[#141210]/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/25" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/25" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/25" : "btn-gradient-glow shadow-emerald-600/25"
                )}
              >
                {isSending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Sending Invite...</span>
                  </>
                ) : (
                  <>
                    <MailOutline className="w-4 h-4" strokeWidth={2} />
                    <span>Send Invite</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      )}
    </SheetModalShell>
  );
}

export function InviteMemberModal({
  group,
  onClose,
  onInvited,
  onCopyToast,
}: InviteMemberModalProps) {
  const mounted = useIsMounted();
  if (!mounted || !group) return null;

  return (
    <InviteMemberSheetBody
      key={group.id}
      group={group}
      onClose={onClose}
      onInvited={onInvited}
      onCopyToast={onCopyToast}
    />
  );
}
