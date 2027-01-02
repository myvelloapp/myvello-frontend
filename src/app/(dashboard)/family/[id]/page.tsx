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
  Copy as CopyOutline,
  LogOut as LogOutOutline,
  ShieldCheck as ShieldCheckOutline,
  Trash2 as Trash2Outline,
  UserMinus as UserMinusOutline,
  UserPlus as UserPlusOutline,
} from "lucide-react";
import {
  NavDocumentsIcon,
  NavEmiIcon,
  NavGarageIcon,
  NavGroupsIcon,
  NavSubscriptionsIcon,
} from "@/components/icons/NavIcons";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { StatusMenuPortal } from "@/components/common/StatusMenuPortal";
import { GroupDetailSkeleton } from "@/components/groups/GroupDetailSkeleton";
import {
  buildWhatsAppInviteMessage,
  InviteMemberModal,
} from "@/components/groups/CreateJoinGroupModals";
import { ResponsiveMemberFacepile } from "@/components/groups/ResponsiveMemberFacepile";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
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
  GroupFeatureType,
  normalizeGroupFeatures,
} from "@/lib/groupFeatures";
import { formatCurrency } from "@/lib/formatters";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { BankLogo } from "@/components/ui/BankLogo";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { cn } from "@/lib/utils";

type DetailContentTab = "all" | GroupFeatureType;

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
  const { switchWorkspace, refreshWorkspaces } = useWorkspace();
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

  const [detail, setDetail] = useState<FamilyDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  // Header & interactive UI state
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailContentTab>("all");

  // Invite state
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
  const moreMenuRef = useRef<HTMLDivElement>(null);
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
        const data = await dedupeRequest(cacheKey, () =>
          familyService.getFamily(familyId)
        );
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

  // Keep activeTab valid if owner disables a module
  useEffect(() => {
    if (activeTab !== "all" && !enabledFeatures.includes(activeTab)) {
      setActiveTab("all");
    }
  }, [activeTab, enabledFeatures]);

  const orderedVisibleFeatures = useMemo(() => {
    const ordered = focusedFeature
      ? [
          focusedFeature,
          ...enabledFeatures.filter((f) => f !== focusedFeature),
        ].filter((f) => enabledFeatures.includes(f))
      : enabledFeatures;
    return activeTab === "all"
      ? ordered
      : ordered.filter((f) => f === activeTab);
  }, [focusedFeature, enabledFeatures, activeTab]);

  const canManageInvites = Boolean(detail?.is_owner || detail?.is_admin);

  const stats = useMemo(() => {
    const emis = detail?.shared_emis || [];
    const subs = detail?.shared_subscriptions || [];
    const vehicles = detail?.shared_vehicles || [];
    const totalItems = emis.length + subs.length + vehicles.length;
    const totalDebt = emis.reduce(
      (sum, e) => sum + (Number(e.outstanding_principal) || 0),
      0
    );
    const totalMonthlySub = subs.reduce(
      (sum, s) => sum + (Number(s.monthly_equivalent) || 0),
      0
    );
    return {
      emiCount: emis.length,
      subCount: subs.length,
      vehicleCount: vehicles.length,
      totalItems,
      totalDebt,
      totalMonthlySub,
    };
  }, [detail]);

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

  const featureCount = (feat: GroupFeatureType) =>
    feat === "emi"
      ? stats.emiCount
      : feat === "subscription"
      ? stats.subCount
      : feat === "vehicle"
      ? stats.vehicleCount
      : 0;

  if (isLoading && !detail) {
    return <GroupDetailSkeleton />;
  }

  if (loadError || !detail) {
    return (
      <div className="relative w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#141210]">
          Group Not Found
        </h1>
        <p className="text-xs sm:text-sm text-[#786852] max-w-md mx-auto mt-2 mb-6 leading-relaxed">
          {loadError ||
            "The requested group does not exist or you no longer have permission to view it."}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/family" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-[#EAE3D7] bg-white hover:bg-[#FAF8F4] text-[#141210] text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Groups</span>
            </button>
          </Link>
          <Link href="/family/new" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl btn-gradient-obsidian text-white text-xs font-bold shadow-md shadow-[#141210]/20 cursor-pointer active:scale-95 touch-manipulation transition-all"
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
      {/* Desktop Window-Level Top-Right Close Button */}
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
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/95 hover:bg-white text-[#786852] hover:text-[#141210] shadow-[0_4px_16px_-4px_rgba(20,18,16,0.10)] border border-[#EAE3D7]/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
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
        {/* Top Navigation Bar (Dashboard Obsidian & Gold Base Theme) */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleClosePopup}
              disabled={isPopupExiting}
              aria-label="Back to My Groups"
              title="Back (Esc)"
              className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-[16px] sm:text-xl lg:text-[26px] font-black tracking-tight text-[#141210] truncate">
                {detail.name}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold capitalize border bg-[#F4F1EB] text-[#5C4E3C] border-[#D8D1C4]/60 shrink-0">
                <Users className="w-3 h-3 text-[#92400E]" />
                <span>{detail.my_role}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {detail.is_owner && (
              <button
                type="button"
                onClick={handleOpenEdit}
                aria-label="Edit group"
                title="Edit Group"
                className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 text-[#141210] hover:text-[#92400E] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                <Pencil className="w-4 h-4 stroke-[2.1]" />
              </button>
            )}

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMoreOpen((prev) => !prev);
                }}
                aria-label="More group actions"
                aria-expanded={isMoreOpen}
                title="More Actions"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 text-[#141210] hover:text-[#92400E] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)] flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                  isMoreOpen && "bg-[#F4F1EB] border-[#D8D1C4] text-[#141210]"
                )}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              <StatusMenuPortal
                isOpen={isMoreOpen}
                onClose={() => setIsMoreOpen(false)}
                anchorRef={moreMenuRef}
                theme="obsidian"
                widthClass="w-56"
                triggerRoundedClass="rounded-[14px]"
              >
                <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#8C7A63]">
                  Group Actions
                </div>
                {canManageInvites && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      setIsInviteModalOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#141210] hover:bg-[#F4F1EB]/85 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                  >
                    <span className="w-6.5 h-6.5 rounded-[8px] bg-[#F4F1EB] border border-[#EAE3D7]/80 text-[#92400E] flex items-center justify-center shrink-0">
                      <UserPlusOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                    </span>
                    <span>Invite Member</span>
                  </button>
                )}

                {detail.invite_code && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      handleCopyCode();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#141210] hover:bg-[#F4F1EB]/85 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                  >
                    <span className="w-6.5 h-6.5 rounded-[8px] bg-[#F4F1EB] border border-[#EAE3D7]/80 text-[#786852] flex items-center justify-center shrink-0">
                      <CopyOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                    </span>
                    <span>Copy Code ({detail.invite_code})</span>
                  </button>
                )}

                {(canManageInvites || detail.invite_code) && (
                  <div className="my-1 border-t border-[#EAE3D7]/80" />
                )}

                {detail.is_owner ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      openDangerConfirm("delete");
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/70 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                  >
                    <span className="w-6.5 h-6.5 rounded-[8px] bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                      <Trash2Outline className="w-3.5 h-3.5" strokeWidth={1.9} />
                    </span>
                    <span>Delete Group</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      openDangerConfirm("leave");
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/70 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                  >
                    <span className="w-6.5 h-6.5 rounded-[8px] bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                      <LogOutOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                    </span>
                    <span>Leave Group</span>
                  </button>
                )}
              </StatusMenuPortal>
            </div>
          </div>
        </div>

        {actionError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* 1. Executive Group Hero Card + Compact Invite Strip */}
        <div className="bg-white rounded-[22px] border border-[#EAE3D7]/65 shadow-[0_6px_24px_-10px_rgba(20,18,16,0.07)] overflow-hidden animate-emi-stat-in">
          <div className="p-3.5 sm:p-4 space-y-3">
            {/* Top Row: Mosaic Tile | Avatars + Role underneath | Invite Button */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 flex items-center gap-3 min-w-0">
                {(() => {
                  const tileColors: Record<GroupFeatureType, string> = {
                    emi: "bg-[#E9F9EF] text-[#0B8F3B]",
                    subscription: "bg-[#F3EEFE] text-[#6D28D9]",
                    vehicle: "bg-[#FCEEF1] text-[#881337]",
                    document: "bg-[#FFF6E2] text-[#EA580C]",
                  };
                  const TileIconMap: Record<GroupFeatureType, React.ComponentType<{ className?: string }>> = {
                    emi: NavEmiIcon.Outline,
                    subscription: NavSubscriptionsIcon.Outline,
                    vehicle: NavGarageIcon.Outline,
                    document: NavDocumentsIcon.Outline,
                  };
                  if (enabledFeatures.length <= 1) {
                    const f = enabledFeatures[0] || "emi";
                    const SingleIcon = TileIconMap[f];
                    return (
                      <div
                        className={cn(
                          "w-[48px] h-[48px] rounded-[14px] border border-[#EAE3D7]/65 flex items-center justify-center shrink-0",
                          tileColors[f]
                        )}
                      >
                        <SingleIcon className="w-[21px] h-[21px]" />
                      </div>
                    );
                  }
                  const renderCell = (feat: GroupFeatureType, iconClass: string) => {
                    const Icon = TileIconMap[feat];
                    return (
                      <div
                        key={feat}
                        className={cn(
                          "flex items-center justify-center w-full h-full",
                          tileColors[feat]
                        )}
                      >
                        <Icon className={iconClass} />
                      </div>
                    );
                  };
                  return (
                    <div className="relative w-[48px] h-[48px] rounded-[14px] shrink-0 overflow-hidden bg-white">
                      {enabledFeatures.length === 2 ? (
                        <div className="w-full h-full grid grid-cols-2 gap-[1.5px] bg-white">
                          {renderCell(enabledFeatures[0], "w-[14px] h-[14px]")}
                          {renderCell(enabledFeatures[1], "w-[14px] h-[14px]")}
                        </div>
                      ) : enabledFeatures.length === 3 ? (
                        <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[1.5px] bg-white">
                          {renderCell(enabledFeatures[0], "w-[12px] h-[12px]")}
                          {renderCell(enabledFeatures[1], "w-[12px] h-[12px]")}
                          <div className="col-span-2 w-full h-full">
                            {renderCell(enabledFeatures[2], "w-[13px] h-[13px]")}
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[1.5px] bg-white">
                          {enabledFeatures.slice(0, 4).map((f) =>
                            renderCell(f, "w-[12px] h-[12px]")
                          )}
                        </div>
                      )}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-[#EAE3D7]/65"
                      />
                    </div>
                  );
                })()}
                <div className="min-w-0 flex-1 flex flex-col items-start gap-1">
                  <ResponsiveMemberFacepile
                    members={[...detail.members]
                      .sort((a, b) => (b.id || 0) - (a.id || 0))
                      .slice(0, 20)
                      .map((m) => ({
                        id: m.user_id,
                        name: m.name,
                        profile_photo: m.profile_photo,
                      }))}
                    totalCount={detail.members.length}
                    canInvite={canManageInvites}
                    onInvite={() => setIsInviteModalOpen(true)}
                    inviteAriaLabel={`Invite member to ${detail.name}`}
                    dividerClass="border-[#EAE3D7]/70"
                    mutedClass="text-[#786852]"
                    inviteHoverClass=""
                    showInviteButton={false}
                    showCountLabel={false}
                    size="md"
                  />
                  <span className="text-[11px] font-bold text-[#786852] capitalize leading-none pl-0.5">
                    {detail.my_role}
                  </span>
                </div>
              </div>

              {canManageInvites && (
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(true)}
                  className="h-8.5 px-3 rounded-xl bg-[#F4F1EB] hover:bg-[#EAE4D9] border border-[#D8D1C4]/65 text-[#141210] text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <UserPlusOutline className="w-3.5 h-3.5 text-[#92400E]" strokeWidth={1.9} />
                  <span>Invite</span>
                </button>
              )}
            </div>

            {/* Module Badges Row (directly below thumbnail row) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {enabledFeatures.map((feat) => (
                <span
                  key={feat}
                  className={cn(
                    "px-2.5 py-[3px] rounded-full text-[9.5px] font-bold border leading-none whitespace-nowrap",
                    GROUP_FEATURE_CONFIG[feat].badgeClass,
                    feat === "emi"
                      ? "border-[#CBEFE0]/65"
                      : feat === "subscription"
                      ? "border-[#DFD2FB]/65"
                      : feat === "vehicle"
                      ? "border-[#F2CFD7]/65"
                      : "border-[#F8DFAC]/65"
                  )}
                >
                  {GROUP_FEATURE_CONFIG[feat].rowBadgeLabel}
                </span>
              ))}
            </div>

            {/* 3 Compact Summary KPI Pills */}
            <div className="grid grid-cols-3 gap-2">
              <div className="px-2.5 py-2 rounded-[13px] bg-[#FAF8F4]/90 border border-[#EAE3D7]/55">
                <span className="text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-[#8C7A63] block leading-tight">
                  Members
                </span>
                <span className="text-[13.5px] sm:text-[14.5px] font-black text-[#141210] tabular-nums block mt-0.5 leading-tight">
                  {detail.members.length}
                </span>
              </div>

              <div className="px-2.5 py-2 rounded-[13px] bg-[#FAF8F4]/90 border border-[#EAE3D7]/55">
                <span className="text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-[#8C7A63] block leading-tight">
                  Shared
                </span>
                <span className="text-[13.5px] sm:text-[14.5px] font-black text-[#141210] tabular-nums block mt-0.5 leading-tight">
                  {stats.totalItems} {stats.totalItems === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="px-2.5 py-2 rounded-[13px] bg-[#FAF8F4]/90 border border-[#EAE3D7]/55">
                <span className="text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-[#8C7A63] block leading-tight">
                  {stats.totalMonthlySub > 0 || stats.totalDebt === 0
                    ? "Monthly"
                    : "Total Debt"}
                </span>
                <span className="text-[13px] sm:text-[14.5px] font-black text-[#141210] tabular-nums block mt-0.5 leading-tight truncate">
                  {stats.totalMonthlySub > 0 || stats.totalDebt === 0
                    ? `${formatCurrency(stats.totalMonthlySub, defaultCurrency)}`
                    : `${formatCurrency(stats.totalDebt, defaultCurrency)}`}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Integrated Invite Code & WhatsApp Share Strip */}
          <div className="px-3.5 sm:px-4 py-2 bg-[#FAF8F4]/65 border-t border-[#EFE9DF] flex items-center gap-2">
            <div className="flex-1 min-w-0 h-[38px] pl-3 pr-1.5 rounded-[11px] bg-white border border-[#EAE3D7]/65 flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2">
                <span className="text-[8.5px] font-extrabold uppercase tracking-[0.07em] text-[#8C7A63] shrink-0 leading-none">
                  Code
                </span>
                <span className="font-mono text-[12px] sm:text-[12.5px] font-black tracking-wider text-[#141210] truncate leading-none">
                  {detail.invite_code || "—"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="h-[26px] px-2 rounded-[7px] bg-[#F4F1EB] hover:bg-[#EAE4D9] text-[#141210] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3 h-3 text-[#92400E]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <CopyOutline className="w-3 h-3 text-[#786852]" strokeWidth={1.9} />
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
              className="h-[38px] px-3 rounded-[11px] bg-[#25D366] hover:bg-[#20bd5a] text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0"
              >
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m0 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.39c.01-4.54 3.7-8.24 8.26-8.24M8.53 7.33c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.16 1.73 2.65 4.2 3.71 2.08.9 2.5.72 2.95.67.45-.05 1.46-.6 1.66-1.17.21-.57.21-1.06.15-1.17-.06-.1-.23-.16-.47-.28s-1.46-.72-1.69-.8c-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.15.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.36-1.71-.15-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.47-.41-.41-.56-.42-.14 0-.31-.01-.47-.01" />
              </svg>
              <span>Share</span>
            </a>
          </div>
        </div>

        {/* Main Two-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT COLUMN: Unified Shared Commitments Card */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <div
              style={{ animationDelay: "60ms" }}
              className="-mx-3.5 sm:-mx-6 lg:mx-0 bg-white rounded-none lg:rounded-[24px] border-y border-x-0 lg:border border-[#EAE3D7]/70 shadow-none lg:shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)] overflow-hidden animate-emi-loan-in"
            >
              {/* Uniform Tab Bar for Shared Modules */}
              {enabledFeatures.length > 1 && (
                <ScrollFadeRow
                  className="border-b border-[#EFE9DF]"
                  scrollClassName="px-3.5 sm:px-5 py-2.5"
                >
                  <div
                    role="tablist"
                    aria-label="Filter shared records"
                    className="flex items-center gap-1.5 w-max"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "all"}
                      onClick={() => setActiveTab("all")}
                      className={cn(
                        "h-8 px-2.5 sm:px-3 rounded-full text-[11.5px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation",
                        activeTab === "all"
                          ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]/70 font-bold shadow-2xs"
                          : "bg-transparent border-transparent text-[#695A47] hover:bg-[#F4F1EB]/70 font-semibold"
                      )}
                    >
                      <span>All</span>
                      <span
                        className={cn(
                          "px-1.5 h-[18px] min-w-[18px] rounded-full text-[10px] font-bold leading-none inline-flex items-center justify-center tabular-nums",
                          activeTab === "all"
                            ? "bg-[#1C1917] text-amber-300"
                            : "bg-[#F3EFE8] text-[#695A47]"
                        )}
                      >
                        {stats.totalItems}
                      </span>
                    </button>

                    {enabledFeatures.map((feat) => {
                      const meta = GROUP_FEATURE_CONFIG[feat];
                      const isActive = activeTab === feat;
                      const count = featureCount(feat);
                      return (
                        <button
                          key={feat}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveTab(feat)}
                          className={cn(
                            "h-8 px-2.5 sm:px-3 rounded-full text-[11.5px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation",
                            isActive
                              ? cn(meta.activeTabClass, "font-bold shadow-2xs")
                              : "bg-transparent border-transparent text-[#695A47] hover:bg-[#F4F1EB]/70 font-semibold"
                          )}
                        >
                          <span>{meta.shortLabel}</span>
                          <span
                            className={cn(
                              "px-1.5 h-[18px] min-w-[18px] rounded-full text-[10px] font-bold leading-none inline-flex items-center justify-center tabular-nums",
                              isActive
                                ? "bg-white/90 text-[#141210]"
                                : "bg-[#F3EFE8] text-[#695A47]"
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </ScrollFadeRow>
              )}

              {/* Inner Clean Flat Sections Separated by Hairline Dividers */}
              <div className="divide-y divide-[#EFE9DF]">
                {orderedVisibleFeatures.map((feat) => {
                  if (feat === "emi") {
                    const emis = detail.shared_emis || [];
                    return (
                      <div key="emi" className="px-4 py-3 sm:px-5 sm:py-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-[8px] bg-[#E9F9EF] border border-[#CBEFE0]/65 text-[#0B8F3B] flex items-center justify-center shrink-0">
                              <NavEmiIcon.Outline className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex items-baseline gap-1 min-w-0">
                              <span className="text-[11.5px] font-bold text-[#141210] truncate">
                                Shared Loans
                              </span>
                              <span className="text-[10.5px] font-semibold text-[#8C7A63] tabular-nums">
                                ({emis.length})
                              </span>
                            </div>
                          </div>
                          <Link
                            href="/emis/new"
                            onClick={() => switchWorkspace(detail.id, "emi")}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-bold text-[#0E6A39] hover:bg-[#E9F9EF] transition-colors shrink-0"
                          >
                            <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                            <span>Add</span>
                          </Link>
                        </div>

                        {emis.length === 0 ? (
                          <div className="flex items-center justify-between gap-3 py-1 text-[10.5px] text-[#8C7A63]">
                            <span>No shared loans added yet</span>
                            <Link
                              href="/emis/new"
                              onClick={() => switchWorkspace(detail.id, "emi")}
                              className="font-bold text-[#0E6A39] hover:underline shrink-0 whitespace-nowrap"
                            >
                              Share a loan &rarr;
                            </Link>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#F3EFE8] -mx-1">
                            {emis.map((emi) => {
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
                                  className="group py-2 first:pt-1 last:pb-0.5 rounded-xl hover:bg-[#FAF8F4]/70 flex items-center justify-between gap-2.5 transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      style={{ background: visualTheme.heroGradient }}
                                      className="relative w-9 h-9 rounded-[11px] p-[3px] flex items-center justify-center overflow-hidden shrink-0"
                                    >
                                      <Image
                                        src={visualTheme.imageUrl}
                                        alt={emi.loan_category}
                                        width={36}
                                        height={36}
                                        unoptimized
                                        className={cn(
                                          "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
                                          visualTheme.isPhoto && "mix-blend-multiply scale-105"
                                        )}
                                      />
                                      <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 rounded-[11px] ring-1 ring-inset ring-[#EAE3D7]/65"
                                      />
                                    </div>

                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <p className="text-[12px] font-bold text-[#141210] truncate leading-snug">
                                          {emi.loan_name}
                                        </p>
                                        {(isCompleted || isClosed) && (
                                          <span
                                            className={cn(
                                              "text-[8.5px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 leading-none",
                                              isCompleted
                                                ? "bg-sky-50 text-sky-700 border-sky-200"
                                                : "bg-[#F4F1EB] text-[#695A47] border-[#D8D1C4]/60"
                                            )}
                                          >
                                            {isCompleted ? "Completed" : "Archived"}
                                          </span>
                                        )}
                                      </div>

                                      <div className="text-[10.2px] font-medium text-[#8C7A63] flex items-center gap-1 min-w-0 leading-snug">
                                        <BankLogo bankName={emi.lender_name} size="xs" />
                                        <span className="truncate">{emi.lender_name}</span>
                                        <span className="opacity-40">&bull;</span>
                                        <span className="truncate">{emi.loan_category}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <p className="text-[12px] font-extrabold text-[#141210] tabular-nums leading-snug">
                                      {formatCurrency(emi.emi_amount, loanCurrency)}
                                      <span className="text-[9.5px] font-semibold text-[#8C7A63]">
                                        /mo
                                      </span>
                                    </p>
                                    {Number(emi.outstanding_principal) > 0 &&
                                      Math.round(Number(emi.outstanding_principal)) !==
                                        Math.round(Number(emi.emi_amount)) && (
                                        <p className="text-[9.5px] font-semibold text-[#0E6A39] tabular-nums leading-tight">
                                          Bal{" "}
                                          {formatCurrency(
                                            emi.outstanding_principal,
                                            loanCurrency
                                          )}
                                        </p>
                                      )}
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
                      <div key="subscription" className="px-4 py-3 sm:px-5 sm:py-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-[8px] bg-[#F3EEFE] border border-[#DFD2FB]/65 text-[#6D28D9] flex items-center justify-center shrink-0">
                              <NavSubscriptionsIcon.Outline className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex items-baseline gap-1 min-w-0">
                              <span className="text-[11.5px] font-bold text-[#141210] truncate">
                                Shared Subscriptions
                              </span>
                              <span className="text-[10.5px] font-semibold text-[#8C7A63] tabular-nums">
                                ({subs.length})
                              </span>
                            </div>
                          </div>
                          <Link
                            href={`/subscriptions?action=create&familyId=${detail.id}`}
                            onClick={() => switchWorkspace(detail.id, "subscription")}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-bold text-[#6B3FA0] hover:bg-[#F3EEFE] transition-colors whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                            <span>Add</span>
                          </Link>
                        </div>

                        {subs.length === 0 ? (
                          <div className="flex items-center justify-between gap-3 py-1 text-[10.5px] text-[#8C7A63]">
                            <span>No shared subscriptions yet</span>
                            <Link
                              href={`/subscriptions?action=create&familyId=${detail.id}`}
                              onClick={() => switchWorkspace(detail.id, "subscription")}
                              className="font-bold text-[#6B3FA0] hover:underline shrink-0 whitespace-nowrap"
                            >
                              Share a subscription &rarr;
                            </Link>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#F3EFE8] -mx-1">
                            {subs.map((sub) => {
                              const distinctMerchant =
                                sub.merchant &&
                                sub.merchant.trim().toLowerCase() !==
                                  sub.name.trim().toLowerCase();
                              return (
                                <Link
                                  key={sub.id}
                                  href={`/subscriptions/${sub.id}`}
                                  className="group py-2 first:pt-1 last:pb-0.5 rounded-xl hover:bg-[#FAF8F4]/70 flex items-center justify-between gap-2.5 transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <SubscriptionLogo
                                      name={sub.name}
                                      merchant={sub.merchant}
                                      size="sm"
                                      className="shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-[12px] font-bold text-[#141210] truncate leading-snug">
                                        {sub.name}
                                      </p>
                                      <p className="text-[10.2px] font-medium text-[#8C7A63] truncate capitalize leading-snug">
                                        {distinctMerchant ? `${sub.merchant} • ` : ""}
                                        {sub.billing_cycle} &bull; {sub.created_by}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-[12px] font-extrabold text-[#141210] tabular-nums leading-snug">
                                      {formatCurrency(
                                        sub.amount,
                                        sub.currency || defaultCurrency
                                      )}
                                      {sub.billing_cycle?.toLowerCase() === "monthly" && (
                                        <span className="text-[9.5px] font-semibold text-[#8C7A63]">
                                          /mo
                                        </span>
                                      )}
                                    </p>
                                    {sub.billing_cycle?.toLowerCase() !== "monthly" && (
                                      <p className="text-[9.5px] text-[#6B3FA0] font-semibold tabular-nums leading-tight">
                                        ~
                                        {formatCurrency(
                                          Math.round(Number(sub.monthly_equivalent) || 0),
                                          sub.currency || defaultCurrency
                                        )}
                                        /mo
                                      </p>
                                    )}
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (feat === "vehicle") {
                    const vehicles = detail.shared_vehicles || [];
                    return (
                      <div key="vehicle" className="px-4 py-3 sm:px-5 sm:py-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-[8px] bg-[#FCEEF1] border border-[#F2CFD7]/65 text-[#881337] flex items-center justify-center shrink-0">
                              <NavGarageIcon.Outline className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex items-baseline gap-1 min-w-0">
                              <span className="text-[11.5px] font-bold text-[#141210] truncate">
                                Shared Vehicles
                              </span>
                              <span className="text-[10.5px] font-semibold text-[#8C7A63] tabular-nums">
                                ({vehicles.length})
                              </span>
                            </div>
                          </div>
                          <Link
                            href="/vehicles/new"
                            onClick={() => switchWorkspace(detail.id, "vehicle")}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-bold text-[#881337] hover:bg-[#FCEEF1] transition-colors whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                            <span>Add</span>
                          </Link>
                        </div>

                        {vehicles.length === 0 ? (
                          <div className="flex items-center justify-between gap-3 py-1 text-[10.5px] text-[#8C7A63]">
                            <span>No shared vehicles yet</span>
                            <Link
                              href="/vehicles/new"
                              onClick={() => switchWorkspace(detail.id, "vehicle")}
                              className="font-bold text-[#881337] hover:underline shrink-0 whitespace-nowrap"
                            >
                              Add a vehicle &rarr;
                            </Link>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#F3EFE8] -mx-1">
                            {vehicles.map((veh) => (
                              <Link
                                key={veh.id}
                                href={`/vehicles/${veh.id}`}
                                className="py-2 first:pt-1 last:pb-0.5 rounded-xl hover:bg-[#FAF8F4]/70 transition-colors flex items-center justify-between gap-2.5"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-9 h-9 rounded-[11px] bg-[#FCEEF1] border border-[#F2CFD7]/70 text-[#881337] flex items-center justify-center shrink-0">
                                    <NavGarageIcon.Outline className="w-[17px] h-[17px]" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[12px] font-bold text-[#141210] truncate leading-snug">
                                      {veh.nickname ||
                                        [veh.maker, veh.model, veh.variant]
                                          .filter(Boolean)
                                          .join(" ") ||
                                        veh.formatted_plate}
                                    </p>
                                    <p className="text-[10.2px] text-[#8C7A63] truncate leading-snug">
                                      <span className="font-mono font-bold text-[#881337]">
                                        {veh.formatted_plate}
                                      </span>{" "}
                                      &bull; {veh.is_commercial ? "Commercial" : "Private"}{" "}
                                      &bull; {veh.created_by}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[9.5px] font-bold border tabular-nums shrink-0",
                                    veh.is_compliance_complete
                                      ? "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]/70"
                                      : "bg-[#FFF6E2] text-[#946010] border-[#F8DFAC]/70"
                                  )}
                                >
                                  {veh.uploaded_docs_count}/{veh.total_required_docs} Docs
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key="document" className="px-4 py-3 sm:px-5 sm:py-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-[8px] bg-[#FFF6E2] border border-[#FCE2B4]/65 text-[#EA580C] flex items-center justify-center shrink-0">
                            <NavDocumentsIcon.Outline className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[11.5px] font-bold text-[#141210] truncate">
                            Document Vault
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FFF6E2] text-[#946010] border border-[#F8DFAC]/70">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-[10.5px] text-[#8C7A63]">
                        Shared document folders coming soon for {detail.members.length}{" "}
                        {detail.members.length === 1 ? "member" : "members"}.
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Members & Group Controls */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {/* Members Card */}
            <div
              style={{ animationDelay: "80ms" }}
              className="bg-white rounded-[24px] border border-[#EAE3D7]/60 shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)] overflow-hidden animate-emi-stat-in"
            >
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFE9DF] flex items-center justify-between">
                <span className="text-[12px] font-black text-[#141210] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#92400E]" />
                  <span>Members ({detail.members.length})</span>
                </span>
                {canManageInvites && (
                  <button
                    type="button"
                    onClick={() => setIsInviteModalOpen(true)}
                    className="text-[11px] font-bold text-[#92400E] hover:text-[#141210] cursor-pointer transition-colors"
                  >
                    + Add
                  </button>
                )}
              </div>

              <div className="px-4 sm:px-5 py-2 divide-y divide-[#EFE9DF]">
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
                      className="py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-tr from-[#44403C] to-[#1C1917] text-amber-300 text-xs font-black flex items-center justify-center shrink-0">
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
                          <p className="text-[13px] font-bold text-[#141210] truncate">
                            {member.name} {isSelf ? "(You)" : ""}
                          </p>
                          <p className="text-[10.5px] text-[#8C7A63] truncate">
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
                                ? "bg-[#FFF6E2] text-[#946010] border-[#F8DFAC]/70 hover:bg-[#FEF0D2]"
                                : "bg-[#F4F1EB] text-[#695A47] border-[#D8D1C4]/60 hover:bg-[#EAE4D9]"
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
                                ? "bg-[#141210] text-amber-300 border-[#141210]"
                                : member.role === "admin"
                                ? "bg-[#FFF6E2] text-[#946010] border-[#F8DFAC]/70"
                                : "bg-[#F4F1EB] text-[#695A47] border-[#D8D1C4]/60"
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
                            className="w-7 h-7 rounded-lg text-[#A89882] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <UserMinusOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {detail.pending_invitations &&
                detail.pending_invitations.length > 0 && (
                  <div className="px-4 sm:px-5 py-3 bg-[#FAF8F4]/85 border-t border-[#EFE9DF] space-y-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#8C7A63] block">
                      Pending Invitations ({detail.pending_invitations.length})
                    </span>
                    <div className="space-y-1.5">
                      {detail.pending_invitations.map((inv) => (
                        <div
                          key={inv.id}
                          className="p-2.5 rounded-xl bg-white border border-[#F8DFAC]/75 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-[#141210] truncate block">
                              {inv.email}
                            </span>
                            <span className="text-[10px] text-[#946010] font-medium capitalize">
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

            {/* Privacy Status & Delete / Leave Group Control Card */}
            <div ref={dangerSectionRef}>
              <div className="bg-white rounded-[20px] border border-[#EAE3D7]/60 shadow-[0_4px_18px_-10px_rgba(20,18,16,0.05)] px-4 py-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#786852]">
                  <span className="w-7 h-7 rounded-[9px] bg-[#F4F1EB] border border-[#EAE3D7]/70 text-[#92400E] flex items-center justify-center shrink-0">
                    <ShieldCheckOutline className="w-3.5 h-3.5" strokeWidth={1.9} />
                  </span>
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
            </div>
          </div>
        </div>
      </div>

      {/* Remove Member Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemoveMember}
        theme="obsidian"
        title="Remove Member?"
        description={
          memberToRemove ? (
            <>
              Removing <strong>{memberToRemove.name}</strong> from{" "}
              <strong>{detail.name}</strong> immediately revokes their access to
              shared records in this group.
            </>
          ) : null
        }
        confirmLabel="Yes, Remove Member"
        loadingLabel="Removing..."
        isDeleting={isRemovingMember}
      />

      {/* Delete / Leave Group Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(confirmMode)}
        onClose={() => setConfirmMode(null)}
        onConfirm={handleConfirmGroupAction}
        theme="obsidian"
        title={confirmMode === "delete" ? "Delete Group?" : "Leave Group?"}
        description={
          confirmMode === "delete" ? (
            <>
              Deleting <strong>{detail.name}</strong> permanently removes this
              group. Shared EMIs, subscriptions, and records will safely revert
              back to each creator&apos;s personal vault.
            </>
          ) : (
            <>
              Leaving <strong>{detail.name}</strong> will immediately remove
              your access to shared commitments inside this group.
            </>
          )
        }
        confirmLabel={
          confirmMode === "delete" ? "Yes, Delete Group" : "Yes, Leave Group"
        }
        loadingLabel="Processing..."
        isDeleting={isProcessingConfirm}
      />

      {/* Email Invite Modal */}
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
