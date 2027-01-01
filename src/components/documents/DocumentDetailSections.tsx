"use client";

import React, { useState } from "react";
import {
  Lock,
  Clock,
  Bell,
  BellOff,
  FileText,
  ShieldCheck,
  AlertCircle,
  User,
} from "lucide-react";
import {
  ChevronLeft,
  Pencil,
  MoreHorizontal,
  Download,
  Share2,
  Link2,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Trash2,
  Users,
  Calendar,
  Eye,
  EyeOff,
  Copy,
  Check,
  Loader2,
} from "@/components/icons/SolarIcons";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import { DocumentDaysRing } from "@/components/documents/DocumentDaysRing";
import {
  DOCUMENT_CATEGORY_LABELS,
  formatDocumentDate,
  getPresetMeta,
} from "@/lib/documents/presets";
import { formatReminderTimeDisplay } from "@/lib/reminderTimes";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { cn } from "@/lib/utils";

interface DocumentDetailTopBarProps {
  vaultLabel: string;
  isFamilyShared: boolean;
  canEdit: boolean;
  isArchived: boolean;
  hasFile: boolean;
  isDownloading: boolean;
  isCopyingLink: boolean;
  linkCopied: boolean;
  isSharing: boolean;
  isArchiving: boolean;
  onBack: () => void;
  onQuickView?: () => void;
  onEdit: () => void;
  onDownload: () => void;
  onCopyLink: () => void;
  onShare: () => void;
  onOpenRenew: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

/**
 * Minimalist detail top bar matching EmiDetailTopBar in the Documents amber theme.
 * Desktop shows Download, Copy Link, Share, Edit & More as matching rounded-square icon buttons.
 * Mobile keeps Share, Edit & More cleanly in the bar (with Download & Copy Link inside More).
 */
export function DocumentDetailTopBar({
  vaultLabel,
  isFamilyShared,
  canEdit,
  isArchived,
  hasFile,
  isDownloading,
  isCopyingLink,
  linkCopied,
  isSharing,
  isArchiving,
  onBack,
  onQuickView,
  onEdit,
  onDownload,
  onCopyLink,
  onShare,
  onOpenRenew,
  onToggleArchive,
  onDelete,
}: DocumentDetailTopBarProps) {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  return (
    <div className="flex items-center justify-between gap-3">
      {/* Left: Mobile Back button + Vault name + Privacy pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back to documents"
          title="Back"
          className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-amber-100/90 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[15px] sm:text-lg lg:text-[24px] font-black tracking-tight text-[#451A03] truncate">
            {vaultLabel}
          </span>
          <span
            className={cn(
              "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
              isFamilyShared
                ? "bg-amber-50/90 text-[#9A3412] border-amber-200/80"
                : "bg-white/85 text-slate-600 border-slate-200/80"
            )}
          >
            {isFamilyShared ? (
              <Users className="w-3 h-3 text-[#EA580C]" />
            ) : (
              <Lock className="w-3 h-3 text-slate-400" />
            )}
            <span>{isFamilyShared ? "Shared Group" : "Private"}</span>
          </span>
        </div>
      </div>

      {/* Right: View, Download, Share, Edit & More — all matching rounded-square style */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {onQuickView && (
          <button
            type="button"
            disabled={!hasFile}
            onClick={onQuickView}
            aria-label="Quick View all pages"
            title="Quick View all pages"
            className="w-10 h-10 rounded-[14px] bg-[#EA580C] hover:bg-[#C2410C] border border-[#EA580C] shadow-[0_4px_14px_-4px_rgba(234,88,12,0.45)] flex flex-col items-center justify-center gap-0.5 text-white transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-45"
          >
            <Eye className="w-4 h-4 stroke-[2.2]" />
            <span className="text-[7px] font-black tracking-wider leading-none">VIEW</span>
          </button>
        )}

        <button
          type="button"
          disabled={!hasFile || isDownloading}
          onClick={onDownload}
          aria-label="Download document"
          title="Download File"
          className="hidden sm:flex w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-amber-100/90 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-45"
        >
          {isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
          ) : (
            <Download className="w-4 h-4 stroke-[2.1]" />
          )}
        </button>

        <button
          type="button"
          disabled={!hasFile || isSharing}
          onClick={onShare}
          aria-label="Share document"
          title="Share Document"
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-amber-100/90 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-45"
        >
          {isSharing ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
          ) : (
            <Share2 className="w-4 h-4 stroke-[2.1]" />
          )}
        </button>

        {canEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit document details"
            title="Edit Document"
            className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-amber-100/90 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation"
          >
            <Pencil className="w-4 h-4 stroke-[2.1]" />
          </button>
        )}

        <div className="relative inline-block text-left">
          <button
            type="button"
            onClick={() => setIsMoreOpen((prev) => !prev)}
            aria-label="More document actions"
            aria-expanded={isMoreOpen}
            title="More Actions"
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-amber-100/90 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] transition-all cursor-pointer active:scale-95 touch-manipulation",
              isMoreOpen && "ring-2 ring-orange-500/20 border-orange-300 text-[#EA580C]"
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
              <div className="absolute right-0 top-full mt-2 z-50 w-56 bg-white rounded-[18px] shadow-[0_16px_40px_-8px_rgba(15,23,42,0.18)] border border-amber-100/90 p-1.5 text-left space-y-0.5 animate-fade-in">
                <button
                  type="button"
                  disabled={!hasFile || isDownloading}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onDownload();
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl hover:bg-amber-50 text-[#451A03] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-45"
                >
                  <Download className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span>{isDownloading ? "Downloading..." : "Download File"}</span>
                </button>

                <button
                  type="button"
                  disabled={!hasFile}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onCopyLink();
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl hover:bg-amber-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-45"
                >
                  <Link2 className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Copy Secure Link</span>
                </button>

                <button
                  type="button"
                  disabled={!hasFile}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onShare();
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl hover:bg-amber-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-45"
                >
                  <Share2 className="w-4 h-4 text-[#C2410C] shrink-0" />
                  <span>Share Document</span>
                </button>

                {canEdit && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onOpenRenew();
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-amber-50 text-[#9A3412] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                    >
                      <RefreshCw className="w-4 h-4 text-[#EA580C] shrink-0" />
                      <span>Upload Renewed Copy</span>
                    </button>

                    <button
                      type="button"
                      disabled={isArchiving}
                      onClick={() => {
                        setIsMoreOpen(false);
                        onToggleArchive();
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                    >
                      {isArchived ? (
                        <>
                          <ArchiveRestore className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Restore Document</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-4 h-4 text-slate-500 shrink-0" />
                          <span>Archive Document</span>
                        </>
                      )}
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onDelete();
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>Delete Document</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface DocumentDetailHeroCardProps {
  doc: VaultDocument;
  activeFile: DocumentFileMeta | null;
  revealNumber: boolean;
  copiedField: string | null;
  onToggleReveal: () => void;
  onCopy: (label: string, val?: string | null) => void;
  onQuickView?: () => void;
}

/**
 * Top summary hero card mirroring EmiDetailHeroCard with docked status pill,
 * ID reveal/copy controls, and large balanced DocumentDaysRing.
 */
export function DocumentDetailHeroCard({
  doc,
  activeFile,
  revealNumber,
  copiedField,
  onToggleReveal,
  onCopy,
  onQuickView,
}: DocumentDetailHeroCardProps) {
  const presetMeta = getPresetMeta(doc.preset_type);
  const { urgency_status } = doc.lifecycle;

  const statusMeta =
    urgency_status === "expired"
      ? { label: "Expired", cls: "bg-rose-50 text-rose-700 border-rose-200" }
      : urgency_status === "expiring_soon"
      ? { label: "Expiring Soon", cls: "bg-orange-50 text-[#C2410C] border-orange-200" }
      : urgency_status === "update_due"
      ? { label: "Update Due", cls: "bg-amber-50 text-[#B45309] border-amber-200" }
      : urgency_status === "archived"
      ? { label: "Archived", cls: "bg-slate-100 text-slate-600 border-slate-200" }
      : urgency_status === "lifetime"
      ? { label: "Lifetime", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : { label: "Valid", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <div className="bg-white rounded-[22px] border border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)] p-3.5 sm:p-5 animate-emi-loan-in">
      <div className="flex items-start sm:items-center gap-3.5 sm:gap-5">
        {/* Left: Thumbnail Tile with Docked Status Pill */}
        <div className="relative shrink-0 pb-3 select-none">
          {onQuickView && activeFile ? (
            <button
              type="button"
              onClick={onQuickView}
              aria-label={`View ${doc.title}`}
              title="Open full-screen viewer"
              className="w-[88px] h-[88px] sm:w-[116px] sm:h-[110px] rounded-[16px] overflow-hidden border border-amber-100 shadow-2xs block cursor-pointer transition-transform active:scale-95 hover:scale-[1.02]"
            >
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                showPdfTag={false}
                className="w-full h-full"
              />
            </button>
          ) : (
            <div className="w-[88px] h-[88px] sm:w-[116px] sm:h-[110px] rounded-[16px] overflow-hidden border border-amber-100 shadow-2xs">
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                showPdfTag={false}
                className="w-full h-full"
              />
            </div>
          )}

          <span
            className={cn(
              "absolute bottom-0 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-2xs whitespace-nowrap",
              statusMeta.cls
            )}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Right: Document Identity, Meta Pills & Quick Action Trio */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-[15px] sm:text-lg lg:text-xl font-black text-[#451A03] leading-snug break-words">
                {doc.title}
              </h1>

              <div className="text-[11px] sm:text-xs font-medium text-slate-400 flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-[#9A3412]">{presetMeta.shortLabel}</span>
                <span>•</span>
                <span className="truncate">{DOCUMENT_CATEGORY_LABELS[doc.category]}</span>
                {doc.issuing_authority && (
                  <>
                    <span className="hidden sm:inline">•</span>
                    <span className="hidden sm:inline truncate max-w-[200px] text-slate-500">
                      {doc.issuing_authority}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Mobile: compact prominent ring top-right */}
            <DocumentDaysRing
              doc={doc}
              size="md"
              className="sm:hidden w-11 h-11 shrink-0"
            />
          </div>

          {/* Info Pills Row: Holder + Masked/Revealed ID + Alert Time */}
          <div className="flex flex-wrap items-center gap-1.5">
            {doc.holder_name && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-amber-50/75 text-[#78350F] border border-amber-200/75 max-w-full truncate">
                <User className="w-3 h-3 text-[#EA580C] shrink-0" />
                <span className="truncate">{doc.holder_name}</span>
              </span>
            )}

            {(doc.document_number_masked || doc.document_number) && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-700 border border-slate-200/80">
                <span>
                  {revealNumber
                    ? doc.document_number || doc.document_number_masked
                    : doc.document_number_masked || doc.document_number}
                </span>
                {doc.document_number && (
                  <button
                    type="button"
                    onClick={onToggleReveal}
                    aria-label={revealNumber ? "Hide ID number" : "Reveal ID number"}
                    className="text-slate-400 hover:text-[#EA580C] cursor-pointer transition-colors"
                  >
                    {revealNumber ? (
                      <EyeOff className="w-3 h-3" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onCopy("Document Number", doc.document_number || doc.document_number_masked)}
                  aria-label="Copy ID number"
                  className="text-slate-400 hover:text-[#EA580C] cursor-pointer transition-colors"
                >
                  {copiedField === "Document Number" ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </span>
            )}

            {doc.reminder_enabled && doc.lifecycle.urgency_status !== "lifetime" ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-600 border border-slate-200/80">
                <Clock className="w-3 h-3 text-[#EA580C] shrink-0" />
                <span>
                  Alert: {formatReminderTimeDisplay(doc.reminder_time || "09:00")}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full bg-slate-50 text-slate-400 border border-slate-200/80">
                <BellOff className="w-3 h-3 shrink-0" />
                <span>{doc.lifecycle.urgency_status === "lifetime" ? "No Expiry" : "Alerts Off"}</span>
              </span>
            )}
          </div>
        </div>

        {/* Desktop: large balanced countdown ring matching hero card height */}
        <DocumentDaysRing
          doc={doc}
          size="lg"
          className="hidden sm:flex self-center mr-1 lg:mr-3"
        />
      </div>
    </div>
  );
}

interface DocumentKpiCardsRowProps {
  doc: VaultDocument;
  activeFilesCount: number;
  archivedFilesCount: number;
}

/**
 * Swipeable horizontal KPI strip on mobile/tablet and 4-column grid on desktop,
 * matching LoanKpiCardsRow structure in the Documents amber palette.
 */
export function DocumentKpiCardsRow({
  doc,
  activeFilesCount,
  archivedFilesCount,
}: DocumentKpiCardsRowProps) {
  const { target_date, target_date_label, days_until_due, urgency_status } = doc.lifecycle;
  const isExpired = urgency_status === "expired";
  const isLifetime = urgency_status === "lifetime";

  const alertDays = doc.reminder_enabled
    ? Array.from(new Set(doc.reminder_days_before || [])).sort((a, b) => b - a)
    : [];

  const cards = [
    {
      key: "target-date",
      value: target_date ? formatDocumentDate(target_date) : isLifetime ? "Lifetime" : "—",
      label: target_date ? target_date_label : "Validity",
      sub: doc.issue_date ? `Issued ${formatDocumentDate(doc.issue_date)}` : "No issue date",
      icon: Calendar,
      iconBg: "bg-sky-50 text-sky-600 border border-sky-100",
    },
    {
      key: "days-left",
      value: isLifetime
        ? "Safe"
        : days_until_due !== null
        ? days_until_due < 0
          ? `${Math.abs(days_until_due)}d ago`
          : `${days_until_due}d`
        : "—",
      label: isExpired ? "Expired" : isLifetime ? "No Expiry" : "Days Remaining",
      sub: doc.issuing_authority || getPresetMeta(doc.preset_type).defaultIssuingAuthority,
      icon: isExpired ? AlertCircle : isLifetime ? ShieldCheck : Clock,
      iconBg: isExpired
        ? "bg-rose-50 text-rose-500 border border-rose-100"
        : "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
    },
    {
      key: "files",
      value: String(activeFilesCount),
      label: activeFilesCount === 1 ? "Stored File" : "Stored Files",
      sub:
        archivedFilesCount > 0
          ? `${archivedFilesCount} older version${archivedFilesCount === 1 ? "" : "s"}`
          : "Encrypted in Vault",
      icon: FileText,
      iconBg: "bg-amber-50 text-amber-600 border border-amber-100",
    },
    {
      key: "alerts",
      value: !doc.reminder_enabled || isLifetime ? "Off" : `${alertDays.length}`,
      label: !doc.reminder_enabled || isLifetime ? "Alerts" : "Alert Checkpoints",
      sub:
        !doc.reminder_enabled || isLifetime
          ? isLifetime
            ? "Not required"
            : "Reminders disabled"
          : alertDays.length > 0
          ? alertDays.slice(0, 3).map((d) => (d === 0 ? "Due" : `${d}d`)).join(", ")
          : "On due date",
      icon: doc.reminder_enabled && !isLifetime ? Bell : BellOff,
      iconBg:
        doc.reminder_enabled && !isLifetime
          ? "bg-orange-50 text-[#EA580C] border border-orange-100"
          : "bg-slate-50 text-slate-400 border border-slate-200/80",
    },
  ];

  return (
    <div className="w-full">
      <div className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar gap-2.5 py-1.5 -my-1.5 -mx-3.5 px-3.5 scroll-px-3.5 lg:mx-0 lg:px-0 xl:py-0 xl:my-0 xl:grid xl:grid-cols-4 xl:gap-3 xl:overflow-visible">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={c.key}
              style={{ animationDelay: `${80 + idx * 65}ms` }}
              className="shrink-0 w-auto min-w-[218px] sm:min-w-[234px] max-w-[300px] snap-start last:snap-end xl:min-w-0 xl:max-w-none xl:w-auto xl:shrink bg-white/95 backdrop-blur-xs rounded-[16px] px-3.5 py-2.5 sm:px-4 sm:py-3 xl:px-3 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] border border-amber-100/90 transition-all duration-200 hover:shadow-md hover:border-orange-200/90 flex items-center gap-2.5 select-none animate-emi-stat-in"
            >
              <div
                className={cn(
                  "w-8 h-8 sm:w-9 sm:h-9 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0",
                  c.iconBg
                )}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    suppressHydrationWarning
                    className="text-[14px] sm:text-[15px] font-black text-[#451A03] tracking-tight whitespace-nowrap xl:truncate leading-tight tabular-nums"
                  >
                    {c.value}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-600 block whitespace-nowrap xl:truncate leading-tight mt-0.5">
                  {c.label}
                </span>
                <span className="text-[10.5px] xl:text-[10px] font-medium text-slate-400 block whitespace-nowrap xl:truncate leading-snug mt-0.5">
                  {c.sub}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
