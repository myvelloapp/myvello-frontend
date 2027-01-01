"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Download,
  Share2,
  Check,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "@/components/icons/SolarIcons";
import { documentService } from "@/services/documentService";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import {
  buildCombinedVehiclePapersPdf,
  triggerBrowserDownload,
} from "@/lib/vehicles/pdfPack";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";

export type DocumentPackModalAction = "download" | "share";

interface DocumentShareDownloadModalProps {
  doc: VaultDocument | null;
  action: DocumentPackModalAction;
  isBlurred?: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}

function sortModalFiles(list: DocumentFileMeta[]): DocumentFileMeta[] {
  const rank = (role: DocumentFileMeta["file_role"]) => {
    if (role === "primary" || role === "front") return 0;
    if (role === "back") return 1;
    if (role === "supporting") return 2;
    return 3;
  };
  return [...list].sort(
    (a, b) => rank(a.file_role) - rank(b.file_role) || a.id - b.id
  );
}

function getModalPageLabel(
  file: DocumentFileMeta,
  idx: number,
  all: DocumentFileMeta[]
): string {
  const sameRole = all.filter((f) => f.file_role === file.file_role);
  const roleIdx = sameRole.findIndex((f) => f.id === file.id);
  switch (file.file_role) {
    case "front":
      return sameRole.length > 1 ? `Front ${roleIdx + 1}` : "Front";
    case "back":
      return sameRole.length > 1 ? `Back ${roleIdx + 1}` : "Back";
    case "primary":
      if (sameRole.length > 1) return `Page ${roleIdx + 1}`;
      return all.length > 1 ? "Main" : "Main Copy";
    case "supporting":
      return sameRole.length > 1 ? `Attachment ${roleIdx + 1}` : "Attachment";
    default:
      return `Page ${idx + 1}`;
  }
}

export function DocumentShareDownloadModal({
  doc,
  action,
  isBlurred = false,
  onClose,
  onCompleted,
}: DocumentShareDownloadModalProps) {
  const { showToast } = useToast();
  const [files, setFiles] = useState<DocumentFileMeta[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!doc) return;
    let active = true;
    const load = async () => {
      setIsLoadingFiles(true);
      try {
        const expectedCount = doc.files_count ?? 0;
        const hasLoadedAllCurrent =
          Array.isArray(doc.files) &&
          doc.files.length > 0 &&
          (expectedCount === 0 || doc.files.length >= expectedCount);
        const rawFiles = hasLoadedAllCurrent
          ? doc.files!
          : (await documentService.getDocument(doc.id)).files || [];
        const currentFiles = sortModalFiles(
          rawFiles.filter((f) => f.is_current !== false)
        );
        if (!active) return;
        setFiles(currentFiles);
        setSelectedIds(currentFiles.map((f) => f.id));
      } catch {
        if (active) {
          showToast("Failed to load document pages");
          setFiles([]);
          setSelectedIds([]);
        }
      } finally {
        if (active) setIsLoadingFiles(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [doc, showToast]);

  const selectedFiles = useMemo(
    () => files.filter((f) => selectedIds.includes(f.id)),
    [files, selectedIds]
  );

  if (!doc) return null;

  const allSelected = files.length > 0 && selectedIds.length === files.length;
  const safeBaseName = (doc.title || "Document").replace(/[^A-Za-z0-9_-]+/g, "_");
  const isDownloadMode = action === "download";

  const toggleFile = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : files.map((f) => f.id));
  };

  const prepareSelectedFile = async (): Promise<{
    blob: Blob;
    filename: string;
    mimeType: string;
  }> => {
    if (selectedFiles.length === 1) {
      const f = selectedFiles[0];
      const blob = await documentService.fetchFileBlob(doc.id, f.id, true);
      const filename = f.original_filename || `${safeBaseName}.pdf`;
      return { blob, filename, mimeType: blob.type || f.mime_type || "application/pdf" };
    }

    const items = await Promise.all(
      selectedFiles.map(async (f, idx) => {
        const blob = await documentService.fetchFileBlob(doc.id, f.id, false);
        const bytes = await blob.arrayBuffer();
        return {
          label: `Page ${idx + 1}`,
          mimeType: f.mime_type || blob.type || "application/octet-stream",
          filename: f.original_filename || `${safeBaseName}_page_${idx + 1}.pdf`,
          bytes,
        };
      })
    );

    const combinedPdf = await buildCombinedVehiclePapersPdf(items);
    return {
      blob: combinedPdf,
      filename: `${safeBaseName}.pdf`,
      mimeType: "application/pdf",
    };
  };

  const handleDownload = async () => {
    if (selectedFiles.length === 0 || isBusy) return;
    setIsBusy(true);
    try {
      const { blob, filename } = await prepareSelectedFile();
      triggerBrowserDownload(blob, filename);
      if (selectedFiles.length > 1) {
        await documentService
          .logClientShare(doc.id, {
            file_id: selectedFiles[0].id,
            file_ids: selectedFiles.map((f) => f.id),
            share_channel: "download",
          })
          .catch(() => {});
      }
      showToast(
        selectedFiles.length === 1
          ? `Downloaded ${doc.title}`
          : `${selectedFiles.length} pages downloaded as 1 PDF`
      );
      onCompleted?.();
      onClose();
    } catch {
      showToast("Failed to download document");
    } finally {
      setIsBusy(false);
    }
  };

  const handleShare = async () => {
    if (selectedFiles.length === 0 || isBusy) return;
    setIsBusy(true);
    try {
      const { blob, filename, mimeType } = await prepareSelectedFile();
      const fileObj = new File([blob], filename, { type: mimeType });
      const selectedFileIds = selectedFiles.map((f) => f.id);

      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [fileObj] })) {
        await navigator.share({
          title: doc.title,
          files: [fileObj],
        });
        await documentService
          .logClientShare(doc.id, {
            file_id: selectedFiles[0].id,
            file_ids: selectedFileIds,
            share_channel: "native_share",
          })
          .catch(() => {});
        onCompleted?.();
        onClose();
        return;
      }

      const res = await documentService.createShareLink(doc.id, {
        file_id: selectedFiles[0].id,
        file_ids: selectedFileIds,
        expires_in_minutes: 1440,
        share_channel: "secure_link",
      });
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: doc.title,
          url: res.share_url,
        });
      } else {
        await navigator.clipboard?.writeText(res.share_url);
        showToast("Share link copied (valid 24 hours)");
      }
      onCompleted?.();
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      showToast("Failed to share document");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#451A03]/45 backdrop-blur-xs"
      onClick={() => !isBusy && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-[26px] sm:rounded-[24px] border border-amber-200/90 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#FFFBF5]">
          <span className="w-10 h-1 rounded-full bg-[#451A03]/15" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 sm:py-3.5 bg-[#FFFBF5] border-b border-amber-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <EncryptedThumbnail
              documentId={doc.id}
              file={doc.primary_file || files[0] || null}
              presetType={doc.preset_type}
              title={doc.title}
              isBlurred={isBlurred}
              showPdfTag={false}
              iconClassName="w-4.5 h-4.5"
              className="w-10 h-10 rounded-xl border border-orange-200/80 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#451A03] truncate">{doc.title}</h3>
              <p className="text-[11px] font-semibold text-amber-800/75 truncate">
                {files.length} uploaded {files.length === 1 ? "page" : "pages"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close popup"
            className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#451A03] border border-white shadow-2xs flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pages Checklist */}
        <div className="p-4 space-y-3 max-h-[55vh] overflow-y-auto">
          {isLoadingFiles ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-amber-800/70">
              <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
              <span className="text-xs font-semibold">Loading document pages...</span>
            </div>
          ) : files.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl bg-[#FFFBF5] border border-amber-200/80 text-center space-y-2">
              <AlertCircle className="w-7 h-7 text-orange-600 mx-auto" />
              <p className="text-xs font-black text-[#451A03]">No attached files found</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-900/75">
                  Select pages ({selectedFiles.length}/{files.length})
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-[11px] font-extrabold text-[#C2410C] hover:underline cursor-pointer"
                >
                  {allSelected ? "Clear All" : "Select All"}
                </button>
              </div>

              <div className="space-y-1.5">
                {files.map((f, idx) => {
                  const isChecked = selectedIds.includes(f.id);
                  const isPdf = (f.mime_type || "").toLowerCase().includes("pdf");
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFile(f.id)}
                      className={cn(
                        "w-full px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer",
                        isChecked
                          ? "bg-[#FFF6E5] border-orange-300"
                          : "bg-white hover:bg-[#FFFBF5] border-slate-200/80"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                            isChecked
                              ? "bg-[#EA580C] border-[#EA580C] text-white"
                              : "bg-white border-slate-300"
                          )}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <div
                          className={cn(
                            "w-9 h-9 rounded-xl overflow-hidden border bg-white shrink-0",
                            isChecked ? "border-[#F6D794]" : "border-amber-100"
                          )}
                        >
                          <EncryptedThumbnail
                            documentId={doc.id}
                            file={f}
                            presetType={doc.preset_type}
                            title={getModalPageLabel(f, idx, files)}
                            isBlurred={isBlurred}
                            showPdfTag={false}
                            iconClassName="w-4 h-4"
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#451A03] truncate">
                            {getModalPageLabel(f, idx, files)}
                          </p>
                          <p className="text-[10.5px] font-semibold text-amber-800/70 truncate">
                            {f.original_filename || (isPdf ? "PDF Document" : "Image file")}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 shrink-0 uppercase">
                        {isPdf ? "PDF" : "IMG"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedFiles.length > 1 && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50/75 border border-emerald-200/75 flex items-center gap-2 text-[10.5px] font-semibold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    All {selectedFiles.length} selected pages will be{" "}
                    {isDownloadMode ? "downloaded" : "shared"} as{" "}
                    <strong>1 combined PDF</strong>.
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Single Focused Action Button (Download OR Share) */}
        <div className="p-4 pt-3 bg-[#FFFBF5] border-t border-amber-100">
          {isDownloadMode ? (
            <button
              type="button"
              disabled={selectedFiles.length === 0 || isBusy || isLoadingFiles}
              onClick={handleDownload}
              className="w-full h-11 rounded-xl btn-gradient-amber text-white text-xs sm:text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-45"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {isBusy
                  ? "Preparing PDF..."
                  : selectedFiles.length > 1
                  ? `Download ${selectedFiles.length} Pages (Single PDF)`
                  : "Download"}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={selectedFiles.length === 0 || isBusy || isLoadingFiles}
              onClick={handleShare}
              className="w-full h-11 rounded-xl btn-gradient-amber text-white text-xs sm:text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-45"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>
                {isBusy
                  ? "Preparing Share..."
                  : selectedFiles.length > 1
                  ? `Share ${selectedFiles.length} Pages (Single PDF)`
                  : "Share"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
