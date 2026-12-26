"use client";

import React, { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ShieldCheck } from "lucide-react";
import { Calendar, Camera, Trash2, X } from "@/components/icons/SolarIcons";
import {
  CrownIcon as Crown,
  LetterIcon as Mail,
} from "@solar-icons/react/linear";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { profileService } from "@/services/profileService";
import { cn } from "@/lib/utils";

const AvatarCropModal = dynamic(
  () => import("@/components/common/AvatarCropModal").then((mod) => mod.AvatarCropModal),
  { ssr: false }
);

const emptySubscribe = () => () => {};

/**
 * Confirmation bottom sheet/modal for removing the user's profile photo.
 */
function RemovePhotoConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isRemoving,
  isSubscriptionTheme,
  isDocumentTheme = false,
  isVehicleTheme = false,
  isDashboardTheme = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isRemoving: boolean;
  isSubscriptionTheme: boolean;
  isDocumentTheme?: boolean;
  isVehicleTheme?: boolean;
  isDashboardTheme?: boolean;
}) {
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
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isRemoving && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-sm rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 animate-sheet-up sm:animate-popup-enter space-y-4",
          pickTheme(
            "bg-[#EDF8F2] border-emerald-100/80", "bg-[#F3EFFC] border-violet-100/80", "bg-[#FFF8F1] border-amber-100/80", "bg-[#FDF6F7] border-[#F7E5E9]", "bg-[#FAF8F4] border-[#E7E5E0]"
          )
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
              <Trash2 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3
                className={cn(
                  "text-[15px] font-black",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                Remove Profile Photo?
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Your avatar will revert to your initials.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isRemoving}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-700 border border-slate-200/80 flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onConfirm}
          disabled={isRemoving}
          className="w-full min-h-[44px] h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-60"
        >
          {isRemoving ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Removing...</span>
            </>
          ) : (
            <span>Remove Photo</span>
          )}
        </button>
      </div>
    </div>,
    document.body
  );
}

/**
 * Shared profile identity card pinned above Settings & Payment History tabs.
 */
export function ProfileHeroCard() {
  const { user, refreshUser } = useAuth();
  const flags = useFeatureFlags();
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
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isRemoveAvatarModalOpen, setIsRemoveAvatarModalOpen] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  const profilePhoto = user?.profile_photo || null;
  const displayName = user?.name || "Account";
  const userPhone = (user as { phone?: string | null } | null)?.phone || null;
  const displayEmail = user?.email || null;
  const displayContact = displayEmail || (userPhone ? `+${userPhone.replace(/^\+/, "")}` : "Not set");
  const canShowPhoto = Boolean(profilePhoto && failedPhotoUrl !== profilePhoto);

  const memberSinceLabel = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : null;

  const handleSaveAvatar = async (croppedDataUrl: string) => {
    try {
      await profileService.uploadAvatar(croppedDataUrl);
      setFailedPhotoUrl(null);
      await refreshUser();
      window.dispatchEvent(new CustomEvent("myvello:refresh_profile"));
      showToast("Profile photo updated");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      showToast(errorObj.response?.data?.message || "Failed to upload photo", "error");
    }
  };

  const handleConfirmRemoveAvatar = async () => {
    setIsRemovingAvatar(true);
    try {
      await profileService.deleteAvatar();
      await refreshUser();
      window.dispatchEvent(new CustomEvent("myvello:refresh_profile"));
      setIsRemoveAvatarModalOpen(false);
      setIsAvatarModalOpen(false);
      showToast("Profile photo removed");
    } catch {
      showToast("Failed to remove photo", "error");
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "bg-white rounded-[22px] border border-slate-200/75 p-4 sm:p-5 animate-emi-stat-in",
          isDashboardTheme ? "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
        )}
      >
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          {/* Avatar with Camera Edit Trigger */}
          <div className="relative w-16 h-16 sm:w-[74px] sm:h-[74px] shrink-0">
            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              aria-label="Edit profile photo"
              className={cn(
                "relative group w-full h-full rounded-full overflow-hidden ring-2 bg-gradient-to-tr flex items-center justify-center text-white font-black text-2xl cursor-pointer shadow-xs transition-all active:scale-95 touch-manipulation",
                isDashboardTheme ? "ring-amber-500/25 from-[#141210] to-[#3A3224] hover:ring-amber-500/45" : isVehicleTheme ? "ring-[#881337]/20 from-[#4A0D1D] to-[#881337] hover:ring-[#881337]/40" : isDocumentTheme ? "ring-orange-500/20 from-[#4C1D95] to-[#7C3AED] hover:ring-orange-500/40" : isSubscriptionTheme ? "ring-violet-500/20 from-[#4C1D95] to-[#7C3AED] hover:ring-violet-500/40" : "ring-emerald-500/20 from-[#02361B] to-[#1C9E30] hover:ring-emerald-500/40"
              )}
            >
              {canShowPhoto && profilePhoto ? (
                <Image
                  src={profilePhoto}
                  alt={displayName}
                  fill
                  unoptimized
                  sizes="74px"
                  className="object-cover rounded-full"
                  onError={() => setFailedPhotoUrl(profilePhoto)}
                />
              ) : (
                <span>{displayName.charAt(0).toUpperCase()}</span>
              )}

              <div
                className={cn(
                  "absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity rounded-full",
                  isDashboardTheme ? "bg-[#141210]/45" : isVehicleTheme ? "bg-[#4A0D1D]/45" : isDocumentTheme ? "bg-[#451A03]/45" : isSubscriptionTheme ? "bg-[#1E1042]/45" : "bg-[#02361B]/45"
                )}
              >
                <Camera className="w-5 h-5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              aria-label="Change profile photo"
              title="Change photo"
              className={cn(
                "absolute right-0 -bottom-1 z-10 w-6.5 h-6.5 rounded-full text-white shadow-sm border-2 border-white flex items-center justify-center transition-transform cursor-pointer hover:scale-105 active:scale-95 touch-manipulation",
                isDashboardTheme ? "bg-[#B45309] hover:bg-[#92400E]" : isVehicleTheme ? "bg-[#881337] hover:bg-[#6B0F2B]" : isDocumentTheme ? "bg-[#EA580C] hover:bg-[#9A3412]" : isSubscriptionTheme ? "bg-[#6D28D9] hover:bg-[#5B21B6]" : "bg-[#0B8F3B] hover:bg-[#097A32]"
              )}
            >
              <Camera className="w-3.5 h-3.5 stroke-[2.3]" />
            </button>
          </div>

          {/* Identity Details */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className={cn(
                  "font-black text-[17px] sm:text-xl leading-tight truncate",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                {displayName}
              </h2>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border",
                  isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#9ADBB8]"
                )}
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Account</span>
              </span>
              {flags.enforce_plan_limits && (() => {
                const rawPlanId = String(
                  (user as { current_plan_id?: string } | null)?.current_plan_id || "free"
                ).toLowerCase();
                const planId = rawPlanId === "family" ? "ultra" : rawPlanId;
                const planLabel = planId === "ultra" ? "Ultra" : planId === "pro" ? "Pro" : "Free";
                return (
                  <Link
                    href="/account/billing"
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition-opacity hover:opacity-85",
                      planId === "ultra"
                        ? "bg-[#141210] text-amber-300 border-[#292524]"
                        : planId === "pro"
                        ? "bg-amber-50 text-[#92400E] border-amber-200/90"
                        : "bg-[#F3EFE8] text-stone-600 border-[#E7E5E0]"
                    )}
                  >
                    <Crown
                      className={cn(
                        "w-3 h-3 shrink-0",
                        planId === "ultra"
                          ? "text-amber-400"
                          : planId === "pro"
                          ? "text-[#B45309]"
                          : "text-stone-400"
                      )}
                    />
                    <span>{planLabel}</span>
                  </Link>
                );
              })()}
            </div>

            <div className="space-y-0.5">
              {(displayEmail || userPhone) ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 font-medium min-w-0">
                  {displayEmail && (
                    <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{displayEmail}</span>
                    </span>
                  )}
                  {userPhone && (
                    <span className="inline-flex items-center gap-1.5 shrink-0 tabular-nums">
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
                        <path
                          fill="#25D366"
                          d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
                        />
                        <path
                          fill="#FFFFFF"
                          d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"
                        />
                      </svg>
                      <span>+{userPhone.replace(/^\+/, "")}</span>
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 font-medium truncate flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{displayContact}</span>
                </p>
              )}

              {memberSinceLabel && (
                <p className="text-[11.5px] text-slate-400 font-medium flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Member since {memberSinceLabel}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Avatar Crop Modal */}
      <AvatarCropModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        onCropCompleteSave={handleSaveAvatar}
        onRemoveAvatar={
          profilePhoto ? () => setIsRemoveAvatarModalOpen(true) : undefined
        }
        currentAvatarUrl={profilePhoto}
        userName={displayName}
      />

      {/* Remove Avatar Confirmation Sheet */}
      <RemovePhotoConfirmModal
        isOpen={isRemoveAvatarModalOpen}
        onClose={() => setIsRemoveAvatarModalOpen(false)}
        onConfirm={handleConfirmRemoveAvatar}
        isRemoving={isRemovingAvatar}
        isSubscriptionTheme={isSubscriptionTheme}
        isDocumentTheme={isDocumentTheme}
        isVehicleTheme={isVehicleTheme}
        isDashboardTheme={isDashboardTheme}
      />
    </>
  );
}
