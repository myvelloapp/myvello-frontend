"use client";

import React, { useRef } from "react";
import {
  Calendar,
  Download,
  Share2,
  Bell,
  BellOff,
  MoreHorizontal,
  Copy,
  Check,
  Archive,
  RotateCcw,
  Trash2,
  Eye,
  Edit2,
  Paperclip,
  Clock,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Link2,
} from "@/components/icons/SolarIcons";
import { StatusMenuPortal } from "@/components/common/StatusMenuPortal";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { DocumentDaysRing } from "@/components/documents/DocumentDaysRing";
import { DocumentStatusBadge } from "@/components/documents/DocumentStatusBadge";
import { formatDocumentDate, getPresetMeta } from "@/lib/documents/presets";
import type { VaultDocument } from "@/types/document";
import { cn } from "@/lib/utils";

interface DocumentCardProps {
  doc: VaultDocument;
  viewMode: "grid" | "list";
  isBlurred: boolean;
  isMenuOpen: boolean;
  copiedId: number | null;
  downloadingId: number | null;
  copiedLinkId?: number | null;
  copyingLinkId?: number | null;
  sharingId?: number | null;
  animate?: boolean;
  animationDelayMs?: number;
  thumbnailHeightClassName?: string;
  onOpen: (doc: VaultDocument) => void;
  onQuickView?: (doc: VaultDocument) => void;
  isQuickViewLoading?: boolean;
  onShare: (doc: VaultDocument) => void;
  onCopyLink?: (doc: VaultDocument) => void;
  onDownload: (doc: VaultDocument) => void;
  onCopyNumber: (doc: VaultDocument) => void;
  onToggleMenu: (id: number) => void;
  onEdit: (doc: VaultDocument) => void;
  onArchiveOrRestore: (doc: VaultDocument) => void;
  onDelete: (doc: VaultDocument) => void;
}

function getDateHighlightStyle(urgency: VaultDocument["lifecycle"]["urgency_status"]) {
  switch (urgency) {
    case "expired":
      return "bg-rose-50/90 border-rose-200/85 text-rose-900";
    case "expiring_soon":
      return "bg-orange-50/95 border-orange-300/85 text-[#9A3412]";
    case "update_due":
      return "bg-amber-50/95 border-amber-300/85 text-amber-950";
    case "archived":
      return "bg-slate-50 border-slate-200 text-slate-600";
    default:
      return "bg-[#FFFBF2] border-[#FCE8B8] text-[#78350F]";
  }
}

function getAlertTimelineMeta(doc: VaultDocument) {
  const { urgency_status, days_until_due } = doc.lifecycle;

  if (urgency_status === "lifetime") {
    return {
      pillClass: "bg-emerald-50 border-emerald-200/80 text-emerald-700",
      pillLabel: "Lifetime",
      bellClass: "text-emerald-600",
    };
  }
  if (urgency_status === "expired") {
    return {
      pillClass: "bg-rose-50 border-rose-200/90 text-rose-700",
      pillLabel:
        days_until_due !== null && days_until_due < 0
          ? `Expired ${Math.abs(days_until_due)}d ago`
          : "Expired",
      bellClass: "text-rose-500",
    };
  }
  if (urgency_status === "archived") {
    return {
      pillClass: "bg-slate-50 border-slate-200 text-slate-600",
      pillLabel: "Archived",
      bellClass: "text-slate-400",
    };
  }
  if (urgency_status === "expiring_soon") {
    return {
      pillClass: "bg-amber-50 border-amber-200/90 text-[#B45309]",
      pillLabel: days_until_due !== null ? `${days_until_due}d left` : "Expiring Soon",
      bellClass: "text-[#EA580C]",
    };
  }
  if (urgency_status === "update_due") {
    return {
      pillClass: "bg-amber-50 border-amber-200/90 text-[#B45309]",
      pillLabel: days_until_due !== null ? `Due in ${days_until_due}d` : "Update Due",
      bellClass: "text-amber-600",
    };
  }
  return {
    pillClass: "bg-emerald-50 border-emerald-200/80 text-emerald-700",
    pillLabel: days_until_due !== null ? `${days_until_due}d left` : "Valid",
    bellClass: "text-emerald-600",
  };
}

export function DocumentCard({
  doc,
  viewMode,
  isBlurred,
  isMenuOpen,
  copiedId,
  downloadingId,
  copiedLinkId = null,
  copyingLinkId = null,
  sharingId = null,
  animate = false,
  animationDelayMs = 0,
  thumbnailHeightClassName = "h-24 sm:h-30",
  onOpen,
  onQuickView,
  isQuickViewLoading = false,
  onShare,
  onCopyLink,
  onDownload,
  onCopyNumber,
  onToggleMenu,
  onEdit,
  onArchiveOrRestore,
  onDelete,
}: DocumentCardProps) {
  const menuTriggerRef = useRef<HTMLDivElement>(null);
  const preset = getPresetMeta(doc.preset_type);
  const hasFile = Boolean(doc.primary_file);
  const isDownloading = downloadingId === doc.id;
  const isCopied = copiedId === doc.id;
  const isLinkCopied = copiedLinkId === doc.id;
  const isCopyingLink = copyingLinkId === doc.id;
  const isSharing = sharingId === doc.id;

  const reminderSummary = !doc.reminder_enabled
    ? "Reminders off"
    : doc.reminder_days_before?.length
    ? `Alerts: ${doc.reminder_days_before
        .slice(0, 3)
        .map((d) => (d === 0 ? "Due" : `${d}d`))
        .join(", ")}`
    : "Alerts enabled";

  const renderMenu = () => (
    <StatusMenuPortal
      isOpen={isMenuOpen}
      onClose={() => onToggleMenu(doc.id)}
      anchorRef={menuTriggerRef}
      theme="amber"
      widthClass="w-48"
      triggerRoundedClass="rounded-full"
    >
      <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#9A6B4C]">
        Document Actions
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMenu(doc.id);
          onOpen(doc);
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#451A03] hover:bg-[#FFF3DC]/80 cursor-pointer text-left transition-colors"
      >
        <Eye className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
        <span>View Details</span>
      </button>

      {doc.can_edit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu(doc.id);
            onEdit(doc);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#78350F] hover:bg-[#FFF3DC]/80 cursor-pointer text-left transition-colors"
        >
          <Edit2 className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
          <span>Edit &amp; Dates</span>
        </button>
      )}

      {doc.can_edit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu(doc.id);
            onArchiveOrRestore(doc);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#78350F] hover:bg-[#FFF3DC]/80 cursor-pointer text-left transition-colors"
        >
          {doc.status === "archived" ? (
            <>
              <RotateCcw className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Restore</span>
            </>
          ) : (
            <>
              <Archive className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
              <span>Archive</span>
            </>
          )}
        </button>
      )}

      {doc.can_edit && (
        <>
          <div className="my-1 border-t border-[#F8DFB1]/80" />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(doc.id);
              onDelete(doc);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/70 cursor-pointer text-left transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span>Delete</span>
          </button>
        </>
      )}
    </StatusMenuPortal>
  );

  // Mobile 2-col & Desktop Grid card with Subscription-style circular DocumentDaysRing
  if (viewMode === "grid") {
    const alertMeta = getAlertTimelineMeta(doc);
    const isExpired = doc.lifecycle.urgency_status === "expired";
    const isLifetime = doc.lifecycle.urgency_status === "lifetime";

    return (
      <div
        onClick={() => onOpen(doc)}
        style={animate ? { animationDelay: `${animationDelayMs}ms` } : undefined}
        className={cn(
          "bg-white rounded-[16px] sm:rounded-[20px] shadow-[0_2px_18px_-4px_rgba(15,23,42,0.07)] border border-amber-100/90 hover:border-orange-200/90 hover:shadow-[0_8px_28px_-6px_rgba(234,88,12,0.12)] transition-all cursor-pointer flex flex-col justify-between group min-w-0",
          animate && "animate-emi-loan-in"
        )}
      >
        {/* Full-Bleed Edge-to-Edge Thumbnail Preview with Floating Preset Pill & More Menu */}
        <div className={cn("relative w-full", thumbnailHeightClassName)}>
          <div className="w-full h-full rounded-t-[15px] sm:rounded-t-[19px] overflow-hidden border-b border-amber-100/70">
            <EncryptedThumbnail
              documentId={doc.id}
              file={doc.primary_file}
              presetType={doc.preset_type}
              title={doc.title}
              isBlurred={isBlurred}
              className="w-full h-full"
            />
          </div>

          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 z-20 pointer-events-none">
            <div className="flex items-center gap-1 min-w-0 pointer-events-auto">
              <span className="h-5 inline-flex items-center px-2 rounded-full bg-[#FFFBEB]/92 backdrop-blur-xs text-[#9A3412] text-[8.5px] sm:text-[9.5px] font-black border border-amber-200/80 shadow-xs truncate leading-none">
                {preset.shortLabel}
              </span>
              {doc.files_count > 1 && (
                <span className="h-5 inline-flex items-center gap-0.5 px-1.5 rounded-full bg-white/92 backdrop-blur-xs text-slate-600 text-[8.5px] sm:text-[9px] font-bold border border-white/80 shadow-xs shrink-0 leading-none">
                  <Paperclip className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                  {doc.files_count}
                </span>
              )}
            </div>

            <div
              ref={menuTriggerRef}
              className="relative flex items-center justify-center shrink-0 pointer-events-auto"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMenu(doc.id);
                }}
                className="tap-target w-7 h-7 rounded-full bg-white/92 hover:bg-white backdrop-blur-xs text-slate-600 hover:text-[#9A3412] border border-white/80 shadow-xs flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Document actions"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
              {renderMenu()}
            </div>
          </div>
        </div>

        {/* Card Body Content */}
        <div className="p-2.5 sm:p-3 flex flex-col justify-between gap-2 sm:gap-2 flex-1 min-w-0">
          {/* Title, Mobile Date / Desktop Masked ID & Circular Days Ring */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
            <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
              <h3 className="text-[12px] sm:text-[14px] font-extrabold text-[#451A03] group-hover:text-[#C2410C] transition-colors truncate leading-tight">
                {doc.title}
              </h3>

              {/* Mobile: Date right under title (replaces masked ID row for compact symmetry) */}
              <span className="sm:hidden inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 leading-tight truncate">
                <Calendar className="w-2.5 h-2.5 text-amber-600/80 shrink-0" />
                <span className="truncate">
                  {doc.lifecycle.target_date
                    ? formatDocumentDate(doc.lifecycle.target_date)
                    : doc.issue_date
                    ? formatDocumentDate(doc.issue_date)
                    : "Lifetime"}
                </span>
              </span>

              {/* Desktop: Masked ID copy button */}
              {doc.document_number_masked && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyNumber(doc);
                  }}
                  className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#78350F] hover:text-[#EA580C] cursor-pointer max-w-full self-start transition-colors leading-tight"
                  title="Copy full ID number"
                >
                  <span className="truncate">{doc.document_number_masked}</span>
                  {isCopied ? (
                    <Check className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-amber-600/80 shrink-0" />
                  )}
                </button>
              )}
            </div>

            <div className="w-7.5 sm:w-8.5 flex items-center justify-center shrink-0">
              <DocumentDaysRing
                doc={doc}
                size="sm"
                className="w-7.5 h-7.5 sm:w-8.5 sm:h-8.5"
              />
            </div>
          </div>

          {/* Desktop Metadata Strip: Expiry Date + Alert Summary */}
          <div className="hidden sm:flex items-center justify-between gap-1.5 text-[10.5px] pt-1.5 border-t border-slate-100/90 min-w-0">
            <span className="inline-flex items-center gap-1 font-bold text-slate-700 min-w-0 truncate">
              <Calendar className="w-3 h-3 text-amber-600/80 shrink-0" />
              <span className="truncate">
                {doc.lifecycle.target_date
                  ? formatDocumentDate(doc.lifecycle.target_date)
                  : doc.issue_date
                  ? formatDocumentDate(doc.issue_date)
                  : "Lifetime"}
              </span>
            </span>

            <span className="inline-flex items-center gap-1 font-semibold text-slate-500 min-w-0 truncate">
              {doc.reminder_enabled && !isLifetime ? (
                <Bell className={cn("w-3 h-3 shrink-0", alertMeta.bellClass)} />
              ) : (
                <BellOff className="w-3 h-3 shrink-0 text-slate-400" />
              )}
              <span className="truncate">
                {isLifetime ? "No expiry alert" : reminderSummary}
              </span>
            </span>
          </div>

          {/* Bottom Footer Row: Desktop Status Pill + Centered Mobile / Right Desktop Action Trio */}
          <div className="flex items-center justify-center sm:justify-between gap-1.5 sm:gap-2">
            <span
              className={cn(
                "hidden sm:inline-flex h-6.5 items-center gap-1 px-2.5 rounded-full border text-[10px] font-semibold truncate max-w-[44%] shrink-0",
                alertMeta.pillClass
              )}
            >
              {isExpired ? (
                <AlertCircle className="w-3 h-3 shrink-0" />
              ) : isLifetime ? (
                <ShieldCheck className="w-3 h-3 shrink-0" />
              ) : (
                <Clock className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">{alertMeta.pillLabel}</span>
            </span>

            <div className="flex items-center sm:justify-end gap-1.5 w-full sm:w-auto sm:shrink-0 min-w-0">
              <button
                type="button"
                disabled={!hasFile || isDownloading}
                onClick={(e) => {
                  e.stopPropagation();
                  onDownload(doc);
                }}
                title="Download document"
                aria-label="Download document"
                className="tap-target-y w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#FFF3EB] hover:bg-[#FFE5D4] border border-orange-200/85 text-[#C2410C] flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 disabled:opacity-45"
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                )}
              </button>

              <button
                type="button"
                disabled={!hasFile || isSharing}
                onClick={(e) => {
                  e.stopPropagation();
                  onShare(doc);
                }}
                title="Share document"
                aria-label="Share document"
                className="tap-target-y w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#FFF3EB] hover:bg-[#FFE5D4] border border-orange-200/85 text-[#C2410C] flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 touch-manipulation disabled:opacity-45"
              >
                {isSharing ? (
                  <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                )}
              </button>

              {onQuickView && (
                <button
                  type="button"
                  disabled={!hasFile || isQuickViewLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickView(doc);
                  }}
                  title="Quick View all pages"
                  aria-label="Quick View document"
                  className="tap-target-y flex-1 sm:flex-none h-9 sm:w-8 sm:h-8 px-3 sm:px-0 rounded-full btn-gradient-amber border border-[#EA580C]/50 text-white flex flex-row sm:flex-col items-center justify-center gap-1.5 sm:gap-0 shrink-0 cursor-pointer transition-all active:scale-95 disabled:opacity-45"
                >
                  {isQuickViewLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 sm:w-3 sm:h-3 stroke-[2.3] shrink-0" />
                      <span className="text-[10px] sm:text-[6px] font-black tracking-wider leading-none sm:mt-px">
                        VIEW
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mobile-optimized & Desktop List Row with Prominent Thumbnail + Dates + Download + Share
  return (
    <div
      onClick={() => onOpen(doc)}
      style={animate ? { animationDelay: `${animationDelayMs}ms` } : undefined}
      className={cn(
        "bg-white rounded-[18px] p-3 sm:p-4 shadow-[0_4px_20px_-4px_rgba(120,53,15,0.08)] border border-[#FCE8B8] hover:border-orange-300 hover:shadow-md transition-all cursor-pointer group",
        animate && "animate-emi-loan-in"
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        {/* Real Thumbnail Preview */}
        <div className="w-20 h-22 sm:w-24 sm:h-24 rounded-[14px] overflow-hidden border border-amber-200/80 shrink-0 shadow-2xs">
          <EncryptedThumbnail
            documentId={doc.id}
            file={doc.primary_file}
            presetType={doc.preset_type}
            title={doc.title}
            isBlurred={isBlurred}
            className="w-full h-full"
            iconClassName="w-6 h-6"
          />
        </div>

        {/* Details & Prominent Dates */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-[#FFF6E2] text-[#9A3412] border border-[#F8DFAC] text-[9.5px] font-black">
                  {preset.shortLabel}
                </span>
                <DocumentStatusBadge lifecycle={doc.lifecycle} compact />
              </div>

              <h3 className="text-[14px] sm:text-[15px] font-black text-[#451A03] group-hover:text-[#C2410C] transition-colors truncate mt-1">
                {doc.title}
              </h3>

              {doc.document_number_masked && (
                <p className="text-[11px] font-mono font-bold text-slate-500 truncate">
                  {doc.document_number_masked}
                </p>
              )}
            </div>

            <div ref={menuTriggerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMenu(doc.id);
                }}
                className="tap-target w-8 h-8 rounded-full hover:bg-amber-50 text-slate-400 hover:text-[#9A3412] flex items-center justify-center cursor-pointer"
                aria-label="More options"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {renderMenu()}
            </div>
          </div>

          {/* Highlighted Expiry & Reminder Strip */}
          <div
            className={cn(
              "rounded-xl border px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10.5px] font-bold",
              getDateHighlightStyle(doc.lifecycle.urgency_status)
            )}
          >
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 shrink-0" />
              <span>
                {doc.lifecycle.target_date
                  ? `${doc.lifecycle.target_date_label}: ${formatDocumentDate(doc.lifecycle.target_date)}`
                  : doc.issue_date
                  ? `Issued: ${formatDocumentDate(doc.issue_date)}`
                  : "Lifetime Document"}
              </span>
            </span>

            <span className="inline-flex items-center gap-1 opacity-85">
              {doc.reminder_enabled ? (
                <Bell className="w-2.5 h-2.5 shrink-0" />
              ) : (
                <BellOff className="w-2.5 h-2.5 shrink-0" />
              )}
              <span>{reminderSummary}</span>
            </span>
          </div>

          {/* Action Row: Copy ID + Download + Share (Mobile & Desktop) */}
          <div className="flex items-center gap-2 pt-0.5 flex-wrap">
            {doc.document_number_masked && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopyNumber(doc);
                }}
                className="h-8 px-2.5 rounded-full bg-slate-50 hover:bg-amber-50 border border-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95"
              >
                {isCopied ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3 text-amber-700" />
                )}
                <span>{isCopied ? "Copied" : "Copy ID"}</span>
              </button>
            )}

            <button
              type="button"
              disabled={!hasFile || isDownloading}
              onClick={(e) => {
                e.stopPropagation();
                onDownload(doc);
              }}
              className="h-8 px-3 rounded-full bg-[#FFF3EB] hover:bg-[#FFE5D4] border border-orange-200/90 text-[#C2410C] text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-45"
            >
              <Download className="w-3 h-3" />
              <span>{isDownloading ? "Saving..." : "Download"}</span>
            </button>

            <button
              type="button"
              disabled={!hasFile}
              onClick={(e) => {
                e.stopPropagation();
                onShare(doc);
              }}
              className="h-8 px-3.5 rounded-full btn-gradient-amber text-white text-[11px] font-extrabold shadow-xs hover:shadow-orange-500/25 inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 touch-manipulation disabled:opacity-45 ml-auto sm:ml-0"
            >
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
