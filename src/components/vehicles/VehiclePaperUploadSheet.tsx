"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertCircle } from "lucide-react";
import {
  Camera,
  Upload,
  Link2,
  X,
  Loader2,
  Sparkles,
} from "@/components/icons/SolarIcons";
import { documentService } from "@/services/documentService";
import { VEHICLE_DOC_META } from "@/lib/vehicles/presets";
import type { VehicleDocType } from "@/types/vehicle";
import { cn } from "@/lib/utils";

const CameraScannerModal = dynamic(
  () =>
    import("@/components/capture/CameraScannerModal").then(
      (mod) => mod.CameraScannerModal
    ),
  { ssr: false }
);

function base64ToFile(base64: string, filename: string, mimeType: string): File {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mimeType || "application/pdf" });
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface VehiclePaperUploadSheetProps {
  isOpen: boolean;
  docType: VehicleDocType;
  mode: "append" | "replace";
  isBusy?: boolean;
  onClose: () => void;
  onFilesReady: (files: File[], customTitle?: string) => Promise<void> | void;
}

export function VehiclePaperUploadSheet({
  isOpen,
  docType,
  mode,
  isBusy = false,
  onClose,
  onFilesReady,
}: VehiclePaperUploadSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [paperTitle, setPaperTitle] = useState("");
  const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [isFetchingLink, setIsFetchingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const isAdditional = docType === "other" || docType === "service_bill";
  const meta = VEHICLE_DOC_META[docType];

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isFetchingLink && !isBusy && !isCameraOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isFetchingLink, isBusy, isCameraOpen, onClose]);

  if (!isOpen) return null;

  const busy = isBusy || isFetchingLink;
  const headingTitle = isAdditional
    ? "Add Paper"
    : mode === "replace"
    ? `Renew / Replace ${meta.shortLabel}`
    : `Upload ${meta.shortLabel}`;
  const headingSubtitle = isAdditional
    ? "Attach service bills, warranty cards, or extra vehicle papers"
    : "Choose Camera, Images/PDF, or paste a direct link";

  const submitFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const trimmedTitle = paperTitle.trim() || undefined;
    onClose();
    await onFilesReady(files, trimmedTitle);
  };

  const handleImportFromLink = async () => {
    const raw = linkInput.trim();
    if (!isValidHttpUrl(raw)) {
      setLinkError("Please enter a valid http(s) PDF, image, Google Drive, or Dropbox link.");
      return;
    }

    setIsFetchingLink(true);
    setLinkError(null);
    try {
      const res = await documentService.importFromLink(raw);
      if (res.kind === "file" && res.base64) {
        const file = base64ToFile(
          res.base64,
          res.filename || "vehicle-document.pdf",
          res.mime_type || "application/pdf"
        );
        await submitFiles([file]);
      } else {
        setLinkError(
          "This link points to a webpage rather than a downloadable PDF or image file."
        );
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not fetch this link. Make sure it is publicly accessible.";
      setLinkError(msg);
    } finally {
      setIsFetchingLink(false);
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
        className="hidden"
        onChange={(e) => {
          const list = e.target.files ? Array.from(e.target.files).slice(0, 8) : [];
          if (fileInputRef.current) fileInputRef.current.value = "";
          if (list.length > 0) {
            void submitFiles(list);
          }
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={headingTitle}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
        onClick={() => {
          if (!busy) onClose();
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md bg-[#FDF6F7] rounded-t-[26px] sm:rounded-[24px] border border-[#F7E5E9] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 pb-[max(env(safe-area-inset-bottom,0px),0.5rem)] sm:pb-0"
        >
          {/* Mobile drag indicator */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5">
            <span className="w-10 h-1 rounded-full bg-[#4A0D1D]/15" />
          </div>

          {/* Header */}
          <div className="px-4 sm:px-5 pt-3 sm:pt-4 pb-3 border-b border-[#F7E5E9] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[15px] font-black text-[#4A0D1D] truncate">
                {headingTitle}
              </h3>
              <p className="text-[11px] font-semibold text-[#8F5A66] mt-0.5">
                {headingSubtitle}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#4A0D1D] border border-white shadow-2xs flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 space-y-3.5">
            {/* Optional Paper Name for Additional Documents */}
            {isAdditional && (
              <div className="space-y-1">
                <label
                  htmlFor="additional-paper-title"
                  className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8F5A66] px-0.5 block"
                >
                  Paper Name (Optional)
                </label>
                <input
                  id="additional-paper-title"
                  type="text"
                  maxLength={120}
                  disabled={busy}
                  value={paperTitle}
                  onChange={(e) => setPaperTitle(e.target.value)}
                  placeholder="e.g. Service Bill, Extended Warranty, Invoice"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#F0D5DC] bg-white text-xs font-semibold text-[#4A0D1D] placeholder:text-[#8F5A66]/55 focus:outline-none focus:border-[#881337] focus:ring-2 focus:ring-[#881337]/15 transition-all select-text"
                />
              </div>
            )}

            {/* 3 Iconic Maroon-Blush Source Tiles: Camera | Images/PDF | Add from a link */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setIsLinkDrawerOpen(false);
                  setLinkError(null);
                  setIsCameraOpen(true);
                }}
                className="rounded-2xl border border-[#F7E5E9] bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-4.5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              >
                <Camera className="w-5.5 h-5.5 text-[#881337] stroke-[1.9]" />
                <span className="text-[11.5px] font-black text-[#4A0D1D] text-center leading-tight">
                  Camera
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setIsLinkDrawerOpen(false);
                  setLinkError(null);
                  fileInputRef.current?.click();
                }}
                className="rounded-2xl border border-[#F7E5E9] bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-4.5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              >
                <Upload className="w-5.5 h-5.5 text-[#881337] stroke-[1.9]" />
                <span className="text-[11.5px] font-black text-[#4A0D1D] text-center leading-tight">
                  Images/PDF
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setLinkError(null);
                  setIsLinkDrawerOpen((prev) => !prev);
                }}
                className={cn(
                  "rounded-2xl border bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-4.5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation",
                  isLinkDrawerOpen
                    ? "border-[#881337] ring-2 ring-[#881337]/20"
                    : "border-[#F7E5E9]"
                )}
              >
                <Link2 className="w-5.5 h-5.5 text-[#881337] stroke-[1.9]" />
                <span className="text-[11.5px] font-black text-[#4A0D1D] text-center leading-tight">
                  Add from a link
                </span>
              </button>
            </div>

            {/* Inline Add from a Link Drawer */}
            {isLinkDrawerOpen && (
              <div className="bg-white rounded-[18px] border border-[#F7E5E9] p-3.5 shadow-[0_4px_18px_-6px_rgba(74,13,29,0.08)] space-y-2.5 animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <div className="w-6.5 h-6.5 rounded-lg bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center shrink-0">
                    <Link2 className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11.5px] font-black text-[#4A0D1D]">
                    Import PDF / Image from URL
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={linkInput}
                    disabled={busy}
                    onChange={(e) => {
                      setLinkInput(e.target.value);
                      setLinkError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleImportFromLink();
                      }
                    }}
                    placeholder="https://drive.google.com/... or direct PDF/image URL"
                    className="w-full sm:flex-1 h-10 px-3 rounded-xl border border-[#F7E5E9] bg-[#FDF6F7] text-xs font-semibold text-[#4A0D1D] placeholder:text-[#8F5A66]/55 focus:outline-none focus:bg-white focus:border-[#881337] focus:ring-2 focus:ring-[#881337]/15 transition-all select-text"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleImportFromLink()}
                    className="h-10 px-4 rounded-xl btn-gradient-maroon text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isFetchingLink ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Fetching...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Fetch &amp; Save</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[10.5px] text-[#8F5A66] font-medium leading-snug">
                  Supports direct JPG/PNG/WEBP/PDF links, Google Drive, or Dropbox share links.
                </p>

                {linkError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 flex items-start gap-2 text-[11px] text-rose-700 font-semibold">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span>{linkError}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Multi-Page Camera Scanner Modal */}
      <CameraScannerModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScanPages={async (files) => {
          setIsCameraOpen(false);
          await submitFiles(files);
        }}
        theme="amber"
      />
    </>
  );
}
