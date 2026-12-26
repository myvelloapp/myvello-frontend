"use client";

import React from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Clock,
  FileText,
  Repeat,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Users,
  X,
} from "@/components/icons/SolarIcons";
import { NotificationItem, type NotificationFilter } from "@/services/notificationService";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import { getSubscriptionVisualTheme } from "@/lib/subscriptionBrands";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

export function normalizeNotificationText(text?: string): string {
  if (!text) return "";
  return text
    .replace(/\bfamily workspace\b/gi, "group")
    .replace(/' Workspace\b/g, "' Group")
    .replace(/" Workspace\b/g, '" Group')
    .replace(/\bFamily Member Joined\b/g, "Group Member Joined")
    .replace(/\bFamily Workspace Update\b/g, "Group Update")
    .replace(/\bRole Updated in Workspace\b/g, "Group Role Updated")
    .replace(/\bView Workspaces\b/g, "View Groups")
    .replace(/\bView Workspace\b/g, "View Group")
    .replace(/\bworkspace\b/gi, "group")
    .replace(/\bInstalment\s*#(\d+)/gi, "EMI $1")
    .replace(/\bInstallment\s*#(\d+)/gi, "EMI $1")
    .replace(/\bWelcome to Myvello Digital Vault\b/g, "Welcome to Myvello")
    .replace(/\bExplore EMI Dashboard\b/g, "Open EMI Management")
    .replace(/\bGrace Period:\s*Overdue EMI\s*\(([^)]+)\)/gi, "Overdue EMI: $1");
}

export function navigateFromNotificationAction(
  actionUrl: string,
  router: { push: (href: string) => void }
): void {
  const [targetPath, query] = actionUrl.split("?");
  if (typeof window !== "undefined" && window.location.pathname === targetPath) {
    if (query?.includes("discoveries=1")) {
      window.dispatchEvent(new CustomEvent("myvello:open_smart_discoveries"));
    } else {
      window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
    }
  }
  router.push(actionUrl);
}

export function isSubscriptionNotification(item: NotificationItem): boolean {
  if (item.type === "family") return false;
  return Boolean(
    item.subscription ||
      item.subscription_id ||
      item.discovery?.suggested_module === "subscription" ||
      item.action_url?.startsWith("/subscriptions")
  );
}

export function isDocumentNotification(item: NotificationItem): boolean {
  if (item.type === "family") return false;
  return Boolean(
    item.document_id ||
      item.action_url?.startsWith("/documents") ||
      item.trigger_key?.startsWith("doc_")
  );
}

export function isVehicleNotification(item: NotificationItem): boolean {
  if (item.type === "family") return false;
  return Boolean(
    item.vehicle_id ||
      item.action_url?.startsWith("/vehicles") ||
      item.trigger_key?.startsWith("veh_")
  );
}

export function isEmiNotification(item: NotificationItem): boolean {
  if (item.type !== "reminder" && item.type !== "urgent") return false;
  if (
    isVehicleNotification(item) ||
    isSubscriptionNotification(item) ||
    isDocumentNotification(item)
  ) {
    return false;
  }
  return Boolean(
    item.emi ||
      item.emi_id ||
      item.discovery?.suggested_module === "emi" ||
      item.action_url?.startsWith("/emis") ||
      item.trigger_key?.startsWith("sched_")
  );
}

export function matchesNotificationFilter(
  item: NotificationItem,
  filter: NotificationFilter
): boolean {
  switch (filter) {
    case "unread":
      return !item.is_read;
    case "garage_dues":
      return isVehicleNotification(item) && (item.type === "reminder" || item.type === "urgent");
    case "emi_dues":
      return isEmiNotification(item);
    case "sub_dues":
      return isSubscriptionNotification(item) && (item.type === "reminder" || item.type === "urgent");
    case "doc_dues":
      return isDocumentNotification(item) && (item.type === "reminder" || item.type === "urgent");
    case "reminders":
      return item.type === "reminder" || item.type === "urgent";
    case "family":
      return item.type === "family";
    default:
      return true;
  }
}

export function buildNotificationFilterTabs(notifications: NotificationItem[]): Array<{
  key: "all" | "unread" | "garage_dues" | "emi_dues" | "sub_dues" | "doc_dues" | "family";
  label: string;
  count: number;
}> {
  return [
    { key: "all", label: "All", count: notifications.length },
    { key: "unread", label: "Unread", count: notifications.filter((n) => !n.is_read).length },
    {
      key: "garage_dues",
      label: "Garage",
      count: notifications.filter(
        (n) => isVehicleNotification(n) && (n.type === "reminder" || n.type === "urgent")
      ).length,
    },
    {
      key: "emi_dues",
      label: "EMI Dues",
      count: notifications.filter((n) => isEmiNotification(n)).length,
    },
    {
      key: "sub_dues",
      label: "Sub Dues",
      count: notifications.filter(
        (n) => isSubscriptionNotification(n) && (n.type === "reminder" || n.type === "urgent")
      ).length,
    },
    {
      key: "doc_dues",
      label: "Documents",
      count: notifications.filter(
        (n) => isDocumentNotification(n) && (n.type === "reminder" || n.type === "urgent")
      ).length,
    },
    {
      key: "family",
      label: "Groups",
      count: notifications.filter((n) => n.type === "family").length,
    },
  ];
}

function cleanDiscoveryEntityTitle(title: string): string {
  return title
    .replace(
      /^(?:New EMI Discovery|EMI Payment Detected|New Subscription Discovery|Renewal Detected|Trial Mandate Alert|Upcoming EMI \d+|Upcoming Renewal|Due Tomorrow|Due Today|Overdue EMI \d+|Overdue Renewal):\s*/i,
      ""
    )
    .trim();
}

export function getNotificationTypeStyleMeta(
  type: string,
  isSubscription = false,
  isDiscovery = false,
  isDiscoverySub = false,
  isSubscriptionTheme = false,
  isDocument = false,
  isDocumentTheme = false,
  isVehicleTheme = false,
  isDashboardTheme = false
): {
  label: string;
  tileClass: string;
  pillClass: string;
} {
  if (isDocument) {
    return type === "urgent"
      ? {
          label: "Doc Expiry",
          tileClass: "bg-[#FFF4DB] text-[#C2410C] border-[#FCD34D]/80",
          pillClass: "bg-rose-50 text-rose-700 border-rose-200/80",
        }
      : {
          label: "Doc Alert",
          tileClass: "bg-[#FFF6E2] text-[#B45309] border-[#F8DFAC]",
          pillClass: "bg-[#FFF6E2] text-[#9A3412] border-[#F8DFAC]",
        };
  }
  if (isDiscovery) {
    if (type === "urgent") {
      return {
        label: "Trial Alert",
        tileClass: "bg-amber-50 text-amber-600 border-amber-200/80",
        pillClass: "bg-amber-50 text-amber-800 border-amber-200/80",
      };
    }
    return isDiscoverySub
      ? {
          label: "Smart Discovery",
          tileClass: "bg-[#EFE7FE] text-[#6B3FA0] border-[#DBC9FA]",
          pillClass: "bg-[#F3EEFE] text-[#6B3FA0] border-[#DFD2FB]",
        }
      : {
          label: "Smart Discovery",
          tileClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
          pillClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
        };
  }

  if (isSubscription) {
    return type === "urgent"
      ? {
          label: "Renewal Due",
          tileClass: "bg-[#EFE7FE] text-[#6B3FA0] border-[#DBC9FA]",
          pillClass: "bg-rose-50 text-rose-700 border-rose-200/80",
        }
      : {
          label: "Subscription",
          tileClass: "bg-[#EFE7FE] text-[#6B3FA0] border-[#DBC9FA]",
          pillClass: "bg-[#F3EEFE] text-[#6B3FA0] border-[#DFD2FB]",
        };
  }

  switch (type) {
    case "urgent":
      return {
        label: "Urgent",
        tileClass: "bg-[#FFF1F2] text-rose-600 border-rose-200/70",
        pillClass: "bg-rose-50 text-rose-700 border-rose-200/80",
      };
    case "success":
      return {
        label: "Paid",
        tileClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
        pillClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
      };
    case "family":
      return isDashboardTheme
        ? {
            label: "Group",
            tileClass: "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]",
            pillClass: "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]",
          }
        : isVehicleTheme
        ? {
            label: "Group",
            tileClass: "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]",
            pillClass: "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]",
          }
        : isDocumentTheme
        ? {
            label: "Group",
            tileClass: "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]",
            pillClass: "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]",
          }
        : isSubscriptionTheme
        ? {
            label: "Group",
            tileClass: "bg-[#F3EEFE] text-[#6B3FA0] border-[#DFD2FB]",
            pillClass: "bg-[#F3EEFE] text-[#6B3FA0] border-[#DFD2FB]",
          }
        : {
            label: "Group",
            tileClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
            pillClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
          };
    case "system":
      return {
        label: "System",
        tileClass: isDashboardTheme
          ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]"
          : isVehicleTheme
          ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
          : isDocumentTheme
          ? "bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]"
          : isSubscriptionTheme
          ? "bg-[#F5F2FC] text-[#5B21B6] border-[#E4D8FC]"
          : "bg-[#F1FAF5] text-[#0E6A39] border-[#CFEFE0]",
        pillClass: "bg-slate-100 text-slate-600 border-slate-200/80",
      };
    default:
      return {
        label: "EMI Due",
        tileClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
        pillClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
      };
  }
}

export interface ResolvedNotificationVisuals {
  isDiscovery: boolean;
  isSubscription: boolean;
  isDocument: boolean;
  isDiscoverySub: boolean;
  isEmiRelated: boolean;
  useVioletAccent: boolean;
  emiCategory: string;
  emiLoanName: string;
  visualTheme: ReturnType<typeof getCategoryVisualTheme> | null;
  subName: string;
  subMerchant: string;
  subCategory: string | undefined;
  subVisualTheme: ReturnType<typeof getSubscriptionVisualTheme> | null;
  typeMeta: ReturnType<typeof getNotificationTypeStyleMeta>;
}

/**
 * Resolve module identity, entity artwork, and semantic badge colors for any notification item.
 */
export function resolveNotificationVisuals(
  item: NotificationItem,
  isSubscriptionTheme = false,
  isDocumentTheme = false,
  isVehicleTheme = false,
  isDashboardTheme = false
): ResolvedNotificationVisuals {
  const isDiscovery = Boolean(item.trigger_key?.startsWith("discovery_"));
  const isSubscription = isSubscriptionNotification(item);
  const isDocument = isDocumentNotification(item);
  const isDiscoverySub = Boolean(isDiscovery && isSubscription);
  const isEmiRelated = Boolean(item.emi || isEmiNotification(item));

  const emiCategory = item.emi?.loan_category || item.discovery?.loan_category || "";
  const emiLoanName =
    item.emi?.loan_name ||
    item.discovery?.loan_name ||
    cleanDiscoveryEntityTitle(item.title);
  const visualTheme = isEmiRelated
    ? getCategoryVisualTheme(emiCategory, emiLoanName)
    : null;

  const subName =
    item.subscription?.name ||
    item.discovery?.merchant_name ||
    cleanDiscoveryEntityTitle(item.title);
  const subMerchant =
    item.subscription?.merchant ||
    item.subscription?.merchant_name ||
    item.discovery?.merchant_name ||
    subName;
  const subCategory = item.discovery?.category_slug || undefined;
  const subVisualTheme = isSubscription
    ? getSubscriptionVisualTheme({
        name: subName,
        merchant: subMerchant,
        categoryName: subCategory,
      })
    : null;

  const typeMeta = getNotificationTypeStyleMeta(
    item.type,
    isSubscription,
    isDiscovery,
    isDiscoverySub,
    isSubscriptionTheme,
    isDocument,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme
  );

  // Align neutral notifications (group/system) with the active window theme
  const useVioletAccent =
    isSubscription || isDiscoverySub || (!isEmiRelated && !isDocument && isSubscriptionTheme);

  return {
    isDiscovery,
    isSubscription,
    isDocument,
    isDiscoverySub,
    isEmiRelated,
    useVioletAccent,
    emiCategory,
    emiLoanName,
    visualTheme,
    subName,
    subMerchant,
    subCategory,
    subVisualTheme,
    typeMeta,
  };
}

/**
 * Shared notification artwork tile (3D EMI artwork, Subscription brand logo, or themed fallback icon).
 */
export function NotificationArtworkTile({
  item,
  visuals,
  isSubscriptionTheme = false,
  isDocumentTheme = false,
  isVehicleTheme = false,
  isDashboardTheme = false,
  index = 0,
  compact = false,
  animate = false,
  showUnreadDot = false,
}: {
  item: NotificationItem;
  visuals: ResolvedNotificationVisuals;
  isSubscriptionTheme?: boolean;
  isDocumentTheme?: boolean;
  isVehicleTheme?: boolean;
  isDashboardTheme?: boolean;
  index?: number;
  compact?: boolean;
  animate?: boolean;
  showUnreadDot?: boolean;
}) {
  const sizeClass = compact
    ? "w-[50px] h-[44px]"
    : "w-[52px] h-[46px] sm:w-[62px] sm:h-[52px]";

  const neutralSystemOrFamilyClass =
    item.type === "family" || item.type === "system"
      ? isDashboardTheme
        ? "bg-[#F4F1EB] text-[#92400E] border-[#D8D1C4]"
        : isVehicleTheme
        ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
        : isDocumentTheme
        ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]"
        : isSubscriptionTheme
        ? "bg-[#EFE7FE] text-[#6B3FA0] border-[#DBC9FA]"
        : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
      : visuals.typeMeta.tileClass;

  return (
    <div className="relative shrink-0">
      {visuals.visualTheme ? (
        <div
          style={{
            background: visuals.visualTheme.heroGradient,
            animationDelay: animate ? `${index * 45 + 70}ms` : undefined,
          }}
          className={cn(
            "rounded-[14px] p-1.5 flex items-center justify-center overflow-hidden select-none group-hover:scale-[1.03] transition-transform duration-200",
            sizeClass,
            animate && "animate-emi-thumb-pop"
          )}
        >
          <Image
            src={visuals.visualTheme.imageUrl}
            alt={visuals.emiCategory || visuals.emiLoanName}
            width={62}
            height={52}
            unoptimized
            className={cn(
              "max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none",
              visuals.visualTheme.isPhoto && "mix-blend-multiply scale-105"
            )}
          />
        </div>
      ) : visuals.isSubscription && visuals.subVisualTheme ? (
        <div
          style={{
            background: visuals.subVisualTheme.heroGradient,
            animationDelay: animate ? `${index * 45 + 70}ms` : undefined,
          }}
          className={cn(
            "rounded-[14px] p-1 border border-violet-200/70 flex items-center justify-center overflow-hidden select-none group-hover:scale-[1.03] transition-transform duration-200",
            sizeClass,
            animate && "animate-emi-thumb-pop"
          )}
        >
          <SubscriptionLogo
            name={visuals.subName}
            merchant={visuals.subMerchant}
            categoryName={visuals.subCategory}
            size="sm"
          />
        </div>
      ) : (
        <div
          style={animate ? { animationDelay: `${index * 45 + 70}ms` } : undefined}
          className={cn(
            "rounded-[14px] border flex items-center justify-center select-none",
            sizeClass,
            neutralSystemOrFamilyClass,
            animate && "animate-emi-thumb-pop"
          )}
        >
          {visuals.isDiscovery ? (
            <Sparkles className="w-5 h-5 stroke-[2.1]" />
          ) : visuals.isSubscription ? (
            <Repeat className="w-5 h-5 stroke-[2.1]" />
          ) : visuals.isDocument ? (
            <FileText className="w-5 h-5 stroke-[2.1]" />
          ) : (
            <>
              {item.type === "urgent" && <AlertTriangle className="w-5 h-5 stroke-[2.1]" />}
              {item.type === "success" && <CheckCircle2 className="w-5 h-5 stroke-[2.1]" />}
              {item.type === "family" && <Users className="w-5 h-5 stroke-[2.1]" />}
              {item.type === "system" && <Shield className="w-5 h-5 stroke-[2.1]" />}
              {item.type === "reminder" && <Clock className="w-5 h-5 stroke-[2.1]" />}
            </>
          )}
        </div>
      )}

      {showUnreadDot && (
        <span
          aria-label="Unread"
          className="absolute -top-0.5 -right-0.5 z-10 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white shadow-2xs"
        />
      )}
    </div>
  );
}

interface NotificationFeedRowProps {
  item: NotificationItem;
  index: number;
  variant?: "full" | "compact";
  acceptingInviteId: number | null;
  decliningInviteId: number | null;
  acceptedInviteIds: Set<number>;
  onItemClick: (item: NotificationItem) => void;
  onActionClick: (e: React.MouseEvent, item: NotificationItem) => void;
  onAcceptInvite: (
    e: React.MouseEvent,
    item: NotificationItem,
    inviteId: number
  ) => void;
  onDeclineInvite: (
    e: React.MouseEvent,
    item: NotificationItem,
    inviteId: number
  ) => void;
  onMarkRead: (e: React.MouseEvent, id: number) => void;
  onDismiss: (e: React.MouseEvent, id: number) => void;
}

/**
 * Unified Reminder feed item shared between the /notifications page and the Desktop Header bell popover.
 */
export function NotificationFeedRow({
  item,
  index,
  variant = "full",
  acceptingInviteId,
  decliningInviteId,
  acceptedInviteIds,
  onItemClick,
  onActionClick,
  onAcceptInvite,
  onDeclineInvite,
  onMarkRead,
  onDismiss,
}: NotificationFeedRowProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const isCompact = variant === "compact";
  const visuals = resolveNotificationVisuals(
    item,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme
  );
  const { isSubscription, isDiscoverySub, isEmiRelated, typeMeta } = visuals;

  const inviteIdMatch =
    item.action_url?.match(/invitation_id=(\d+)/) ||
    item.trigger_key?.match(/invite_(\d+)/);
  const inviteId = inviteIdMatch ? Number(inviteIdMatch[1]) : null;
  const isFamilyInvite =
    item.type === "family" &&
    (inviteId !== null ||
      item.title.toLowerCase().includes("invitation") ||
      item.message.toLowerCase().includes("invited you"));

  const isAccepted =
    item.action_label === "Accepted" ||
    (inviteId !== null && acceptedInviteIds.has(inviteId)) ||
    acceptedInviteIds.has(item.id);

  const shouldAnimate = !isCompact && index < 6;

  return (
    <div
      onClick={() => onItemClick(item)}
      style={shouldAnimate ? { animationDelay: `${index * 45}ms` } : undefined}
      className={cn(
        "bg-white transition-colors cursor-pointer flex items-start relative group active:scale-[0.995] touch-manipulation select-none",
        isDashboardTheme ? "hover:bg-[#FAF9F7]" : isVehicleTheme ? "hover:bg-[#FDF6F7]" : isDocumentTheme ? "hover:bg-[#FFFBF5]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE]" : "hover:bg-[#F8FCFA]",
        isCompact ? "px-4 py-3 gap-3" : "px-3.5 sm:px-6 py-3.5 gap-3 sm:gap-3.5",
        shouldAnimate && "animate-emi-loan-in"
      )}
    >
      {/* Left: 3D EMI Category Artwork Tile OR Subscription Brand Logo Tile OR Pastel Type Tile */}
      <NotificationArtworkTile
        item={item}
        visuals={visuals}
        isSubscriptionTheme={isSubscriptionTheme}
        isDocumentTheme={isDocumentTheme}
        isVehicleTheme={isVehicleTheme}
        isDashboardTheme={isDashboardTheme}
        index={index}
        compact={isCompact}
        animate={shouldAnimate}
        showUnreadDot={!item.is_read}
      />

      {/* Center Content */}
      <div className="flex-1 min-w-0">
        {/* Meta Row: Severity/Type Pill + Timestamp + Dismiss */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[9.5px] font-bold border leading-none shrink-0",
              typeMeta.pillClass
            )}
          >
            {typeMeta.label}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[10.5px] sm:text-[11px] text-slate-400 font-medium">
              {item.timestamp}
            </span>
            <button
              type="button"
              onClick={(e) => onDismiss(e, item.id)}
              aria-label="Dismiss reminder"
              title="Dismiss"
              className="w-6 h-6 rounded-full text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
            >
              <X className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Title */}
        <h3
          className={cn(
            "font-black mt-0.5 leading-snug tracking-tight",
            isSubscription || isDiscoverySub || (!isEmiRelated && isSubscriptionTheme)
              ? "text-[#1E1042]"
              : !isEmiRelated && !visuals.isDocument && isDashboardTheme
              ? "text-[#141210]"
              : !isEmiRelated && !visuals.isDocument && isVehicleTheme
              ? "text-[#4A0D1D]"
              : visuals.isDocument || (!isEmiRelated && isDocumentTheme)
              ? "text-[#451A03]"
              : "text-[#02361B]",
            isCompact ? "text-[13px] line-clamp-1" : "text-[13.5px] sm:text-[14.5px]"
          )}
        >
          {normalizeNotificationText(item.title)}
        </h3>

        {/* Concise Message */}
        <p
          className={cn(
            "text-slate-500 mt-0.5 leading-relaxed line-clamp-2",
            isCompact ? "text-[11px]" : "text-[11.5px] sm:text-xs"
          )}
        >
          {normalizeNotificationText(item.message)}
        </p>

        {/* Action Bar (Rounded Pills matching Reminders Standard) */}
        {isFamilyInvite ? (
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {isAccepted ? (
              <span
                className={cn(
                  "h-7.5 px-3.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 select-none",
                  isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DDD6FE]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                )}
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Accepted</span>
              </span>
            ) : inviteId ? (
              <>
                <button
                  type="button"
                  disabled={
                    acceptingInviteId === inviteId ||
                    decliningInviteId === inviteId
                  }
                  onClick={(e) => onAcceptInvite(e, item, inviteId)}
                  className={cn(
                    "h-7.5 px-3.5 rounded-full text-white text-[11px] font-bold shadow-2xs active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60",
                    isDashboardTheme ? "bg-[#B45309] hover:bg-[#92400E]" : isVehicleTheme ? "bg-[#881337] hover:bg-[#6B0F2B]" : isDocumentTheme ? "bg-[#EA580C] hover:bg-[#9A3412]" : isSubscriptionTheme ? "bg-[#6D28D9] hover:bg-[#5B21B6]" : "bg-[#0B8F3B] hover:bg-[#097A32]"
                  )}
                >
                  {acceptingInviteId === inviteId ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Joining...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      <span>Accept &amp; Join</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={
                    acceptingInviteId === inviteId ||
                    decliningInviteId === inviteId
                  }
                  onClick={(e) => onDeclineInvite(e, item, inviteId)}
                  className="h-7.5 px-3 rounded-full border border-slate-200 hover:border-rose-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-[11px] font-bold transition-all cursor-pointer active:scale-95 touch-manipulation inline-flex items-center justify-center gap-1 disabled:opacity-60"
                >
                  {decliningInviteId === inviteId ? (
                    <span className="w-3 h-3 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Decline</span>
                  )}
                </button>
              </>
            ) : null}

            {!item.is_read && (
              <button
                type="button"
                onClick={(e) => onMarkRead(e, item.id)}
                className={cn(
                  "h-7.5 px-2 text-[11px] text-slate-500 font-bold cursor-pointer transition-colors",
                  isDashboardTheme ? "hover:text-[#92400E]" : isVehicleTheme ? "hover:text-[#881337]" : isDocumentTheme ? "hover:text-[#9A3412]" : isSubscriptionTheme ? "hover:text-[#5B21B6]" : "hover:text-[#0E6A39]"
                )}
              >
                Mark read
              </button>
            )}
          </div>
        ) : item.action_url && item.action_label ? (
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={(e) => onActionClick(e, item)}
              className={cn(
                "h-7.5 px-3.5 rounded-full border text-[11px] font-bold active:scale-95 touch-manipulation transition-all cursor-pointer inline-flex items-center gap-1",
                isDiscoverySub || isSubscription
                  ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] text-[#5B21B6] border-[#DBC9FA]"
                  : !isEmiRelated && !visuals.isDocument && isDashboardTheme
                  ? "bg-[#F4F1EB] hover:bg-[#EAE5DC] text-[#92400E] border-[#D8D1C4]"
                  : !isEmiRelated && !visuals.isDocument && isVehicleTheme
                  ? "bg-[#FCEEF1] hover:bg-[#F7DCE2] text-[#881337] border-[#ECCBD4]"
                  : !isEmiRelated && !visuals.isDocument && isDocumentTheme
                  ? "bg-[#FFF3EB] hover:bg-[#FFE5D4] text-[#9A3412] border-[#FED7AA]"
                  : !isEmiRelated && !visuals.isDocument && isSubscriptionTheme
                  ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] text-[#5B21B6] border-[#DBC9FA]"
                  : "bg-[#E9F9EF] hover:bg-[#DCF4E5] text-[#0E6A39] border-[#9ADBB8]/70"
              )}
            >
              <span>{item.action_label}</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.4]" />
            </button>

            {!item.is_read && (
              <button
                type="button"
                onClick={(e) => onMarkRead(e, item.id)}
                className={cn(
                  "h-7.5 px-2 text-[11px] text-slate-500 font-bold cursor-pointer transition-colors",
                  isSubscription || isDiscoverySub || (!isEmiRelated && isSubscriptionTheme)
                    ? "hover:text-[#5B21B6]"
                    : !isEmiRelated && !visuals.isDocument && isDashboardTheme
                    ? "hover:text-[#92400E]"
                    : !isEmiRelated && !visuals.isDocument && isVehicleTheme
                    ? "hover:text-[#881337]"
                    : visuals.isDocument || (!isEmiRelated && isDocumentTheme)
                    ? "hover:text-[#9A3412]"
                    : "hover:text-[#0E6A39]"
                )}
              >
                Mark read
              </button>
            )}
          </div>
        ) : !item.is_read ? (
          <div className="mt-1.5">
            <button
              type="button"
              onClick={(e) => onMarkRead(e, item.id)}
              className={cn(
                "h-6 text-[11px] text-slate-500 font-bold cursor-pointer transition-colors",
                isSubscription || isDiscoverySub || (!isEmiRelated && isSubscriptionTheme)
                  ? "hover:text-[#5B21B6]"
                  : !isEmiRelated && !visuals.isDocument && isDashboardTheme
                  ? "hover:text-[#92400E]"
                  : !isEmiRelated && !visuals.isDocument && isVehicleTheme
                  ? "hover:text-[#881337]"
                  : visuals.isDocument || (!isEmiRelated && isDocumentTheme)
                  ? "hover:text-[#9A3412]"
                  : "hover:text-[#0E6A39]"
              )}
            >
              Mark read
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
