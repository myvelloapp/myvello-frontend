"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Car,
  Check,
  ChevronLeft,
  Copy,
  CreditCard,
  FileText,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { GroupDetailSkeleton } from "@/components/groups/GroupDetailSkeleton";
import { FeatureScopeSelector } from "@/components/groups/GroupFormFields";
import {
  buildWhatsAppInviteMessage,
  InviteMemberModal,
} from "@/components/groups/CreateJoinGroupModals";
import { familyService, FamilyDetail } from "@/services/familyService";
import {
  dedupeRequest,
  getQuickCache,
  listenQuickSync,
  setQuickCache,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import {
  GROUP_FEATURE_CONFIG,
  GROUP_FEATURE_ORDER,
  GroupFeatureType,
  normalizeGroupFeatures,
} from "@/lib/groupFeatures";
import { formatCurrency } from "@/lib/formatters";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { BankLogo } from "@/components/ui/BankLogo";
import { cn } from "@/lib/utils";

function resolveReturnPath(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/family";
}

function GroupDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { switchWorkspace, refreshWorkspaces, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();

  const familyId = Number(params.id);
  const returnPath = resolveReturnPath(searchParams.get("returnTo"));
  const focusedParam = searchParams.get("feature");
  const focusedFeature: GroupFeatureType | null =
    focusedParam === "emi" ||
    focusedParam === "subscription" ||
    focusedParam === "document" ||
    focusedParam === "vehicle"
      ? focusedParam
      : null;
  const isMaroonTheme =
    focusedFeature === "vehicle" ||
    (focusedFeature === null && isVehicleTheme);
  const isVioletTheme =
    !isMaroonTheme &&
    (focusedFeature === "subscription" ||
      (focusedFeature === null && isSubscriptionTheme));
  const isAmberTheme =
    !isMaroonTheme &&
    (focusedFeature === "document" ||
      (focusedFeature === null && isDocumentTheme));

  const [detail, setDetail] = useState<FamilyDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  // Header controls
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // Module toggles & invite state
  const [togglingFeature, setTogglingFeature] =
    useState<GroupFeatureType | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Member management & destructive actions
  const [updatingRoleMemberId, setUpdatingRoleMemberId] = useState<number | null>(
    null
  );
  const [memberToRemove, setMemberToRemove] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);
  const [confirmMode, setConfirmMode] = useState<"delete" | "leave" | null>(
    null
  );
  const [isProcessingConfirm, setIsProcessingConfirm] = useState(false);

  const dangerSectionRef = useRef<HTMLDivElement>(null);
  const lastFetchAtRef = useRef<number>(0);
  const defaultCurrency = user?.preferred_currency || "INR";

  const fetchDetail = useCallback(
    async (silent = false) => {
      if (!familyId || Number.isNaN(familyId) || familyId <= 0) {
        setLoadError("Invalid group ID.");
        setIsLoading(false);
        return;
      }

      const cacheKey = `family_detail:${familyId}`;
      const cached = getQuickCache<FamilyDetail>(cacheKey);
      if (cached && !silent) {
        setDetail(cached);
        setIsLoading(false);
      } else if (!silent) {
        setIsLoading(true);
      }
      try {
        const data = await dedupeRequest(cacheKey, () => familyService.getFamily(familyId));
        lastFetchAtRef.current = Date.now();
        setQuickCache(cacheKey, data);
        setDetail(data);
        setLoadError(null);
      } catch (err: unknown) {
        if (!silent && !cached) {
          const errorObj = err as { response?: { data?: { message?: string } } };
          setLoadError(
            errorObj.response?.data?.message ||
              "Group not found or you no longer have access to view it."
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [familyId]
  );

  useEffect(() => {
    if (!isAuthLoading && user) {
      fetchDetail();
    }
  }, [isAuthLoading, user, fetchDetail]);

  useEffect(() => {
    const unsub = listenQuickSync(["family"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void fetchDetail(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void fetchDetail(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchDetail]);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    const rawReturnTo = searchParams.get("returnTo");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: returnPath, returnTo: rawReturnTo });
      return;
    }
    setIsPopupExiting(true);
    setTimeout(() => {
      goBack({ fallback: returnPath, returnTo: rawReturnTo });
    }, 200);
  }, [isPopupExiting, goBack, returnPath, searchParams]);

  // Escape closes open popups/dialogs first or exits back to /family
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isMoreOpen) {
        setIsMoreOpen(false);
        return;
      }
      if (isInviteModalOpen) {
        setIsInviteModalOpen(false);
        return;
      }
      if (confirmMode && !isProcessingConfirm) {
        setConfirmMode(null);
        return;
      }
      handleClosePopup();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isMoreOpen,
    isInviteModalOpen,
    confirmMode,
    isProcessingConfirm,
    handleClosePopup,
  ]);

  const enabledFeatures = useMemo(
    () => normalizeGroupFeatures(detail?.features),
    [detail?.features]
  );

  const orderedVisibleFeatures = useMemo(() => {
    if (!focusedFeature) return enabledFeatures;
    return [
      focusedFeature,
      ...enabledFeatures.filter((f) => f !== focusedFeature),
    ].filter((f) => enabledFeatures.includes(f));
  }, [focusedFeature, enabledFeatures]);

  const canManageInvites = Boolean(detail?.is_owner || detail?.is_admin);

  const handleCopyCode = () => {
    if (!detail?.invite_code) return;
    navigator.clipboard.writeText(detail.invite_code);
    setCopiedCode(true);
    showToast(`Copied code ${detail.invite_code}`);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleOpenEdit = () => {
    if (!detail) return;
    const selfReturn = focusedFeature
      ? `/family/${detail.id}?feature=${focusedFeature}`
      : `/family/${detail.id}`;
    router.push(
      `/family/new?edit=${detail.id}&returnTo=${encodeURIComponent(selfReturn)}`
    );
  };

  const handleToggleFeature = async (feature: GroupFeatureType) => {
    if (!detail || !detail.is_owner || togglingFeature) return;

    const currentlyEnabled = enabledFeatures.includes(feature);
    if (currentlyEnabled && enabledFeatures.length === 1) {
      setActionError("A group must keep at least one module enabled.");
      return;
    }

    const nextFeatures = currentlyEnabled
      ? enabledFeatures.filter((f) => f !== feature)
      : GROUP_FEATURE_ORDER.filter(
          (f) => enabledFeatures.includes(f) || f === feature
        );

    setTogglingFeature(feature);
    setActionError(null);
    try {
      await familyService.updateFamily(detail.id, { features: nextFeatures });
      await Promise.all([fetchDetail(true), refreshWorkspaces(true)]);
      showToast(
        currentlyEnabled
          ? `Disabled ${GROUP_FEATURE_CONFIG[feature].rowBadgeLabel}.`
          : `Enabled ${GROUP_FEATURE_CONFIG[feature].rowBadgeLabel} for ${detail.name}.`
      );
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errorObj.response?.data?.message || "Could not update enabled modules."
      );
    } finally {
      setTogglingFeature(null);
    }
  };

  const handleToggleMemberRole = async (
    memberId: number,
    currentRole: string
  ) => {
    if (!detail || !detail.is_owner) return;
    const nextRole = currentRole === "admin" ? "member" : "admin";
    setUpdatingRoleMemberId(memberId);
    setActionError(null);
    try {
      await familyService.updateMemberRole(detail.id, memberId, nextRole);
      await Promise.all([fetchDetail(true), refreshWorkspaces(true)]);
      showToast(`Updated member role to ${nextRole}.`);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errorObj.response?.data?.message || "Failed to update role."
      );
    } finally {
      setUpdatingRoleMemberId(null);
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!detail || !memberToRemove) return;
    setIsRemovingMember(true);
    setActionError(null);
    try {
      await familyService.removeMember(detail.id, memberToRemove.id);
      const removedName = memberToRemove.name;
      setMemberToRemove(null);
      await Promise.all([fetchDetail(true), refreshWorkspaces(true)]);
      showToast(`${removedName} removed from group.`);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errorObj.response?.data?.message || "Failed to remove member."
      );
    } finally {
      setIsRemovingMember(false);
    }
  };

  const handleCancelInvite = async (invitationId: number) => {
    if (!detail) return;
    setActionError(null);
    try {
      await familyService.cancelInvitation(detail.id, invitationId);
      await fetchDetail(true);
      showToast("Invitation cancelled.");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setActionError(
        errorObj.response?.data?.message || "Failed to cancel invitation."
      );
    }
  };

  const handleConfirmGroupAction = async () => {
    if (!detail || !confirmMode) return;
    setIsProcessingConfirm(true);
    setActionError(null);
    try {
      const groupName = detail.name;
      if (confirmMode === "delete") {
        await familyService.deleteFamily(detail.id);
        await refreshWorkspaces(true);
        showToast(`Group '${groupName}' deleted.`);
        router.replace(returnPath);
      } else {
        await familyService.leaveFamily(detail.id);
        await refreshWorkspaces(true);
        showToast(`You left '${groupName}'.`);
        router.replace(returnPath);
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setActionError(errorObj.response?.data?.message || "Action failed.");
      setIsProcessingConfirm(false);
    }
  };

  const openDangerConfirm = (mode: "delete" | "leave") => {
    setConfirmMode(mode);
    setTimeout(() => {
      dangerSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 60);
  };

  if (isLoading && !detail) {
    return <GroupDetailSkeleton />;
  }

  if (loadError || !detail) {
    return (
      <div className="relative w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1
          className={cn(
            "text-xl sm:text-2xl font-black tracking-tight",
            isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
          )}
        >
          Group Not Found
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
          {loadError ||
            "The requested group does not exist or you no longer have permission to view it."}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/family" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Groups</span>
            </button>
          </Link>
          <Link href="/family/new" className="w-full sm:w-auto">
            <button
              type="button"
              className={cn(
                "w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 touch-manipulation transition-all",
                isAmberTheme ? "btn-gradient-amber shadow-orange-500/25" : isVioletTheme ? "btn-gradient-violet shadow-violet-500/25" : "btn-gradient-glow shadow-emerald-500/25"
              )}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Create Group</span>
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Window-Level Top-Right Close Button (matches /emis/[id] & /family/new) */}
      <header
        className={cn(
          "hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none",
          isPopupExiting ? "animate-popup-exit" : "animate-popup-enter"
        )}
      >
        <button
          type="button"
          onClick={handleClosePopup}
          disabled={isPopupExiting}
          aria-label="Close popup and return to My Groups"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-slate-300"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        className={cn(
          "relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-10 space-y-4 sm:space-y-5 overflow-x-clip select-none",
          isPopupExiting
            ? "animate-popup-exit pointer-events-none"
            : "animate-popup-enter"
        )}
      >
        {/* Top Bar (Matches Loan Details EmiDetailTopBar exact sizing & button styling) */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Mobile Back + Group Title + Role Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleClosePopup}
              disabled={isPopupExiting}
              aria-label="Back to My Groups"
              title="Back (Esc)"
              className={cn(
                "lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                isAmberTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)]" : isVioletTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
              )}
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <h1
                className={cn(
                  "text-[15px] sm:text-lg lg:text-[26px] font-black tracking-tight truncate",
                  isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                {detail.name}
              </h1>
              <span
                className={cn(
                  "hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold capitalize border shrink-0",
                  isAmberTheme ? "bg-amber-50 text-[#9A3412] border-amber-200/80" : isVioletTheme ? "bg-violet-50 text-[#5B21B6] border-violet-200/80" : "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                )}
              >
                <Users
                  className={cn(
                    "w-3 h-3",
                    isAmberTheme ? "text-[#EA580C]" : isVioletTheme ? "text-[#6D28D9]" : "text-emerald-700"
                  )}
                />
                <span>{detail.my_role}</span>
              </span>
            </div>
          </div>

          {/* Right: Edit (Owner) + More Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            {detail.is_owner && (
              <button
                type="button"
                onClick={handleOpenEdit}
                aria-label="Edit group"
                title="Edit Group"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                  isAmberTheme ? "text-[#451A03] hover:text-[#EA580C] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)]" : isVioletTheme ? "text-[#1E1042] hover:text-[#6D28D9] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)]" : "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
                )}
              >
                <Pencil className="w-4 h-4 stroke-[2.1]" />
              </button>
            )}

            <div className="relative inline-block text-left">
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                aria-label="More group actions"
                aria-expanded={isMoreOpen}
                title="More Actions"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                  isAmberTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)]" : isVioletTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
                  isMoreOpen &&
                    (isAmberTheme ? "ring-2 ring-orange-500/20 border-orange-300 text-[#EA580C]" : isVioletTheme ? "ring-2 ring-violet-500/20 border-violet-300 text-[#6D28D9]" : "ring-2 ring-emerald-500/20 border-emerald-300 text-emerald-700")
                )}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {isMoreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsMoreOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 z-50 w-56 bg-white rounded-[18px] shadow-[0_16px_40px_-8px_rgba(15,23,42,0.18)] border border-slate-200/80 p-1.5 text-left space-y-0.5 animate-fade-in">
                    {canManageInvites && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreOpen(false);
                          setIsInviteModalOpen(true);
                        }}
                        className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                      >
                        <UserPlus
                          className={cn(
                            "w-4 h-4 shrink-0",
                            isAmberTheme ? "text-[#EA580C]" : isVioletTheme ? "text-[#6D28D9]" : "text-emerald-700"
                          )}
                        />
                        <span>Invite by Email</span>
                      </button>
                    )}

                    {detail.invite_code && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreOpen(false);
                          handleCopyCode();
                        }}
                        className="w-full min-h-[42px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                      >
                        <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Copy Code ({detail.invite_code})</span>
                      </button>
                    )}

                    {(canManageInvites || detail.invite_code) && (
                      <div className="my-1 border-t border-slate-100" />
                    )}

                    {detail.is_owner ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreOpen(false);
                          openDangerConfirm("delete");
                        }}
                        className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>Delete Group</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreOpen(false);
                          openDangerConfirm("leave");
                        }}
                        className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Leave Group</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {actionError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Main Two-Column Page Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* LEFT COLUMN: Enabled Modules, Group Invite Code & Scoped Commitments */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            {/* 1. Enabled Modules (Matches My Groups & Add New Group Cards) */}
            <div className="space-y-2.5 animate-emi-loan-in">
              <div className="flex items-center justify-between gap-2">
                <h2
                  className={cn(
                    "text-[15px] sm:text-base font-black",
                    isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  Enabled Modules
                </h2>
                <span className="text-[11px] sm:text-xs font-medium text-slate-500">
                  {detail.is_owner
                    ? "Tap to enable or disable"
                    : "Active pages for this group"}
                </span>
              </div>

              <FeatureScopeSelector
                selectedFeatures={enabledFeatures}
                onToggleFeature={handleToggleFeature}
                disabled={!detail.is_owner}
                busyFeature={togglingFeature}
                showStatusText
              />
            </div>

            {/* 2. Invite Code & Quick Share Card (Prominent above Shared Commitments) */}
            <div
              style={{ animationDelay: "60ms" }}
              className={cn(
                "bg-white rounded-[20px] border p-4 sm:p-5 space-y-3 animate-emi-stat-in",
                isAmberTheme ? "border-amber-100/85 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isVioletTheme ? "border-violet-100/85 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Group Invite Code
                </span>
                {canManageInvites && (
                  <button
                    type="button"
                    onClick={() => setIsInviteModalOpen(true)}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors",
                      isAmberTheme ? "bg-amber-50 hover:bg-amber-100 text-[#9A3412] border-amber-200/70" : isVioletTheme ? "bg-violet-50 hover:bg-violet-100 text-[#5B21B6] border-violet-200/70" : "bg-emerald-50 hover:bg-emerald-100 text-[#0E6A39] border-emerald-200/70"
                    )}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Invite by Email</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    "flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 font-mono text-sm font-black tracking-wider flex items-center justify-between",
                    isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  <span>{detail.invite_code || "—"}</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-sans font-bold cursor-pointer",
                      isAmberTheme ? "text-[#EA580C] hover:text-[#451A03]" : isVioletTheme ? "text-[#6D28D9] hover:text-[#1E1042]" : "text-emerald-700 hover:text-emerald-900"
                    )}
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    buildWhatsAppInviteMessage({
                      familyName: detail.name,
                      inviteCode: detail.invite_code,
                    })
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[42px] px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Share</span>
                </a>
              </div>
            </div>

            {/* 3. Scoped Shared Commitments Sections */}
            {orderedVisibleFeatures.map((feat) => {
              if (feat === "emi") {
                const emis = detail.shared_emis || [];
                return (
                  <div
                    key="emi"
                    style={{ animationDelay: "95ms" }}
                    className="bg-white rounded-[20px] border border-emerald-100/80 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-3 animate-emi-loan-in"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Shared Loans ({emis.length})</span>
                      </span>
                      <Link
                        href="/emis/new"
                        onClick={() => switchWorkspace(detail.id, "emi")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100/80 text-[11px] font-bold text-[#0E6A39] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Share a Loan</span>
                      </Link>
                    </div>

                    {emis.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2 leading-relaxed">
                        No shared loans in this group yet. Tap{" "}
                        <span className="font-semibold text-emerald-700">
                          Share a Loan
                        </span>{" "}
                        to track one together.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {emis.map((emi, idx) => {
                          const visualTheme = getCategoryVisualTheme(
                            emi.loan_category,
                            emi.loan_name
                          );
                          const isClosed = emi.status === "closed";
                          const isCompleted = emi.status === "completed";
                          const loanCurrency = emi.currency || defaultCurrency;

                          return (
                            <Link
                              key={emi.id}
                              href={`/emis/${emi.id}`}
                              style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }}
                              className="group p-2.5 sm:p-3 rounded-2xl border border-slate-100 hover:border-emerald-200 bg-slate-50/55 hover:bg-emerald-50/35 flex items-center justify-between gap-3 transition-all animate-emi-loan-in"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {/* 3D Category Artwork Thumbnail Tile (Matches EMIs page) */}
                                <div
                                  style={{
                                    background: visualTheme.heroGradient,
                                    animationDelay: `${Math.min(idx, 6) * 45 + 75}ms`,
                                  }}
                                  className="w-[68px] h-[54px] sm:w-[76px] sm:h-[60px] rounded-[14px] p-1.5 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-[1.03] transition-transform duration-200 select-none animate-emi-thumb-pop"
                                >
                                  <Image
                                    src={visualTheme.imageUrl}
                                    alt={emi.loan_category}
                                    width={76}
                                    height={60}
                                    unoptimized
                                    className={cn(
                                      "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
                                      visualTheme.isPhoto &&
                                        "mix-blend-multiply scale-105"
                                    )}
                                  />
                                </div>

                                {/* Loan Details (Title, Lender Bank + Category, Creator) */}
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <p className="text-[13px] sm:text-sm font-bold text-[#02361B] group-hover:text-emerald-800 truncate transition-colors">
                                      {emi.loan_name}
                                    </p>
                                    {(isCompleted || isClosed) && (
                                      <span
                                        className={cn(
                                          "text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 leading-none",
                                          isCompleted
                                            ? "bg-sky-50 text-sky-700 border-sky-200"
                                            : "bg-slate-100 text-slate-600 border-slate-200"
                                        )}
                                      >
                                        {isCompleted ? "Completed" : "Archived"}
                                      </span>
                                    )}
                                  </div>

                                  <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 min-w-0">
                                    <BankLogo
                                      bankName={emi.lender_name}
                                      size="xs"
                                    />
                                    <span className="font-semibold text-slate-600 truncate">
                                      {emi.lender_name}
                                    </span>
                                    <span className="text-slate-300 shrink-0">
                                      &bull;
                                    </span>
                                    <span className="truncate text-slate-400">
                                      {emi.loan_category}
                                    </span>
                                  </div>

                                  <p className="text-[10px] font-medium text-slate-400 truncate">
                                    Added by {emi.created_by}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-[13px] sm:text-sm font-black text-[#02361B]">
                                  {formatCurrency(
                                    emi.outstanding_principal,
                                    loanCurrency
                                  )}
                                </p>
                                <p className="text-[10.5px] font-medium text-slate-400 mt-0.5">
                                  {formatCurrency(
                                    emi.emi_amount,
                                    loanCurrency
                                  )}
                                  /mo
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              if (feat === "subscription") {
                const subs = detail.shared_subscriptions || [];
                return (
                  <div
                    key="subscription"
                    style={{ animationDelay: "120ms" }}
                    className="bg-white rounded-[20px] border border-violet-100/90 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-3 animate-emi-loan-in"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Repeat className="w-3.5 h-3.5 text-violet-600" />
                        <span>Shared Subscriptions ({subs.length})</span>
                      </span>
                      <Link
                        href={`/subscriptions?action=create&familyId=${detail.id}`}
                        onClick={() => switchWorkspace(detail.id, "subscription")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100/80 text-[11px] font-bold text-violet-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Share a Subscription</span>
                      </Link>
                    </div>

                    {subs.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2 leading-relaxed">
                        No shared subscriptions yet. Tap{" "}
                        <span className="font-semibold text-violet-700">
                          Share a Subscription
                        </span>{" "}
                        to track one together.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {subs.map((sub, idx) => (
                          <div
                            key={sub.id}
                            style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }}
                            className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 animate-emi-loan-in"
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-[13px] font-bold text-[#02361B] truncate">
                                {sub.name}
                              </p>
                              <p className="text-[10.5px] text-slate-400 truncate capitalize">
                                {sub.merchant} &bull; {sub.billing_cycle} &bull;{" "}
                                {sub.created_by}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs sm:text-[13px] font-black text-[#02361B]">
                                {formatCurrency(
                                  sub.amount,
                                  sub.currency || defaultCurrency
                                )}
                              </p>
                              <p className="text-[10px] text-violet-700 font-semibold">
                                ~
                                {formatCurrency(
                                  sub.monthly_equivalent,
                                  sub.currency || defaultCurrency
                                )}
                                /mo
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              if (feat === "vehicle") {
                const vehicles = detail.shared_vehicles || [];
                return (
                  <div
                    key="vehicle"
                    style={{ animationDelay: "145ms" }}
                    className="bg-white rounded-[20px] border border-[#F5D5DC] p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(74,13,29,0.08)] space-y-3 animate-emi-loan-in"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-[#6B0F2B] flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5 text-[#881337]" />
                        <span>Shared Vehicles ({vehicles.length})</span>
                      </span>
                      <Link
                        href="/vehicles/new"
                        onClick={() => switchWorkspace(detail.id, "vehicle")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCEEF1] hover:bg-[#F7DCE2] text-[11px] font-bold text-[#881337] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Add Vehicle</span>
                      </Link>
                    </div>

                    {vehicles.length === 0 ? (
                      <p className="text-xs text-[#8F5A66] py-2 leading-relaxed">
                        No shared vehicles yet. Tap{" "}
                        <span className="font-semibold text-[#881337]">Add Vehicle</span> to
                        share RC, Insurance, PUC &amp; reminders with this Garage Group.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {vehicles.map((veh, idx) => (
                          <Link
                            key={veh.id}
                            href={`/vehicles/${veh.id}`}
                            style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }}
                            className="p-3 rounded-xl border border-[#F5D5DC] bg-[#FDF6F7]/70 hover:bg-[#FCEEF1]/60 transition-colors flex items-center justify-between gap-3 animate-emi-loan-in"
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-[13px] font-bold text-[#4A0D1D] truncate">
                                {veh.nickname ||
                                  [veh.maker, veh.model, veh.variant]
                                    .filter(Boolean)
                                    .join(" ") ||
                                  veh.formatted_plate}
                              </p>
                              <p className="text-[10.5px] text-[#8F5A66] truncate">
                                <span className="font-mono font-bold text-[#6B0F2B]">
                                  {veh.formatted_plate}
                                </span>{" "}
                                &bull; {veh.is_commercial ? "Commercial" : "Private"} &bull;{" "}
                                {veh.created_by}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-black border tabular-nums",
                                  veh.is_compliance_complete
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                )}
                              >
                                {veh.uploaded_docs_count}/{veh.total_required_docs} Docs
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key="document"
                  style={{ animationDelay: "145ms" }}
                  className="bg-white rounded-[20px] border border-amber-200/70 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-2 animate-emi-loan-in"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-amber-600" />
                      <span>Document Vault</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    This Doc Group is ready with {detail.members.length} member
                    {detail.members.length === 1 ? "" : "s"} for upcoming shared
                    document folders.
                  </p>
                </div>
              );
            })}
          </div>

          {/* RIGHT COLUMN: Members & Group Controls */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {/* 4. Active Members & Pending Invitations */}
            <div
              style={{ animationDelay: "80ms" }}
              className={cn(
                "bg-white rounded-[20px] border p-4 sm:p-5 space-y-3 animate-emi-stat-in",
                isAmberTheme ? "border-amber-100/85 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isVioletTheme ? "border-violet-100/85 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Users
                    className={cn(
                      "w-3.5 h-3.5",
                      isAmberTheme ? "text-[#EA580C]" : isVioletTheme ? "text-[#6D28D9]" : "text-emerald-700"
                    )}
                  />
                  <span>Members ({detail.members.length})</span>
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {detail.members.map((member) => {
                  const isSelf = member.user_id === user?.id;
                  const canToggleRole =
                    detail.is_owner && !isSelf && member.role !== "owner";
                  const canRemove =
                    !isSelf &&
                    member.role !== "owner" &&
                    (detail.is_owner ||
                      (detail.is_admin && member.role === "member"));

                  return (
                    <div
                      key={member.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "w-9 h-9 rounded-full overflow-hidden text-white text-xs font-black flex items-center justify-center shrink-0",
                            isAmberTheme ? "bg-gradient-to-tr from-[#FB923C] to-[#C2410C]" : isVioletTheme ? "bg-gradient-to-tr from-[#8B5CF6] to-[#4C1D95]" : isMaroonTheme ? "bg-gradient-to-tr from-[#9F1239] to-[#4A0D1D]" : "bg-gradient-to-tr from-[#1C9E30] to-[#005E35]"
                          )}
                        >
                          {member.profile_photo ? (
                            <Image
                              src={member.profile_photo}
                              alt={member.name}
                              width={36}
                              height={36}
                              unoptimized
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{member.name.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "text-xs sm:text-[13px] font-bold truncate",
                              isAmberTheme ? "text-[#451A03]" : isVioletTheme ? "text-[#1E1042]" : "text-[#02361B]"
                            )}
                          >
                            {member.name} {isSelf ? "(You)" : ""}
                          </p>
                          <p className="text-[10.5px] text-slate-400 truncate">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canToggleRole ? (
                          <button
                            type="button"
                            disabled={updatingRoleMemberId === member.id}
                            onClick={() =>
                              handleToggleMemberRole(member.id, member.role)
                            }
                            title="Tap to toggle Admin / Member role"
                            className={cn(
                              "text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize border cursor-pointer transition-colors",
                              member.role === "admin"
                                ? "bg-teal-50 text-teal-800 border-teal-200/80 hover:bg-teal-100"
                                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                            )}
                          >
                            {updatingRoleMemberId === member.id
                              ? "..."
                              : member.role}
                          </button>
                        ) : (
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize border",
                              member.role === "owner"
                                ? isAmberTheme ? "bg-amber-50 text-[#9A3412] border-amber-200/80" : isVioletTheme ? "bg-violet-50 text-[#5B21B6] border-violet-200/80" : "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                                : member.role === "admin"
                                ? "bg-teal-50 text-teal-800 border-teal-200/80"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            )}
                          >
                            {member.role}
                          </span>
                        )}

                        {canRemove && (
                          <button
                            type="button"
                            onClick={() =>
                              setMemberToRemove({
                                id: member.id,
                                name: member.name,
                              })
                            }
                            title="Remove member"
                            className="w-7 h-7 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {memberToRemove && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                  <p className="text-xs font-bold text-rose-800">
                    Remove {memberToRemove.name} from {detail.name}?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isRemovingMember}
                      onClick={handleConfirmRemoveMember}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isRemovingMember ? "Removing..." : "Confirm Remove"}
                    </button>
                    <button
                      type="button"
                      disabled={isRemovingMember}
                      onClick={() => setMemberToRemove(null)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {detail.pending_invitations &&
                detail.pending_invitations.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Pending Invitations ({detail.pending_invitations.length})
                    </span>
                    <div className="space-y-1.5">
                      {detail.pending_invitations.map((inv) => (
                        <div
                          key={inv.id}
                          className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800 truncate block">
                              {inv.email}
                            </span>
                            <span className="text-[10px] text-amber-700 font-medium">
                              Invited as {inv.role}
                            </span>
                          </div>
                          {canManageInvites && (
                            <button
                              type="button"
                              onClick={() => handleCancelInvite(inv.id)}
                              className="text-xs text-rose-600 hover:underline font-bold cursor-pointer shrink-0"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {/* 5. Privacy Status & Delete / Leave Group Control Card */}
            <div ref={dangerSectionRef}>
              {confirmMode ? (
                <div className="p-4 sm:p-5 rounded-[20px] bg-rose-50 border border-rose-200 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-black text-rose-900">
                        {confirmMode === "delete"
                          ? `Delete '${detail.name}' permanently?`
                          : `Leave '${detail.name}'?`}
                      </p>
                      <p className="text-rose-700 mt-0.5 leading-relaxed">
                        {confirmMode === "delete"
                          ? "Shared EMIs and subscriptions will safely revert back to each creator's personal vault."
                          : "You will lose access to shared commitments inside this group."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessingConfirm}
                      onClick={handleConfirmGroupAction}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isProcessingConfirm
                        ? "Processing..."
                        : confirmMode === "delete"
                        ? "Delete Group"
                        : "Leave Group"}
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingConfirm}
                      onClick={() => setConfirmMode(null)}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    "bg-white rounded-[20px] border px-4 py-3.5 flex items-center justify-between gap-2",
                    isAmberTheme ? "border-amber-100/85 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.05)]" : isVioletTheme ? "border-violet-100/85 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.05)]" : "border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.05)]"
                  )}
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <ShieldCheck
                      className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        isAmberTheme ? "text-[#EA580C]" : isVioletTheme ? "text-[#6D28D9]" : "text-emerald-600"
                      )}
                    />
                    <span>Private to group members</span>
                  </span>

                  {detail.is_owner ? (
                    <button
                      type="button"
                      onClick={() => setConfirmMode("delete")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Group</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmMode("leave")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Leave Group</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Email Invite Modal (Rendered cleanly above page) */}
      <InviteMemberModal
        group={
          isInviteModalOpen
            ? {
                id: detail.id,
                name: detail.name,
                invite_code: detail.invite_code,
              }
            : null
        }
        onClose={() => setIsInviteModalOpen(false)}
        onInvited={async () => {
          await fetchDetail(true);
        }}
        onCopyToast={showToast}
      />
    </>
  );
}

export default function GroupDetailPage() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <Suspense fallback={<GroupDetailSkeleton />}>
        <GroupDetailContent />
      </Suspense>
    </DashboardLayout>
  );
}
