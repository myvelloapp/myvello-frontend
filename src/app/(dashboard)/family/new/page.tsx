"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  Plus,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewGroupSkeleton } from "@/components/groups/NewGroupSkeleton";
import {
  FeatureNameSuggestions,
  FeatureScopeSelector,
} from "@/components/groups/GroupFormFields";
import { familyService } from "@/services/familyService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import {
  GROUP_FEATURE_ORDER,
  GROUP_NAME_SUGGESTIONS,
  GroupFeatureType,
  normalizeGroupFeatures,
} from "@/lib/groupFeatures";
import { cn } from "@/lib/utils";

function resolveSafeReturnPath(
  raw: string | null,
  editGroupId?: number
): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return editGroupId ? `/family/${editGroupId}` : "/family";
}

function parseInitialFeature(
  raw: string | null,
  isSubscriptionTheme = false,
  isDocumentTheme = false,
  isVehicleTheme = false
): GroupFeatureType {
  if (raw === "emi" || raw === "subscription" || raw === "document" || raw === "vehicle") {
    return raw;
  }
  if (isVehicleTheme) return "vehicle";
  if (isDocumentTheme) return "document";
  return isSubscriptionTheme ? "subscription" : "emi";
}

function CreateNewGroupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    switchWorkspace,
    refreshWorkspaces,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme,
  } = useWorkspace();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();

  const editParam = searchParams.get("edit");
  const parsedEditId = editParam ? Number(editParam) : undefined;
  const editGroupId =
    parsedEditId && !Number.isNaN(parsedEditId) && parsedEditId > 0
      ? parsedEditId
      : undefined;
  const isEditMode = Boolean(editGroupId);

  const featureParam = searchParams.get("feature");
  const initialFeature = parseInitialFeature(
    featureParam,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme
  );
  const isMaroonTheme =
    featureParam === "vehicle" ||
    (featureParam !== "emi" &&
      featureParam !== "subscription" &&
      featureParam !== "document" &&
      isVehicleTheme);
  const isVioletTheme =
    !isMaroonTheme &&
    (featureParam === "subscription" ||
      (featureParam !== "emi" && featureParam !== "document" && isSubscriptionTheme));
  const isAmberTheme =
    !isMaroonTheme &&
    (featureParam === "document" ||
      (featureParam !== "emi" && featureParam !== "subscription" && isDocumentTheme));
  const isObsidianTheme =
    !isMaroonTheme &&
    !isVioletTheme &&
    !isAmberTheme &&
    featureParam !== "emi" &&
    featureParam !== "subscription" &&
    featureParam !== "document" &&
    featureParam !== "vehicle" &&
    isDashboardTheme;
  const returnPath = resolveSafeReturnPath(
    searchParams.get("returnTo"),
    editGroupId
  );

  const [selectedFeatures, setSelectedFeatures] = useState<GroupFeatureType[]>(
    [initialFeature]
  );
  const [name, setName] = useState("");
  const [isEditLoading, setIsEditLoading] = useState<boolean>(isEditMode);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPopupExiting, setIsPopupExiting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isEditMode) {
      document.title = "Edit Group - Myvello";
    }
  }, [isEditMode]);

  useEffect(() => {
    if (!editGroupId || isAuthLoading || !user) return;
    let cancelled = false;

    familyService
      .getFamily(editGroupId)
      .then((data) => {
        if (cancelled) return;
        if (!data.is_owner) {
          setEditLoadError("Only the group owner can edit this group.");
          return;
        }
        setName(data.name);
        setSelectedFeatures(normalizeGroupFeatures(data.features));
        setEditLoadError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const errorObj = err as { response?: { data?: { message?: string } } };
        setEditLoadError(
          errorObj.response?.data?.message ||
            "Group not found or you do not have permission to edit it."
        );
      })
      .finally(() => {
        if (!cancelled) setIsEditLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [editGroupId, isAuthLoading, user]);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting || isSubmitting) return;
    const rawReturnTo = searchParams.get("returnTo");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: returnPath, returnTo: rawReturnTo });
      return;
    }
    setIsPopupExiting(true);
    setTimeout(() => {
      goBack({ fallback: returnPath, returnTo: rawReturnTo });
    }, 200);
  }, [isPopupExiting, isSubmitting, goBack, returnPath, searchParams]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClosePopup();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClosePopup]);

  const toggleFeature = (feature: GroupFeatureType) => {
    setSelectedFeatures((prev) => {
      if (prev.includes(feature)) {
        if (prev.length === 1) return prev;
        return prev.filter((f) => f !== feature);
      }
      return GROUP_FEATURE_ORDER.filter((f) => prev.includes(f) || f === feature);
    });
  };

  const primaryFeature = selectedFeatures[0] || "emi";
  const placeholderExample =
    GROUP_NAME_SUGGESTIONS[primaryFeature]?.[0] || "Family Loans";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isPopupExiting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg("Please enter a name for your group.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (isEditMode && editGroupId) {
        await familyService.updateFamily(editGroupId, {
          name: trimmedName,
          features: selectedFeatures,
        });
        await refreshWorkspaces(true);
        showToast(`Updated '${trimmedName}'!`);
        router.replace(returnPath);
      } else {
        const created = await familyService.createFamily(
          trimmedName,
          selectedFeatures
        );
        await refreshWorkspaces(true);
        const createdFeatures = normalizeGroupFeatures(created.features);
        if (created.id) {
          switchWorkspace(created.id, createdFeatures[0]);
        }

        showToast(`Created '${created.name}'!`);
        router.replace(returnPath);
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMsg(
        errorObj.response?.data?.message ||
          (isEditMode ? "Failed to update group." : "Failed to create group.")
      );
      setIsSubmitting(false);
    }
  };

  if ((isAuthLoading && !user) || isEditLoading) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <NewGroupSkeleton />
      </DashboardLayout>
    );
  }

  if (isEditMode && editLoadError) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="relative w-full max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1
            className={cn(
              "text-xl sm:text-2xl font-black tracking-tight",
              isObsidianTheme ? "text-[#141210]" : isMaroonTheme ? "text-[#4A0D1D]" : isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
            )}
          >
            Unable to Open Edit Group
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
            {editLoadError}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href={returnPath} className="w-full sm:w-auto">
              <button
                type="button"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Group Details</span>
              </button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button (matches Add New EMI) */}
      <header
        className={cn(
          "hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none",
          isPopupExiting ? "animate-popup-exit" : "animate-popup-enter"
        )}
      >
        <button
          type="button"
          onClick={handleClosePopup}
          disabled={isPopupExiting || isSubmitting}
          aria-label={
            isEditMode
              ? "Close popup and return to Group Details"
              : "Close popup and return to My Groups"
          }
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-slate-300"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        className={cn(
          "relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto select-none",
          isPopupExiting
            ? "animate-popup-exit pointer-events-none"
            : "animate-popup-enter"
        )}
      >
        <div className="max-w-[780px] mx-auto space-y-5">
          {/* Top Bar: Mobile Back + Heading (matches Add New EMI & My Groups) */}
          <div className="flex items-center justify-between gap-3 pb-1 lg:pb-0 animate-emi-stat-in">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleClosePopup}
                disabled={isPopupExiting || isSubmitting}
                aria-label={
                  isEditMode ? "Back to Group Details" : "Back to My Groups"
                }
                title="Back (Esc)"
                className={cn(
                  "lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                  isObsidianTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.14)]" : isMaroonTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)]" : isAmberTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)]" : isVioletTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
                )}
              >
                <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
              </button>

              <h1
                className={cn(
                  "text-[15px] sm:text-lg lg:text-[30px] font-black tracking-tight truncate",
                  isObsidianTheme ? "text-[#141210]" : isMaroonTheme ? "text-[#4A0D1D]" : isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                {isEditMode ? "Edit Group" : "Create New Group"}
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Section 1: Use Group For * */}
            <div className="space-y-2.5 animate-emi-loan-in">
              <div className="flex items-center justify-between gap-2">
                <h2
                  className={cn(
                    "text-[15px] sm:text-base font-black",
                    isObsidianTheme ? "text-[#141210]" : isMaroonTheme ? "text-[#4A0D1D]" : isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  Use Group For <span className="text-rose-500">*</span>
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Tap 1 or multiple
                </span>
              </div>

              <FeatureScopeSelector
                selectedFeatures={selectedFeatures}
                onToggleFeature={toggleFeature}
              />
            </div>

            {/* Section 2: Group Name * White Card (Input + Divider + Stacked Dynamic Suggestions) */}
            <div
              className="space-y-2.5 animate-emi-loan-in"
              style={{ animationDelay: "45ms" }}
            >
              <h2
                className={cn(
                  "text-[15px] sm:text-base font-black",
                  isObsidianTheme ? "text-[#141210]" : isMaroonTheme ? "text-[#4A0D1D]" : isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Group Name <span className="text-rose-500">*</span>
              </h2>

              <div
                className={cn(
                  "bg-white rounded-[20px] border overflow-hidden divide-y divide-slate-100",
                  isObsidianTheme ? "border-[#E7E5E0] shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isMaroonTheme ? "border-[#F5D5DC] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.08)]" : isAmberTheme ? "border-amber-100/85 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isVioletTheme ? "border-violet-100/85 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/85 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
                )}
              >
                {/* Input Row */}
                <div className="flex items-center gap-3 px-4 min-h-[54px] sm:min-h-[58px]">
                  <Users
                    className={cn(
                      "w-4.5 h-4.5 sm:w-5 sm:h-5 shrink-0",
                      isObsidianTheme ? "text-[#B45309]" : isMaroonTheme ? "text-[#881337]" : isAmberTheme ? "text-[#EA580C]" : isVioletTheme ? "text-[#6D28D9]" : "text-[#13694B]"
                    )}
                  />
                  <input
                    type="text"
                    required
                    autoFocus={!isEditMode}
                    autoCapitalize="words"
                    placeholder={`e.g. ${placeholderExample}`}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className={cn(
                      "w-full py-3 bg-transparent text-[15px] sm:text-[15px] font-bold placeholder:text-slate-400 placeholder:font-semibold focus:outline-none",
                      isObsidianTheme ? "text-[#141210]" : isMaroonTheme ? "text-[#4A0D1D]" : isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  />
                  {name && (
                    <button
                      type="button"
                      onClick={() => setName("")}
                      aria-label="Clear group name"
                      className="w-7 h-7 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Stacked Feature-Specific Suggestions Row */}
                <div className="p-4 sm:px-5 sm:py-4">
                  <FeatureNameSuggestions
                    selectedFeatures={selectedFeatures}
                    currentName={name}
                    onSelect={(preset) => {
                      setName(preset);
                      if (errorMsg) setErrorMsg(null);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Submit Button: Full-Width Create Group + / Save Changes ✓ */}
            <div
              className="pt-1 animate-emi-loan-in"
              style={{ animationDelay: "90ms" }}
            >
              <button
                type="submit"
                disabled={isSubmitting || isPopupExiting}
                className={cn(
                  "w-full h-12 sm:h-[52px] rounded-2xl text-white text-sm sm:text-[15px] font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 touch-manipulation",
                  isObsidianTheme ? "btn-gradient-obsidian shadow-amber-700/25" : isMaroonTheme ? "btn-gradient-maroon shadow-[#881337]/25" : isAmberTheme ? "btn-gradient-amber shadow-orange-600/20" : isVioletTheme ? "btn-gradient-violet shadow-violet-600/20" : "btn-gradient-glow shadow-emerald-600/20"
                )}
              >
                {isEditMode ? (
                  <>
                    <span>
                      {isSubmitting ? "Saving Changes..." : "Save Changes"}
                    </span>
                    <Check className="w-4.5 h-4.5 stroke-[2.6]" />
                  </>
                ) : (
                  <>
                    <span>
                      {isSubmitting ? "Creating Group..." : "Create Group"}
                    </span>
                    <Plus className="w-4.5 h-4.5 stroke-[2.6]" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateNewGroupPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup={true}>
          <NewGroupSkeleton />
        </DashboardLayout>
      }
    >
      <CreateNewGroupContent />
    </Suspense>
  );
}
