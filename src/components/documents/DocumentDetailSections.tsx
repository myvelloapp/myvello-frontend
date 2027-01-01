"use client";

import React, { useRef, useState } from "react";
import {
  Lock,
  Clock,
  Bell,
  BellOff,
  FileText,
  ShieldCheck,
  AlertCircle,
  User,
  Tag,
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
import { StatusMenuPortal } from "@/components/common/StatusMenuPortal";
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
  const moreMenuRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex items-center justify-between gap-2">
      {/* Left: Mobile Back button + Vault name + Privacy pill */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back to documents"
          title="Back"
          className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)] flex items-center justify-center text-[#451A03] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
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

      {/* Right: View, Download, Share, Edit & More — exact Garage Detail parity */}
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
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-45"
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
          className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-45"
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
            className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation"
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
            aria-label="More document actions"
            aria-expanded={isMoreOpen}
            title="More Actions"
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] flex items-center justify-center text-[#451A03] hover:text-[#EA580C] transition-all cursor-pointer active:scale-95 touch-manipulation",
              isMoreOpen && "bg-[#FFF3DC] border-[#F6D794] text-[#451A03]"
            )}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          <StatusMenuPortal
            isOpen={isMoreOpen}
            onClose={() => setIsMoreOpen(false)}
            anchorRef={moreMenuRef}
            theme="amber"
            widthClass="w-56"
            triggerRoundedClass="rounded-[14px]"
          >
            <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#9A6B4C]">
              Document Actions
            </div>

            <button
              type="button"
              disabled={!hasFile || isCopyingLink}
              onClick={() => {
                setIsMoreOpen(false);
                onCopyLink();
              }}
              className="w-full px-3 py-2 rounded-xl hover:bg-[#FFF3DC]/80 text-[#451A03] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-45"
            >
              {isCopyingLink ? (
                <Loader2 className="w-3.5 h-3.5 text-[#EA580C] animate-spin shrink-0" />
              ) : linkCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Link2 className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              )}
              <span>{linkCopied ? "Link Copied!" : "Copy Secure Link"}</span>
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenRenew();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#FFF3DC]/80 text-[#9A3412] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                  <span>Upload Renewed Copy</span>
                </button>

                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onToggleArchive();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#FFF3DC]/80 text-[#78350F] text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left disabled:opacity-50"
                >
                  {isArchived ? (
                    <>
                      <ArchiveRestore className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Restore Document</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                      <span>Archive Document</span>
                    </>
                  )}
                </button>

                <div className="my-1 border-t border-[#F8DFB1]/80" />

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onDelete();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-rose-100/70 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>Delete Document</span>
                </button>
              </>
            )}
          </StatusMenuPortal>
        </div>
      </div>
    </div>
  );
}

interface DocumentDetailHeroCardProps {
  doc: VaultDocument;
  activeFile: DocumentFileMeta | null;
  isBlurred?: boolean;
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
  isBlurred = false,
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
      ? { label: "Expired", cls: "bg-rose-50/95 text-rose-700 border-rose-200", dot: "bg-rose-500" }
      : urgency_status === "expiring_soon"
      ? { label: "Expiring Soon", cls: "bg-orange-50/95 text-[#C2410C] border-orange-200", dot: "bg-orange-500" }
      : urgency_status === "update_due"
      ? { label: "Update Due", cls: "bg-amber-50/95 text-[#B45309] border-amber-200", dot: "bg-amber-500" }
      : urgency_status === "archived"
      ? { label: "Archived", cls: "bg-slate-100/95 text-slate-600 border-slate-200", dot: "bg-slate-400" }
      : urgency_status === "lifetime"
      ? { label: "Lifetime", cls: "bg-emerald-50/95 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" }
      : { label: "Valid", cls: "bg-emerald-50/95 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" };

  const mobileSpecs = [
    doc.holder_name
      ? {
          key: "holder",
          label: doc.holder_name,
          icon: <User className="w-3 h-3 text-[#EA580C]/75 shrink-0" strokeWidth={2.1} />,
        }
      : null,
    {
      key: "preset",
      label: presetMeta.shortLabel,
      icon: <Tag className="w-3 h-3 text-[#EA580C]/75 shrink-0" strokeWidth={2.1} />,
    },
    doc.reminder_enabled && doc.lifecycle.urgency_status !== "lifetime"
      ? {
          key: "alert",
          label: formatReminderTimeDisplay(doc.reminder_time || "09:00"),
          icon: <Clock className="w-3 h-3 text-[#EA580C]/75 shrink-0" strokeWidth={2.1} />,
        }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; icon: React.ReactNode }>;

  return (
    <div className="bg-white rounded-[24px] border border-[#F8DFB1]/90 shadow-[0_6px_26px_-8px_rgba(120,53,15,0.10)] overflow-hidden sm:overflow-visible p-0 sm:p-5 animate-emi-loan-in">
      {/* ── MOBILE SHOWROOM VAULT CARD (< sm) — Garage Quality Bar in Warm Amber ── */}
      <div className="sm:hidden flex flex-col">
        {/* Edge-to-Edge Warm Amber Vault Stage */}
        <div className="relative w-full h-48 bg-gradient-to-b from-[#FFFDF9] via-[#FFF6E8] to-[#FFECD2]/80 border-b border-amber-100/90 flex items-center justify-center px-6 pt-11 pb-4 overflow-hidden">
          {/* Top Floating Pills (Status Left, Category Right) */}
          <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2 z-10 pointer-events-none">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-[0_1px_4px_rgba(15,23,42,0.04)] shrink-0 whitespace-nowrap",
                statusMeta.cls
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", statusMeta.dot)} />
              <span>{statusMeta.label}</span>
            </span>

            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF3DC]/95 text-[#9A3412] border border-[#F6D794]/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] truncate">
              {DOCUMENT_CATEGORY_LABELS[doc.category]}
            </span>
          </div>

          {/* Centered Elevated Document Preview Card */}
          {onQuickView && activeFile ? (
            <button
              type="button"
              onClick={onQuickView}
              aria-label={`View ${doc.title}`}
              title="Open full-screen viewer"
              className="relative w-44 h-32 rounded-[16px] overflow-hidden border-2 border-white bg-white shadow-[0_12px_28px_-10px_rgba(120,53,15,0.28)] block cursor-pointer transition-transform active:scale-95"
            >
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                isBlurred={isBlurred}
                showPdfTag={false}
                className="w-full h-full"
              />
            </button>
          ) : (
            <div className="relative w-44 h-32 rounded-[16px] overflow-hidden border-2 border-white bg-white shadow-[0_12px_28px_-10px_rgba(120,53,15,0.24)]">
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                isBlurred={isBlurred}
                showPdfTag={false}
                className="w-full h-full"
              />
            </div>
          )}

          {/* Bottom-Right Validity Ring Badge */}
          <div className="absolute bottom-2.5 right-3 z-10 rounded-full bg-white/95 p-0.5 shadow-[0_4px_12px_-4px_rgba(120,53,15,0.22)] border border-amber-100">
            <DocumentDaysRing doc={doc} size="sm" className="w-9 h-9" />
          </div>
        </div>

        {/* Centered Document Info Area */}
        <div className="px-4 pt-3.5 pb-4 flex flex-col items-center text-center">
          <h1 className="text-[18.5px] font-black text-[#451A03] tracking-tight leading-snug line-clamp-2 max-w-full">
            {doc.title}
          </h1>

          {/* Centered Document Number Pill (like Garage's HSRP plate) */}
          {(doc.document_number_masked || doc.document_number) && (
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#FFFBF5] border border-amber-200/85 shadow-2xs text-[11.5px] font-mono font-extrabold text-[#451A03]">
              <span className="tracking-wide">
                {revealNumber
                  ? doc.document_number || doc.document_number_masked
                  : doc.document_number_masked || doc.document_number}
              </span>
              {doc.document_number && (
                <button
                  type="button"
                  onClick={onToggleReveal}
                  aria-label={revealNumber ? "Hide ID number" : "Reveal ID number"}
                  className="text-[#9A6B4C] hover:text-[#EA580C] cursor-pointer transition-colors"
                >
                  {revealNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onCopy("Document Number", doc.document_number || doc.document_number_masked)
                }
                aria-label="Copy ID number"
                className="text-[#9A6B4C] hover:text-[#EA580C] cursor-pointer transition-colors"
              >
                {copiedField === "Document Number" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}

          {/* Hairline-Separated Meta Strip */}
          {mobileSpecs.length > 0 && (
            <div className="w-full mt-3 pt-2.5 border-t border-amber-100/90 flex items-center justify-center flex-wrap gap-y-1.5">
              {mobileSpecs.map((spec, idx) => (
                <React.Fragment key={spec.key}>
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="mx-2.5 h-3 w-px bg-amber-200/90 shrink-0"
                    />
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#78350F] leading-none max-w-[140px]">
                    {spec.icon}
                    <span className="truncate">{spec.label}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── DESKTOP / TABLET HORIZONTAL LAYOUT (sm+) — Preserved Clean ── */}
      <div className="hidden sm:flex items-center gap-5">
        {/* Left: Thumbnail Tile with Docked Status Pill */}
        <div className="relative shrink-0 pb-3 select-none">
          {onQuickView && activeFile ? (
            <button
              type="button"
              onClick={onQuickView}
              aria-label={`View ${doc.title}`}
              title="Open full-screen viewer"
              className="w-[116px] h-[110px] rounded-[16px] overflow-hidden border border-amber-100 shadow-2xs block cursor-pointer transition-transform active:scale-95 hover:scale-[1.02]"
            >
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                isBlurred={isBlurred}
                showPdfTag={false}
                className="w-full h-full"
              />
            </button>
          ) : (
            <div className="w-[116px] h-[110px] rounded-[16px] overflow-hidden border border-amber-100 shadow-2xs">
              <EncryptedThumbnail
                documentId={doc.id}
                file={activeFile}
                presetType={doc.preset_type}
                title={doc.title}
                isBlurred={isBlurred}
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
          <div className="min-w-0 space-y-1">
            <h1 className="text-lg lg:text-xl font-black text-[#451A03] leading-snug break-words">
              {doc.title}
            </h1>

            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-[#9A3412]">{presetMeta.shortLabel}</span>
              <span>•</span>
              <span className="truncate">{DOCUMENT_CATEGORY_LABELS[doc.category]}</span>
              {doc.issuing_authority && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[220px] text-slate-500">
                    {doc.issuing_authority}
                  </span>
                </>
              )}
            </div>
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
          className="flex self-center mr-1 lg:mr-3"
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

  const mobileMiniCards = [
    {
      key: "validity",
      top: isLifetime
        ? "Lifetime"
        : days_until_due !== null
        ? days_until_due < 0
          ? `${Math.abs(days_until_due)}d ago`
          : `${days_until_due}d left`
        : "—",
      title: target_date ? formatDocumentDate(target_date) : isLifetime ? "No Expiry" : "Add Date",
      sub: target_date ? target_date_label : "Validity",
      icon: isExpired ? AlertCircle : isLifetime ? ShieldCheck : Calendar,
      iconBg: isExpired
        ? "bg-rose-50 text-rose-600 border-rose-200/80"
        : "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      valueTone: isExpired ? "text-rose-700" : "text-emerald-700",
    },
    {
      key: "files",
      top: `${activeFilesCount} ${activeFilesCount === 1 ? "File" : "Files"}`,
      title: archivedFilesCount > 0 ? `${archivedFilesCount} archived` : "Encrypted",
      sub: "Vault Storage",
      icon: FileText,
      iconBg: "bg-amber-50 text-[#EA580C] border-amber-200/80",
      valueTone: "text-[#451A03]",
    },
    {
      key: "alerts",
      top:
        !doc.reminder_enabled || isLifetime
          ? "Off"
          : formatReminderTimeDisplay(doc.reminder_time || "09:00"),
      title:
        !doc.reminder_enabled || isLifetime
          ? isLifetime
            ? "Not needed"
            : "Disabled"
          : `${alertDays.length || 1} alert${alertDays.length === 1 ? "" : "s"}`,
      sub: "Reminders",
      icon: doc.reminder_enabled && !isLifetime ? Bell : BellOff,
      iconBg:
        doc.reminder_enabled && !isLifetime
          ? "bg-orange-50 text-[#EA580C] border-orange-200/80"
          : "bg-slate-50 text-slate-400 border-slate-200/80",
      valueTone: doc.reminder_enabled && !isLifetime ? "text-[#9A3412]" : "text-slate-400",
    },
  ];

  return (
    <div className="w-full">
      {/* Mobile: Clean 3-Column Symmetric Grid (Zero Horizontal Clipping — Garage Parity) */}
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        {mobileMiniCards.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.key}
              className="min-w-0 bg-white rounded-[16px] border border-[#F8DFB1]/90 shadow-[0_2px_14px_-4px_rgba(120,53,15,0.07)] px-2 py-2.5 flex flex-col items-center text-center gap-1 select-none"
            >
              <div
                className={cn(
                  "w-8 h-8 rounded-full border flex items-center justify-center shrink-0",
                  m.iconBg
                )}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <p className={cn("text-[11px] font-black leading-tight truncate w-full mt-0.5 tabular-nums", m.valueTone)}>
                {m.top}
              </p>
              <p className="text-[10px] font-bold text-[#451A03] leading-tight truncate w-full">
                {m.title}
              </p>
              <p className="text-[9px] font-semibold text-[#9A6B4C]/85 leading-tight truncate w-full">
                {m.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tablet / Desktop: 4-Column Rich KPI Row */}
      <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={c.key}
              style={{ animationDelay: `${80 + idx * 65}ms` }}
              className="min-w-0 bg-white/95 backdrop-blur-xs rounded-[18px] px-4 py-3 xl:px-3.5 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] border border-amber-100/90 transition-all duration-200 hover:shadow-md hover:border-orange-200/90 flex items-center gap-2.5 select-none animate-emi-stat-in"
            >
              <div
                className={cn(
                  "w-9 h-9 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0",
                  c.iconBg
                )}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    suppressHydrationWarning
                    className="text-[15px] font-black text-[#451A03] tracking-tight truncate leading-tight tabular-nums"
                  >
                    {c.value}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-600 block truncate leading-tight mt-0.5">
                  {c.label}
                </span>
                <span className="text-[10px] font-medium text-slate-400 block truncate leading-snug mt-0.5">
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
