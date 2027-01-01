"use client";

import React, { useState } from "react";
import {
  FileText,
  Clock,
  XCircle,
  Lock,
  Bell,
  BellOff,
} from "lucide-react";
import {
  ExternalLink,
  RefreshCw,
  Loader2,
  Eye,
  EyeOff,
  Copy,
  Check,
  Link2,
  Download,
  Share2,
} from "@/components/icons/SolarIcons";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import {
  DOCUMENT_CATEGORY_LABELS,
  formatDocumentDate,
  formatFileSize,
  getPresetMeta,
} from "@/lib/documents/presets";
import { formatReminderTimeDisplay } from "@/lib/reminderTimes";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

type DocumentDetailTab = "preview" | "files" | "details";

interface DocumentDetailTabsCardProps {
  doc: VaultDocument;
  activeFile: DocumentFileMeta | null;
  currentFiles: DocumentFileMeta[];
  archivedFiles: DocumentFileMeta[];
  previewUrl: string | null;
  loadingPreview: boolean;
  revealNumber: boolean;
  copiedField: string | null;
  onSelectFile: (fileId: number) => void;
  onToggleReveal: () => void;
  onCopy: (label: string, val?: string | null) => void;
  onDownload: () => void;
  onShare: () => void;
  onOpenRenew: () => void;
  onRevokeShareLink: (shareId: number) => void;
  onOpenQuickView?: (fileId?: number | null, isArchived?: boolean) => void;
}

/**
 * Unified 3-tab card matching EmiDetailTabsCard structure in the Documents amber theme:
 * Tab 1: Preview (encrypted PDF/image viewer)
 * Tab 2: Files & Versions (active attachments + archived renewal history)
 * Tab 3: Details (2-column specifications + share history & revocable links)
 */
export function DocumentDetailTabsCard({
  doc,
  activeFile,
  currentFiles,
  archivedFiles,
  previewUrl,
  loadingPreview,
  revealNumber,
  copiedField,
  onSelectFile,
  onToggleReveal,
  onCopy,
  onDownload,
  onShare,
  onOpenRenew,
  onRevokeShareLink,
  onOpenQuickView,
}: DocumentDetailTabsCardProps) {
  const [activeTab, setActiveTab] = useState<DocumentDetailTab>("preview");
  const [nowMs] = useState(() => Date.now());
  const presetMeta = getPresetMeta(doc.preset_type);
  const totalFilesCount = currentFiles.length + archivedFiles.length;
  const shareLogs = doc.share_logs || [];
  const isPdf = activeFile?.mime_type === "application/pdf";

  const alertDays = doc.reminder_enabled
    ? Array.from(new Set(doc.reminder_days_before || [])).sort((a, b) => b - a)
    : [];

  const tabs: Array<{
    key: DocumentDetailTab;
    mobileLabel: string;
    desktopLabel: string;
    count?: number;
  }> = [
    { key: "preview", mobileLabel: "Preview", desktopLabel: "Document Preview" },
    {
      key: "files",
      mobileLabel: "Files",
      desktopLabel: "Files & Versions",
      count: totalFilesCount,
    },
    { key: "details", mobileLabel: "Details", desktopLabel: "Document Details" },
  ];

  const specRows: Array<{ label: string; value: React.ReactNode; fullWidth?: boolean }> = [
    { label: "Document Type", value: presetMeta.label },
    { label: "Category", value: DOCUMENT_CATEGORY_LABELS[doc.category] },
    ...(doc.holder_name ? [{ label: "Holder Name", value: doc.holder_name }] : []),
    ...(doc.issuing_authority
      ? [{ label: "Issuing Authority", value: doc.issuing_authority }]
      : []),
    ...(doc.document_number_masked || doc.document_number
      ? [
          {
            label: presetMeta.numberLabel || "Document Number",
            value: (
              <span className="inline-flex items-center gap-2 font-mono">
                <span>
                  {revealNumber
                    ? doc.document_number || doc.document_number_masked
                    : doc.document_number_masked || doc.document_number}
                </span>
                {doc.document_number && (
                  <button
                    type="button"
                    onClick={onToggleReveal}
                    className="text-slate-400 hover:text-[#EA580C] cursor-pointer"
                    aria-label={revealNumber ? "Hide number" : "Reveal number"}
                  >
                    {revealNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onCopy("Document Number", doc.document_number || doc.document_number_masked)
                  }
                  className="text-slate-400 hover:text-[#EA580C] cursor-pointer"
                  aria-label="Copy document number"
                >
                  {copiedField === "Document Number" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </span>
            ),
          },
        ]
      : []),
    ...(doc.issue_date
      ? [{ label: presetMeta.issueDateLabel, value: formatDocumentDate(doc.issue_date) }]
      : []),
    ...(doc.expiry_date
      ? [{ label: presetMeta.expiryDateLabel, value: formatDocumentDate(doc.expiry_date) }]
      : []),
    ...(doc.next_renewal_date
      ? [{ label: presetMeta.renewalDateLabel, value: formatDocumentDate(doc.next_renewal_date) }]
      : []),
    {
      label: "Vault & Privacy",
      value: (
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>
            {doc.ownership_type === "family_shared"
              ? `Shared Group${doc.family?.name ? ` (${doc.family.name})` : ""}`
              : "Personal Vault (AES-256 Encrypted)"}
          </span>
        </span>
      ),
    },
    {
      label: "Reminder Alerts",
      value:
        doc.reminder_enabled && doc.lifecycle.urgency_status !== "lifetime" ? (
          <span className="inline-flex items-center gap-1.5 flex-wrap">
            <Bell className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
            <span>{formatReminderTimeDisplay(doc.reminder_time || "09:00")}</span>
            {alertDays.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-400">
                ({alertDays.map((d) => (d === 0 ? "Due day" : `${d}d before`)).join(", ")})
              </span>
            )}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <BellOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              {doc.lifecycle.urgency_status === "lifetime" ? "No expiry alerts needed" : "Alerts Off"}
            </span>
          </span>
        ),
    },
    ...(doc.metadata || []).map((mf) => ({
      label: mf.label,
      value: mf.value,
    })),
    ...(doc.custom_dates || []).map((cd) => ({
      label: cd.label,
      value: formatDocumentDate(cd.date),
    })),
    ...(doc.notes ? [{ label: "Notes", value: doc.notes, fullWidth: true }] : []),
  ];

  return (
    <div className="w-full bg-white rounded-[24px] border border-[#F8DFB1]/90 shadow-[0_6px_26px_-8px_rgba(120,53,15,0.09)] overflow-hidden">
      {/* Unified Pill Tab Bar (Refined compact typography matching Garage) */}
      <ScrollFadeRow
        className="border-b border-amber-100/80"
        scrollClassName="px-3.5 sm:px-6 pt-3.5 pb-3"
      >
        <div role="tablist" aria-label="Document details tabs" className="inline-flex items-center gap-1.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  isActive
                    ? "bg-[#FFF3DC] text-[#451A03] border-[#F6D794] font-extrabold shadow-2xs"
                    : "bg-transparent border-transparent text-slate-500 hover:text-[#451A03] hover:bg-amber-50/50 font-semibold"
                )}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.desktopLabel}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[17px] text-center",
                      isActive ? "bg-[#EA580C] text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </ScrollFadeRow>

      {/* TAB 1: DOCUMENT PREVIEW */}
      {activeTab === "preview" && (
        <div className="w-full p-3.5 sm:p-6 space-y-3 animate-fade-in">
          {/* File Switcher Strip when multiple active files exist */}
          {currentFiles.length > 1 && (
            <ScrollFadeRow className="flex items-center gap-1.5 pb-0.5">
              {currentFiles.map((f, idx) => {
                const isSelected = activeFile?.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectFile(f.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all",
                      isSelected
                        ? "bg-[#FFF3DC] text-[#9A3412] border-[#F6D794] shadow-2xs"
                        : "bg-[#FFFBF5] text-[#78350F]/80 border-amber-100 hover:bg-amber-50/60"
                    )}
                  >
                    <FileText className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[140px]">
                      {f.original_filename || `File ${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </ScrollFadeRow>
          )}

          {/* Encrypted Viewer Frame */}
          <div className="relative rounded-[18px] border border-amber-100/90 bg-[#FFFBF5] overflow-hidden min-h-[280px] sm:min-h-[440px] flex items-center justify-center">
            {loadingPreview ? (
              <div className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                <span>Decrypting preview...</span>
              </div>
            ) : previewUrl && activeFile ? (
              isPdf ? (
                <iframe
                  src={previewUrl}
                  title={doc.title}
                  className="w-full h-[460px] sm:h-[560px] border-0 bg-white"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenQuickView?.(activeFile.id, false)}
                  aria-label="Open full-screen viewer"
                  title="Tap to view full screen"
                  className="w-full flex items-center justify-center cursor-zoom-in"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={doc.title}
                    className="w-full max-h-[520px] object-contain p-2"
                  />
                </button>
              )
            ) : (
              <div className="text-center p-8 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#EA580C] border border-amber-200/80 flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#451A03]">No preview available</p>
                <p className="text-[11px] text-slate-400">
                  Attach a PDF or image to view it directly inside your vault.
                </p>
              </div>
            )}
          </div>

          {/* Preview Footer Info & Garage-Style Action Row */}
          {activeFile && (
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between gap-2 text-[11px] px-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                  <span className="font-bold text-[#451A03] truncate">
                    {activeFile.original_filename}
                  </span>
                </div>
                <span className="text-[10.5px] text-[#9A6B4C] font-semibold shrink-0 tabular-nums">
                  {formatFileSize(activeFile.file_size_bytes)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-amber-100/80 flex items-center gap-1.5">
                {onOpenQuickView ? (
                  <button
                    type="button"
                    onClick={() => onOpenQuickView(activeFile.id, false)}
                    className="flex-1 h-8.5 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open Full</span>
                  </button>
                ) : (
                  previewUrl && (
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-8.5 rounded-full bg-[#FFF3DC] hover:bg-[#FFE6BC] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Full</span>
                    </a>
                  )
                )}
                <button
                  type="button"
                  onClick={onDownload}
                  title="Download"
                  aria-label="Download"
                  className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#EA580C] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onShare}
                  title="Share"
                  aria-label="Share"
                  className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#9A3412] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FILES & VERSIONS */}
      {activeTab === "files" && (
        <div className="w-full p-3.5 sm:p-6 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-xs sm:text-sm font-black text-[#451A03]">
                Active Files ({currentFiles.length})
              </h2>
              <p className="text-[10.5px] text-[#9A6B4C] font-medium">
                Tap any file to inspect in full-screen viewer
              </p>
            </div>
            {doc.can_edit && (
              <button
                type="button"
                onClick={onOpenRenew}
                className="h-8 px-3.5 rounded-full btn-gradient-amber text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Renew &amp; Upload</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {currentFiles.map((f) => {
              const isSelected = activeFile?.id === f.id;
              return (
                <div
                  key={f.id}
                  onClick={() => {
                    onSelectFile(f.id);
                    if (onOpenQuickView) {
                      onOpenQuickView(f.id, false);
                    } else {
                      setActiveTab("preview");
                    }
                  }}
                  className={cn(
                    "p-3 rounded-[18px] border flex items-center justify-between gap-2.5 cursor-pointer transition-all",
                    isSelected
                      ? "bg-[#FFFBF2] border-[#F6D794] shadow-2xs"
                      : "bg-white hover:bg-[#FFFBF5] border-amber-100/90"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#F6D794] bg-white shrink-0">
                      <EncryptedThumbnail
                        documentId={doc.id}
                        file={f}
                        presetType={doc.preset_type}
                        title={f.original_filename}
                        showPdfTag={false}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11.5px] sm:text-xs font-extrabold text-[#451A03] truncate">
                        {f.original_filename}
                      </p>
                      <p className="text-[10px] font-semibold text-[#9A6B4C] mt-0.5">
                        {formatFileSize(f.file_size_bytes)}
                        {f.version_number ? ` • v${f.version_number}` : ""}
                        {f.created_at ? ` • ${formatDocumentDate(f.created_at)}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border shrink-0",
                        isSelected
                          ? "bg-[#FFF3DC] text-[#9A3412] border-[#F6D794]"
                          : "bg-white text-[#78350F] border-amber-100"
                      )}
                    >
                      {isSelected ? "Active" : "View"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {archivedFiles.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-amber-100/80">
              <h3 className="text-[10px] font-black uppercase tracking-wider text-[#9A6B4C]">
                Archived Versions ({archivedFiles.length})
              </h3>
              <div className="space-y-2">
                {archivedFiles.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => {
                      onSelectFile(f.id);
                      if (onOpenQuickView) {
                        onOpenQuickView(f.id, true);
                      } else {
                        setActiveTab("preview");
                      }
                    }}
                    className="p-2.5 rounded-[16px] border border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 opacity-80">
                        <EncryptedThumbnail
                          documentId={doc.id}
                          file={f}
                          presetType={doc.preset_type}
                          title={f.original_filename}
                          showPdfTag={false}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-bold text-slate-600 truncate">
                          {f.original_filename}
                        </p>
                        <p className="text-[10px] font-medium text-slate-400">
                          {formatFileSize(f.file_size_bytes)}
                          {f.version_number ? ` • v${f.version_number}` : ""}
                          {f.created_at ? ` • ${formatDocumentDate(f.created_at)}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-200/70 text-slate-600 shrink-0">
                      Archived
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DOCUMENT DETAILS & SHARE HISTORY */}
      {activeTab === "details" && (
        <div className="w-full p-3.5 sm:p-6 space-y-5 animate-fade-in">
          {/* Header + Reveal Toggle */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B4C]">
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

          {/* 2-Column Warm Amber Spec Cards (Matching Garage Specs & Alerts) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {specRows.map((row) => (
              <div
                key={row.label}
                className={cn(
                  "rounded-2xl border border-amber-100/90 bg-[#FFFBF5] px-3.5 py-2.5 space-y-0.5",
                  row.fullWidth && "sm:col-span-2"
                )}
              >
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#9A6B4C]">
                  {row.label}
                </p>
                <div className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#451A03] break-words">
                  {row.value}
                </div>
              </div>
            ))}
          </div>

          {/* Official Government Portal Link (if preset has one) */}
          {(doc.source_url || presetMeta.officialPortalUrl) && (
            <div className="rounded-2xl bg-[#FFFBF2] border border-amber-200/80 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#451A03]">
                  {presetMeta.officialPortalLabel || "Official Portal / Source"}
                </p>
                {presetMeta.indianRuleHint && (
                  <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                    {presetMeta.indianRuleHint}
                  </p>
                )}
              </div>
              <a
                href={doc.source_url || presetMeta.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3.5 rounded-full bg-white hover:bg-amber-50 border border-amber-200 text-[#9A3412] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Open Portal</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Share History & Active Revocable Links */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#451A03]">
                Share History ({shareLogs.length})
              </h3>
              <button
                type="button"
                onClick={onShare}
                className="h-7.5 px-3 rounded-full bg-[#FFF3EB] hover:bg-[#FFE5D4] border border-orange-200/85 text-[#C2410C] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3 h-3" />
                <span>Share</span>
              </button>
            </div>

            {shareLogs.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium bg-slate-50/70 border border-slate-100 rounded-2xl px-4 py-3">
                No share activity yet.
              </p>
            ) : (
              <div className="space-y-2">
                {shareLogs.map((log) => {
                  const isLink = log.share_channel === "secure_link";
                  const isRevoked = Boolean(log.revoked_at);
                  const isExpired =
                    log.expires_at ? new Date(log.expires_at).getTime() < nowMs : false;
                  const canRevoke = isLink && !isRevoked && !isExpired && doc.can_edit;

                  return (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-amber-50 text-[#EA580C] border border-amber-200/70 flex items-center justify-center shrink-0">
                          {isLink ? <Link2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#451A03] capitalize truncate">
                            {log.share_channel.replace(/_/g, " ")}
                            {log.recipient_email ? ` • ${log.recipient_email}` : ""}
                          </p>
                          <p className="text-[10.5px] font-medium text-slate-400">
                            {formatDocumentDate(log.created_at)}
                            {isRevoked
                              ? " • Revoked"
                              : isExpired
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
                          className="h-7 px-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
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
        </div>
      )}
    </div>
  );
}
