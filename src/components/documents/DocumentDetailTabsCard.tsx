"use client";

import React, { useState } from "react";
import {
  FileText,
  Clock,
  XCircle,
} from "lucide-react";
import {
  ExternalLink,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  Link2,
  Download,
  Share2,
  Upload,
  Calendar,
  Loader2,
  ChevronDown,
} from "@/components/icons/SolarIcons";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import {
  DOCUMENT_CATEGORY_LABELS,
  formatDocumentDate,
  formatFileSize,
  getPresetMeta,
} from "@/lib/documents/presets";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderDaysSummary,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

type DocumentDetailTab = "papers" | "details" | "history";

interface DocumentDetailTabsCardProps {
  doc: VaultDocument;
  heroCoverFile: DocumentFileMeta | null;
  currentFiles: DocumentFileMeta[];
  archivedFiles: DocumentFileMeta[];
  isBlurred?: boolean;
  revealNumber: boolean;
  copiedField: string | null;
  isUploading?: boolean;
  onSelectFile: (fileId: number) => void;
  onToggleReveal: () => void;
  onCopy: (label: string, val?: string | null) => void;
  onDownload: () => void;
  onDownloadFile?: (file: DocumentFileMeta) => void;
  onShare: () => void;
  onOpenManage: () => void;
  onOpenRenew: () => void;
  onRevokeShareLink: (shareId: number) => void;
  onOpenQuickView?: (fileId?: number | null, isArchived?: boolean) => void;
}

function getDocumentFileLabel(
  file: DocumentFileMeta,
  idx: number,
  group: DocumentFileMeta[]
): string {
  const total = group.length;
  const sameRole = group.filter((f) => f.file_role === file.file_role);
  const roleIdx = sameRole.findIndex((f) => f.id === file.id);

  switch (file.file_role) {
    case "front":
      return sameRole.length > 1 ? `Front ${roleIdx + 1}` : "Front";
    case "back":
      return sameRole.length > 1 ? `Back ${roleIdx + 1}` : "Back";
    case "primary":
      if (sameRole.length > 1) return `Page ${roleIdx + 1}`;
      return total > 1 ? "Main" : "Main Copy";
    case "supporting":
      return sameRole.length > 1 ? `Attachment ${roleIdx + 1}` : "Attachment";
    default:
      return total > 1 ? `Page ${idx + 1}` : "Main Copy";
  }
}

/**
 * Unified 2-tab card matching My Garage's Vehicle Papers / Specs & Alerts uniformity
 * in the Documents Vault warm amber palette:
 * - Tab 1: Document Papers (Garage-style paper card + individual page rows + version history)
 * - Tab 2: Details (2-column specifications + official portal + share history)
 * - Contextual Docked Renewal Footer when expired / expiring soon / update due
 */
export function DocumentDetailTabsCard({
  doc,
  heroCoverFile,
  currentFiles,
  archivedFiles,
  isBlurred = false,
  revealNumber,
  copiedField,
  isUploading = false,
  onSelectFile,
  onToggleReveal,
  onCopy,
  onDownload,
  onDownloadFile,
  onShare,
  onOpenManage,
  onOpenRenew,
  onRevokeShareLink,
  onOpenQuickView,
}: DocumentDetailTabsCardProps) {
  const [activeTab, setActiveTab] = useState<DocumentDetailTab>("papers");
  const [isPreviousOpen, setIsPreviousOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const presetMeta = getPresetMeta(doc.preset_type);
  const shareLogs = doc.share_logs || [];
  const fileCount = currentFiles.length;
  const coverFile = heroCoverFile || currentFiles[0] || null;

  const urgency = doc.lifecycle?.urgency_status;
  const isExpired = urgency === "expired";
  const isExpiringSoon = urgency === "expiring_soon" || urgency === "update_due";
  const isLifetime = urgency === "lifetime";
  const isArchived = urgency === "archived" || doc.status === "archived";
  const showDockedRenewal = Boolean(doc.can_edit && (isExpired || isExpiringSoon));
  const targetDateFormatted = doc.lifecycle?.target_date
    ? formatDocumentDate(doc.lifecycle.target_date)
    : null;

  const paperTitle =
    doc.preset_type && doc.preset_type !== "custom" ? presetMeta.label : doc.title;

  const paperBadge =
    fileCount === 0
      ? {
          text: "Missing",
          cls: "bg-amber-50/90 text-amber-800 border-amber-200/85",
          dot: "bg-amber-500",
        }
      : isExpired
      ? {
          text: "Expired",
          cls: "bg-rose-100/90 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
        }
      : isExpiringSoon
      ? {
          text: urgency === "update_due" ? "Update Due" : "Soon",
          cls: "bg-amber-50 text-amber-800 border-amber-200",
          dot: "bg-amber-500",
        }
      : isArchived
      ? {
          text: "Archived",
          cls: "bg-slate-100 text-slate-600 border-slate-200",
          dot: "bg-slate-400",
        }
      : isLifetime
      ? {
          text: "Lifetime",
          cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
        }
      : {
          text: "Valid",
          cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
        };

  const paperSubtitleTone =
    fileCount === 0
      ? "text-[#9A6B4C]"
      : isExpired
      ? "text-rose-600 font-bold"
      : isExpiringSoon
      ? "text-[#C2410C] font-bold"
      : "text-emerald-700 font-bold";

  const paperSubtitleText = (() => {
    if (fileCount === 0) return "No file uploaded yet";
    const filesSuffix = fileCount > 1 ? ` • ${fileCount} files` : "";
    if (targetDateFormatted) {
      if (isExpired) return `Expired on ${targetDateFormatted}${filesSuffix}`;
      if (urgency === "update_due") return `Update due ${targetDateFormatted}${filesSuffix}`;
      return `Valid till ${targetDateFormatted}${filesSuffix}`;
    }
    if (isLifetime) return `Lifetime validity${filesSuffix}`;
    return `Encrypted in Vault${filesSuffix}`;
  })();

  const coreSpecFields: Array<{
    key: string;
    label: string;
    displayValue: string;
    copyValue: string;
    mono?: boolean;
  }> = [
    {
      key: "doc-type",
      label: "Document Type",
      displayValue: presetMeta.label,
      copyValue: presetMeta.label,
    },
    {
      key: "category",
      label: "Category",
      displayValue: DOCUMENT_CATEGORY_LABELS[doc.category],
      copyValue: DOCUMENT_CATEGORY_LABELS[doc.category],
    },
    ...(doc.holder_name
      ? [
          {
            key: "holder",
            label: "Holder Name",
            displayValue: doc.holder_name,
            copyValue: doc.holder_name,
          },
        ]
      : []),
    ...(doc.issuing_authority
      ? [
          {
            key: "authority",
            label: "Issuing Authority",
            displayValue: doc.issuing_authority,
            copyValue: doc.issuing_authority,
          },
        ]
      : []),
    ...(doc.document_number_masked || doc.document_number
      ? [
          {
            key: "doc-number",
            label: presetMeta.numberLabel || "Document Number",
            displayValue: revealNumber
              ? doc.document_number || doc.document_number_masked || ""
              : doc.document_number_masked || doc.document_number || "",
            copyValue: doc.document_number || doc.document_number_masked || "",
            mono: true,
          },
        ]
      : []),
    ...(doc.issue_date
      ? [
          {
            key: "issue-date",
            label: presetMeta.issueDateLabel,
            displayValue: formatDocumentDate(doc.issue_date),
            copyValue: formatDocumentDate(doc.issue_date),
          },
        ]
      : []),
    ...(doc.expiry_date
      ? [
          {
            key: "expiry-date",
            label: presetMeta.expiryDateLabel,
            displayValue: formatDocumentDate(doc.expiry_date),
            copyValue: formatDocumentDate(doc.expiry_date),
          },
        ]
      : []),
    ...(doc.next_renewal_date
      ? [
          {
            key: "renewal-date",
            label: presetMeta.renewalDateLabel,
            displayValue: formatDocumentDate(doc.next_renewal_date),
            copyValue: formatDocumentDate(doc.next_renewal_date),
          },
        ]
      : []),
    {
      key: "vault",
      label: "Vault & Privacy",
      displayValue:
        doc.ownership_type === "family_shared"
          ? `Shared Group${doc.family?.name ? ` (${doc.family.name})` : ""}`
          : "Personal Vault (AES-256)",
      copyValue:
        doc.ownership_type === "family_shared"
          ? `Shared Group${doc.family?.name ? ` (${doc.family.name})` : ""}`
          : "Personal Vault (AES-256 Encrypted)",
    },
  ];

  const extraMetadataFields = (doc.metadata || []).filter(
    (mf) => Boolean(mf?.label && mf?.value)
  );
  const customDates = (doc.custom_dates || []).filter(
    (cd) => Boolean(cd?.label && cd?.date)
  );

  const normalizedDocTime = normalizeReminderTime(doc.reminder_time);
  const isCustomReminderTime = Boolean(
    normalizedDocTime && normalizedDocTime !== DEFAULT_REMINDER_TIME
  );
  const effectiveReminderTime = normalizedDocTime || DEFAULT_REMINDER_TIME;
  const isRemindersOn = Boolean(doc.reminder_enabled && !isLifetime);
  const reminderDaysSummary = formatReminderDaysSummary(doc.reminder_days_before);

  return (
    <div className="w-full bg-white rounded-[24px] border border-[#F8DFB1]/90 shadow-[0_6px_26px_-8px_rgba(120,53,15,0.09)] overflow-hidden">
      {/* Unified Pill Tab Bar (Exact My Garage Uniformity) */}
      <ScrollFadeRow
        fadeSize={36}
        edgeShadowColor="rgba(255, 255, 255, 0.96)"
        className="border-b border-amber-100/80"
        scrollClassName="px-3.5 sm:px-6 pt-3.5 pb-3"
      >
        <div role="tablist" aria-label="Document details tabs" className="inline-flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "papers"}
            onClick={() => setActiveTab("papers")}
            className={cn(
              "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
              activeTab === "papers"
                ? "bg-[#FFF3DC] text-[#451A03] border-[#F6D794] font-extrabold shadow-2xs"
                : "bg-transparent border-transparent text-[#9A6B4C] hover:text-[#451A03] hover:bg-amber-50/50 font-semibold"
            )}
          >
            <span>Document Papers</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[17px] text-center tabular-nums",
                activeTab === "papers"
                  ? "bg-[#EA580C] text-white"
                  : "bg-[#FFF3DC]/85 text-[#9A6B4C]"
              )}
            >
              {fileCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "details"}
            onClick={() => setActiveTab("details")}
            className={cn(
              "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
              activeTab === "details"
                ? "bg-[#FFF3DC] text-[#451A03] border-[#F6D794] font-extrabold shadow-2xs"
                : "bg-transparent border-transparent text-[#9A6B4C] hover:text-[#451A03] hover:bg-amber-50/50 font-semibold"
            )}
          >
            <span>Details</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => setActiveTab("history")}
            className={cn(
              "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
              activeTab === "history"
                ? "bg-[#FFF3DC] text-[#451A03] border-[#F6D794] font-extrabold shadow-2xs"
                : "bg-transparent border-transparent text-[#9A6B4C] hover:text-[#451A03] hover:bg-amber-50/50 font-semibold"
            )}
          >
            <span>Share History</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[17px] text-center tabular-nums",
                activeTab === "history"
                  ? "bg-[#EA580C] text-white"
                  : "bg-[#FFF3DC]/85 text-[#9A6B4C]"
              )}
            >
              {shareLogs.length}
            </span>
          </button>
        </div>
      </ScrollFadeRow>

      {/* TAB 1: DOCUMENT PAPERS (My Garage Paper Card Uniformity) */}
      {activeTab === "papers" && (
        <div className="w-full p-3.5 sm:p-6 space-y-4 animate-fade-in">
          {isUploading && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#FFF3DC] border border-[#F6D794] flex items-center gap-2 text-[11px] font-bold text-[#9A3412]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
              <span>Scanning &amp; encrypting document...</span>
            </div>
          )}

          {/* Primary Document Paper Card */}
          <div
            className={cn(
              "rounded-[20px] border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-all",
              fileCount > 0
                ? isExpired
                  ? "bg-rose-50/35 border-rose-200/90 shadow-[0_2px_14px_-4px_rgba(225,29,72,0.10)]"
                  : "bg-white border-[#F8DFB1]/90 shadow-[0_2px_16px_-6px_rgba(120,53,15,0.08)]"
                : "bg-[#FFFBF5]/80 border-dashed border-[#F3D5A5]"
            )}
          >
            {/* Header Row: Real Thumbnail (+ count badge) + Title/Validity + Status Pill */}
            <div className="flex items-start gap-2.5">
              {fileCount > 0 && coverFile ? (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenQuickView?.(coverFile.id, false)}
                    aria-label={`View ${paperTitle}`}
                    className="w-11 h-11 rounded-[14px] overflow-hidden border border-[#F6D794] bg-white shadow-2xs block cursor-pointer transition-transform active:scale-95"
                  >
                    <EncryptedThumbnail
                      documentId={doc.id}
                      file={coverFile}
                      presetType={doc.preset_type}
                      title={paperTitle}
                      isBlurred={isBlurred}
                      showPdfTag={false}
                      className="w-full h-full"
                    />
                  </button>
                  {fileCount > 1 && (
                    <span
                      title={`${fileCount} files attached`}
                      className="pointer-events-none absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[9px] font-black flex items-center justify-center border-[1.5px] border-white shadow-xs tabular-nums"
                    >
                      {fileCount}
                    </span>
                  )}
                </div>
              ) : (
                <div className="w-11 h-11 rounded-[14px] border border-[#F6D794] bg-white text-[#EA580C]/80 flex items-center justify-center shrink-0">
                  <FileText className="w-4.5 h-4.5" strokeWidth={2} />
                </div>
              )}

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] sm:text-[13px] font-black text-[#451A03] truncate leading-snug">
                    {paperTitle}
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0",
                      paperBadge.cls
                    )}
                  >
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", paperBadge.dot)} />
                    <span>{paperBadge.text}</span>
                  </span>
                </div>
                <p className={cn("text-[10.5px] mt-0.5 truncate", paperSubtitleTone)}>
                  {paperSubtitleText}
                </p>
              </div>
            </div>

            {/* Hairline-Separated Garage-Style Action Row */}
            <div
              className={cn(
                "flex items-center gap-1.5 pt-2.5 border-t",
                fileCount > 0
                  ? isExpired
                    ? "border-rose-200/70"
                    : "border-amber-100/85"
                  : "border-[#F6DFBC]/80"
              )}
            >
              {fileCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenQuickView?.(coverFile?.id ?? currentFiles[0]?.id, false)}
                    className="flex-1 h-8.5 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {fileCount > 1 ? `View Papers (${fileCount})` : "View Paper"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onDownload}
                    title="Download"
                    aria-label="Download"
                    className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {doc.can_edit && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={onOpenManage}
                      title="Add more pages / Replace"
                      aria-label="Manage or add pages"
                      className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#9A3412] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0 disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              ) : (
                doc.can_edit && (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={onOpenManage}
                    className="flex-1 h-8.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F6D794] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98] disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Paper</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Attached Pages List (Always shown when active files exist so newly uploaded / renewed files are clearly listed) */}
          {currentFiles.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-amber-100/80">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[10px] font-black uppercase tracking-wider text-[#9A6B4C]">
                    Attached Pages
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFF3DC] text-[#9A3412] text-[9.5px] font-extrabold leading-none tabular-nums">
                    {currentFiles.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentFiles.map((f, idx) => {
                  const roleLabel = getDocumentFileLabel(f, idx, currentFiles);
                  return (
                    <div
                      key={f.id}
                      onClick={() => {
                        onSelectFile(f.id);
                        onOpenQuickView?.(f.id, false);
                      }}
                      className="p-2.5 rounded-[16px] border border-[#F8DFB1]/90 bg-[#FFFBF5]/85 hover:bg-[#FFF6E8]/90 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl overflow-hidden border border-[#F6D794] bg-white shrink-0">
                          <EncryptedThumbnail
                            documentId={doc.id}
                            file={f}
                            presetType={doc.preset_type}
                            title={roleLabel}
                            isBlurred={isBlurred}
                            showPdfTag={false}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[11.5px] font-extrabold text-[#451A03] truncate leading-tight">
                              {roleLabel}
                            </p>
                            {f.version_number && f.version_number > 1 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#FFF3DC] text-[#9A3412] border border-[#F6D794] text-[8.5px] font-extrabold leading-none shrink-0">
                                v{f.version_number}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-semibold text-[#9A6B4C] truncate mt-0.5 tabular-nums">
                            {formatFileSize(f.file_size_bytes)}
                            {f.created_at ? ` • ${formatDocumentDate(f.created_at)}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectFile(f.id);
                            onOpenQuickView?.(f.id, false);
                          }}
                          title={`View ${roleLabel}`}
                          aria-label={`View ${roleLabel}`}
                          className="w-7.5 h-7.5 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] text-[#9A3412] flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onDownloadFile) {
                              onDownloadFile(f);
                            } else {
                              onDownload();
                            }
                          }}
                          title={`Download ${roleLabel}`}
                          aria-label={`Download ${roleLabel}`}
                          className="w-7.5 h-7.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Archived Renewal Versions Accordion (Collapsed by default, expands on tap) */}
          {archivedFiles.length > 0 && (
            <div className="pt-3 border-t border-amber-100/80 space-y-2">
              <button
                type="button"
                aria-expanded={isPreviousOpen}
                onClick={() => setIsPreviousOpen((prev) => !prev)}
                className="w-full px-3 py-2 rounded-[14px] bg-[#FFFBF5] hover:bg-[#FFF6E8] border border-[#F8DFB1]/85 flex items-center justify-between gap-2 cursor-pointer transition-colors active:scale-[0.99] touch-manipulation"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-[10px] font-black uppercase tracking-wider text-[#9A6B4C]">
                    Previous Versions
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFF3DC] text-[#9A3412] text-[9.5px] font-extrabold leading-none tabular-nums">
                    {archivedFiles.length}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#9A6B4C] shrink-0">
                  <span>{isPreviousOpen ? "Hide" : "Show"}</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 text-[#9A3412] transition-transform duration-200",
                      isPreviousOpen && "rotate-180"
                    )}
                  />
                </span>
              </button>

              {isPreviousOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5 animate-in fade-in duration-150">
                  {archivedFiles.map((f, idx) => {
                    const roleLabel = getDocumentFileLabel(f, idx, archivedFiles);
                    return (
                      <div
                        key={f.id}
                        onClick={() => {
                          onSelectFile(f.id);
                          onOpenQuickView?.(f.id, true);
                        }}
                        className="p-2.5 rounded-[16px] border border-[#F8DFB1]/75 bg-[#FFFBF5]/70 hover:bg-[#FFF6E8]/80 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl overflow-hidden border border-[#F8DFB1] bg-white shrink-0 opacity-85">
                            <EncryptedThumbnail
                              documentId={doc.id}
                              file={f}
                              presetType={doc.preset_type}
                              title={roleLabel}
                              isBlurred={isBlurred}
                              showPdfTag={false}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-bold text-[#78350F] truncate">
                              {roleLabel}
                              {f.version_number ? ` · v${f.version_number}` : ""}
                            </p>
                            <p className="text-[10px] font-medium text-[#9A6B4C]/80 truncate tabular-nums">
                              {formatFileSize(f.file_size_bytes)}
                              {f.created_at ? ` • ${formatDocumentDate(f.created_at)}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FFF3DC] text-[#9A6B4C] border border-[#F8DFB1]/90 shrink-0">
                          Archived
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DOCUMENT DETAILS & ALERTS (Exact My Garage Specs & Alerts Uniformity) */}
      {activeTab === "details" && (
        <div className="w-full p-4 sm:p-6 space-y-5 animate-fade-in">
          {/* Section 1: Core Specifications + Sensitive Reveal Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[12px] font-extrabold text-[#78350F]">
                Document Specifications
              </h3>
              {doc.document_number && (
                <button
                  type="button"
                  onClick={onToggleReveal}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] text-[#9A3412] text-[10.5px] font-extrabold cursor-pointer transition-colors"
                >
                  {revealNumber ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{revealNumber ? "Mask Number" : "Reveal Number"}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {coreSpecFields.map((field) => (
                <div
                  key={field.key}
                  className="rounded-2xl bg-[#FFFBF5] border border-[#F8DFB1]/90 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#9A6B4C]">
                      {field.label}
                    </p>
                    <p
                      className={cn(
                        "text-[11.5px] sm:text-[12.5px] font-extrabold text-[#451A03] truncate mt-0.5",
                        field.mono && "font-mono"
                      )}
                    >
                      {field.displayValue}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopy(field.label, field.copyValue)}
                    className="w-7.5 h-7.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center shrink-0 cursor-pointer transition-colors active:scale-95"
                    title={`Copy ${field.label}`}
                    aria-label={`Copy ${field.label}`}
                  >
                    {copiedField === field.label ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Additional Extracted / Custom Fields (White cards — Garage Parity) */}
          {extraMetadataFields.length > 0 && (
            <div className="pt-3.5 border-t border-amber-100/80 space-y-2.5">
              <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B4C]">
                Additional Fields
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {extraMetadataFields.map((mf, idx) => {
                  const formattedVal = /^\d{4}-\d{2}-\d{2}$/.test(mf.value.trim())
                    ? formatDocumentDate(mf.value.trim())
                    : mf.value;
                  return (
                    <div
                      key={`${mf.key || mf.label}-${idx}`}
                      className="rounded-2xl bg-white border border-[#F8DFB1]/90 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#9A6B4C]">
                          {mf.label}
                        </p>
                        <p className="text-[11.5px] sm:text-[12px] font-extrabold text-[#451A03] truncate mt-0.5">
                          {formattedVal}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCopy(mf.label, formattedVal)}
                        className="w-7.5 h-7.5 rounded-full bg-[#FFFBF5] hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center shrink-0 cursor-pointer transition-colors active:scale-95"
                        title={`Copy ${mf.label}`}
                        aria-label={`Copy ${mf.label}`}
                      >
                        {copiedField === mf.label ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 3: Custom Milestone Dates (Exact Garage Extra Milestone Dates) */}
          {customDates.length > 0 && (
            <div className="pt-3.5 border-t border-amber-100/80 space-y-2.5">
              <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B4C]">
                Milestone Dates
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {customDates.map((cd, idx) => (
                  <div
                    key={`${cd.id || cd.label}-${idx}`}
                    className="rounded-2xl bg-[#FFFBF5] border border-[#F8DFB1]/90 px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                      <span className="text-[11.5px] font-extrabold text-[#451A03] truncate">
                        {cd.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#9A3412] shrink-0 tabular-nums">
                      {formatDocumentDate(cd.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Automated Renewal Alerts (Exact Garage / EMI Detail Reference Style) */}
          <div className="pt-3.5 border-t border-amber-100/80">
            <div className="space-y-1">
              <p className="text-[10.5px] font-semibold text-[#9A6B4C]">
                Automated Renewal Alerts
              </p>
              {isRemindersOn ? (
                <>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Clock className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                    <span className="text-[13px] font-black text-[#451A03] tabular-nums">
                      {formatReminderTimeDisplay(effectiveReminderTime)}
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9.5px] font-bold border",
                        isCustomReminderTime
                          ? "bg-[#FFF3DC] text-[#9A3412] border-[#F6D794]"
                          : "bg-[#FFFBF5] text-[#9A6B4C] border-[#F8DFB1]"
                      )}
                    >
                      {isCustomReminderTime ? "Custom" : "Default"}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-medium text-[#9A6B4C]">
                    {isCustomReminderTime ? "Custom time for this document" : "From Reminder Settings"} • {reminderDaysSummary}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13px] font-bold text-[#9A6B4C]">
                    {isLifetime ? "No Expiry" : "Disabled"}
                  </p>
                  <p className="text-[10.5px] font-medium text-[#9A6B4C]/80">
                    {isLifetime
                      ? "Lifetime documents do not require renewal alerts"
                      : "Renewal notifications are turned off for this document"}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Section 5: Notes (when present) */}
          {doc.notes && (
            <div className="pt-3.5 border-t border-amber-100/80 space-y-1.5">
              <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B4C]">
                Notes
              </h3>
              <p className="rounded-2xl bg-[#FFFBF5] border border-[#F8DFB1]/90 px-3.5 py-2.5 text-[11.5px] font-semibold text-[#451A03] leading-relaxed whitespace-pre-wrap">
                {doc.notes}
              </p>
            </div>
          )}

          {/* Section 6: Official Government Portal Link */}
          {(doc.source_url || presetMeta.officialPortalUrl) && (
            <div className="pt-3.5 border-t border-amber-100/80">
              <div className="rounded-2xl bg-[#FFFBF5] border border-[#F8DFB1]/90 px-3.5 py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] sm:text-xs font-extrabold text-[#451A03]">
                    {presetMeta.officialPortalLabel || "Official Portal / Source"}
                  </p>
                  {presetMeta.indianRuleHint && (
                    <p className="text-[10.5px] font-medium text-[#9A6B4C] mt-0.5 leading-snug">
                      {presetMeta.indianRuleHint}
                    </p>
                  )}
                </div>
                <a
                  href={doc.source_url || presetMeta.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F6D794] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <span>Open Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DEDICATED SHARE & DOWNLOAD HISTORY */}
      {activeTab === "history" && (
        <div className="w-full p-4 sm:p-6 space-y-3.5 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B4C]">
              Share &amp; Download Activity ({shareLogs.length})
            </h3>
            <button
              type="button"
              onClick={onShare}
              className="h-7.5 px-3 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] border border-[#F6D794] text-[#9A3412] text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
            >
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
          </div>

          {shareLogs.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#F3D5A5] bg-[#FFFBF5]/80 px-5 py-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-white border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center mx-auto">
                <Share2 className="w-4.5 h-4.5" />
              </div>
              <p className="text-xs font-extrabold text-[#451A03]">No share activity yet</p>
              <p className="text-[11px] font-medium text-[#9A6B4C]">
                Downloads, native shares, and secure links will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shareLogs.map((log) => {
                const isLink = log.share_channel === "secure_link";
                const isDownload = log.share_channel === "download";
                const isNativeShare = log.share_channel === "native_share";
                const isRevoked = Boolean(log.revoked_at);
                const isExpiredLog =
                  log.expires_at ? new Date(log.expires_at).getTime() < nowMs : false;
                const canRevoke = isLink && !isRevoked && !isExpiredLog && doc.can_edit;

                const allKnownFiles = [...currentFiles, ...archivedFiles];
                const rawFileIds =
                  log.shared_file_ids && log.shared_file_ids.length > 0
                    ? log.shared_file_ids
                    : log.document_file_id
                    ? [log.document_file_id]
                    : [];
                const resolvedPages = rawFileIds
                  .map((fid) => {
                    const currentIdx = currentFiles.findIndex((f) => f.id === fid);
                    if (currentIdx >= 0) {
                      const f = currentFiles[currentIdx];
                      return {
                        id: f.id,
                        label: getDocumentFileLabel(f, currentIdx, currentFiles),
                        archived: false,
                      };
                    }
                    const archIdx = archivedFiles.findIndex((f) => f.id === fid);
                    if (archIdx >= 0) {
                      const f = archivedFiles[archIdx];
                      return {
                        id: f.id,
                        label: `${getDocumentFileLabel(f, archIdx, archivedFiles)} (Old)`,
                        archived: true,
                      };
                    }
                    const fallback = allKnownFiles.find((f) => f.id === fid);
                    return fallback
                      ? { id: fallback.id, label: fallback.original_filename || "File", archived: false }
                      : null;
                  })
                  .filter(Boolean) as Array<{ id: number; label: string; archived: boolean }>;

                const timeLabel = (() => {
                  const d = new Date(log.created_at);
                  if (Number.isNaN(d.getTime())) return formatDocumentDate(log.created_at);
                  const datePart = formatDocumentDate(log.created_at);
                  const timePart = d.toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  });
                  return `${datePart} • ${timePart}`;
                })();

                return (
                  <div
                    key={log.id}
                    className="rounded-2xl border border-[#F8DFB1]/90 bg-[#FFFBF5] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-white text-[#EA580C] border border-[#F8DFB1] flex items-center justify-center shrink-0 mt-0.5">
                        {isLink ? (
                          <Link2 className="w-3.5 h-3.5" />
                        ) : isDownload ? (
                          <Download className="w-3.5 h-3.5" />
                        ) : isNativeShare ? (
                          <Share2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <p className="text-[11.5px] font-extrabold text-[#451A03] capitalize truncate leading-tight">
                            {log.share_channel.replace(/_/g, " ")}
                            {log.recipient_email ? ` • ${log.recipient_email}` : ""}
                          </p>
                          {resolvedPages.map((pg) => (
                            <span
                              key={pg.id}
                              className={cn(
                                "px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border leading-none shrink-0",
                                pg.archived
                                  ? "bg-[#FFFBF5] text-[#9A6B4C] border-[#F8DFB1]"
                                  : "bg-[#FFF3DC] text-[#9A3412] border-[#F6D794]"
                              )}
                            >
                              {pg.label}
                            </span>
                          ))}
                          {resolvedPages.length > 1 && (
                            <span className="px-1.5 py-0.5 rounded-full text-[8.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 leading-none shrink-0">
                              Combined PDF
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-semibold text-[#9A6B4C] leading-tight">
                          {timeLabel}
                          {isRevoked
                            ? " • Revoked"
                            : isExpiredLog
                            ? " • Expired"
                            : log.view_count > 0
                            ? ` • ${log.view_count} views`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {canRevoke && (
                      <button
                        type="button"
                        onClick={() => onRevokeShareLink(log.id)}
                        className="h-7 px-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors active:scale-95"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Revoke</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Contextual Docked Renewal Bar — kept sleek inside card ONLY when expired / expiring soon */}
      {showDockedRenewal && activeTab === "papers" && (
        <div
          className={cn(
            "px-3.5 sm:px-6 py-3 border-t flex items-center justify-between gap-2.5",
            isExpired
              ? "border-rose-200/80 bg-gradient-to-r from-rose-50/90 via-rose-50/55 to-[#FFF8F6]"
              : "border-amber-200/85 bg-gradient-to-r from-[#FFF7EB] to-[#FFFBF5]"
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "w-2 h-2 rounded-full shrink-0",
                isExpired ? "bg-rose-500" : "bg-[#EA580C]"
              )}
            />
            <div className="min-w-0">
              <p
                className={cn(
                  "text-[11.5px] sm:text-xs font-extrabold leading-tight truncate",
                  isExpired ? "text-rose-800" : "text-[#9A3412]"
                )}
              >
                {isExpired
                  ? targetDateFormatted
                    ? `Expired · ${targetDateFormatted}`
                    : "Document Expired"
                  : urgency === "update_due"
                  ? targetDateFormatted
                    ? `Update due · ${targetDateFormatted}`
                    : "Update Due"
                  : targetDateFormatted
                  ? `Expiring · ${targetDateFormatted}`
                  : "Expiring Soon"}
              </p>
              <p
                className={cn(
                  "hidden sm:block text-[10.5px] font-medium mt-0.5 truncate",
                  isExpired ? "text-rose-700/80" : "text-[#9A6B4C]"
                )}
              >
                Upload the renewed copy to auto-update details &amp; archive the old version
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenRenew}
            className={cn(
              "h-8.5 px-3.5 sm:px-4 rounded-full text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all active:scale-[0.98] touch-manipulation",
              isExpired
                ? "bg-rose-600 hover:bg-rose-700 shadow-[0_3px_10px_-3px_rgba(225,29,72,0.45)]"
                : "btn-gradient-amber shadow-[0_3px_10px_-3px_rgba(234,88,12,0.4)]"
            )}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Renew &amp; Upload</span>
          </button>
        </div>
      )}
    </div>
  );
}
