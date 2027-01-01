"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Share2,
  Mail,
  Link2,
  Check,
  FileText,
  Loader2,
  Send,
  ArrowLeft,
} from "@/components/icons/SolarIcons";
import { documentService } from "@/services/documentService";
import { formatFileSize, getPresetMeta } from "@/lib/documents/presets";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { cn } from "@/lib/utils";

interface ShareDocumentModalProps {
  document: VaultDocument | null;
  initialFileId?: number | null;
  onClose: () => void;
  onShared?: () => void;
}

const DEFAULT_LINK_EXPIRY_MINUTES = 60;

export function ShareDocumentModal({
  document: doc,
  initialFileId,
  onClose,
  onShared,
}: ShareDocumentModalProps) {
  const files = doc?.files || [];
  const [selectedFileId, setSelectedFileId] = useState<number | null>(
    initialFileId || files[0]?.id || null
  );
  const [activeAction, setActiveAction] = useState<
    null | "gmail" | "copy" | "other"
  >(null);
  const [showGmailForm, setShowGmailForm] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!doc) return;
    setSelectedFileId(initialFileId || doc.files?.[0]?.id || null);
    setActiveAction(null);
    setShowGmailForm(false);
    setRecipientEmail("");
    setCopiedLink(false);
    setStatusMsg(null);
  }, [doc, initialFileId]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, onClose]);

  if (!doc || typeof window === "undefined") return null;

  const activeFile: DocumentFileMeta | undefined =
    files.find((f) => f.id === selectedFileId) || files[0];
  const presetMeta = getPresetMeta(doc.preset_type);

  const canShareFilesNatively = async (fileObj: File) =>
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [fileObj] });

  const fetchDecryptedFile = async (): Promise<File | null> => {
    if (!activeFile) {
      setStatusMsg({ type: "error", text: "No file attached to share." });
      return null;
    }
    const blob = await documentService.fetchFileBlob(doc.id, activeFile.id, false);
    return new File(
      [blob],
      activeFile.original_filename || `${doc.title}.pdf`,
      { type: activeFile.mime_type || "application/octet-stream" }
    );
  };

  const triggerFileDownload = (fileObj: File) => {
    const url = URL.createObjectURL(fileObj);
    const a = window.document.createElement("a");
    a.href = url;
    a.download = fileObj.name;
    window.document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  // Gmail: dispatch the actual decrypted document file as an email attachment via backend
  const handleGmailSendFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFile || !recipientEmail.trim()) return;
    setActiveAction("gmail");
    setStatusMsg(null);
    try {
      await documentService.sendViaEmail(doc.id, {
        recipient_email: recipientEmail.trim(),
        file_id: activeFile.id,
      });
      setStatusMsg({
        type: "success",
        text: `Document file sent to ${recipientEmail.trim()}.`,
      });
      setRecipientEmail("");
      setShowGmailForm(false);
      onShared?.();
    } catch (err: unknown) {
      const eObj = err as { response?: { data?: { message?: string } } };
      setStatusMsg({
        type: "error",
        text: eObj.response?.data?.message || "Failed to send document attachment.",
      });
    } finally {
      setActiveAction(null);
    }
  };

  // Copy Link: ONLY option that creates & copies a temporary secure link
  const handleCopyLink = async () => {
    if (!activeFile) return;
    setActiveAction("copy");
    setStatusMsg(null);
    try {
      const res = await documentService.createShareLink(doc.id, {
        file_id: activeFile.id,
        expires_in_minutes: DEFAULT_LINK_EXPIRY_MINUTES,
        share_channel: "secure_link",
      });
      await navigator.clipboard.writeText(res.share_url);
      setCopiedLink(true);
      onShared?.();
      setStatusMsg({ type: "success", text: "Secure link copied to clipboard." });
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setStatusMsg({ type: "error", text: "Failed to copy secure link." });
    } finally {
      setActiveAction(null);
    }
  };

  // Share via Other Apps: sends actual document file via Web Share API (Telegram, Signal, Slack, etc.)
  const handleOtherAppsShare = async () => {
    if (!activeFile) return;
    setActiveAction("other");
    setStatusMsg(null);
    try {
      const fileObj = await fetchDecryptedFile();
      if (!fileObj) return;

      if (await canShareFilesNatively(fileObj)) {
        await navigator.share({
          title: doc.title,
          files: [fileObj],
        });
        await documentService
          .logClientShare(doc.id, { file_id: activeFile.id, share_channel: "native_share" })
          .catch(() => {});
        onShared?.();
      } else if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const res = await documentService.createShareLink(doc.id, {
          file_id: activeFile.id,
          expires_in_minutes: DEFAULT_LINK_EXPIRY_MINUTES,
          share_channel: "secure_link",
        });
        await navigator.share({
          title: doc.title,
          url: res.share_url,
        });
        onShared?.();
      } else {
        // Fallback: download the real document file so user can send it anywhere (Telegram, etc.)
        triggerFileDownload(fileObj);
        setStatusMsg({
          type: "info",
          text: "Browser share sheet unavailable. Document downloaded to share in any app.",
        });
      }
    } catch (err: unknown) {
      const e = err as { name?: string };
      if (e?.name !== "AbortError") {
        setStatusMsg({ type: "error", text: "Could not open share options." });
      }
    } finally {
      setActiveAction(null);
    }
  };

  const isBusy = activeAction !== null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-popup-backdrop"
        onClick={onClose}
      />

      {/* Matches Myvello standard modal/sheet geometry in Documents amber theme */}
      <div className="relative z-10 w-full sm:max-w-[400px] bg-[#FFF8F1] rounded-t-[28px] sm:rounded-[28px] border border-amber-200/70 shadow-2xl overflow-hidden animate-sheet-up max-h-[90dvh] flex flex-col">
        {/* Mobile drag handle */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-amber-900/15" />
        </div>

        {/* Clean Header (matches EMI modal standard, amber theme) */}
        <div className="px-5 pt-3.5 sm:pt-5 pb-3.5 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[19px] font-black text-[#451A03] leading-tight tracking-tight">
              Share Document
            </h3>
            <p className="text-[12.5px] font-medium text-slate-500 mt-0.5 truncate">
              Send{" "}
              <span className="font-bold text-[#C2410C]">{doc.title}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-9 h-9 rounded-[12px] bg-white hover:bg-amber-50 border border-white text-[#78350F] shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inner White Card (exact EMI modal structure) */}
        <div className="px-5 pb-4 space-y-3 overflow-y-auto">
          <div className="bg-white rounded-[22px] border border-amber-100 shadow-[0_2px_14px_-4px_rgba(120,53,15,0.06)] overflow-hidden">
            {/* Document Summary Header */}
            <div className="px-4 py-3.5 flex items-center gap-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-[#EA580C] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-extrabold text-[#451A03] truncate">
                  {activeFile?.original_filename || doc.title}
                </p>
                <p className="text-[11px] font-semibold text-slate-400 truncate">
                  {presetMeta.shortLabel}
                  {activeFile ? ` • ${formatFileSize(activeFile.file_size_bytes)}` : ""}
                </p>
              </div>
            </div>

            {/* File selector when multiple attachments exist */}
            {files.length > 1 && (
              <div className="px-4 py-2.5 flex flex-wrap gap-1.5 bg-amber-50/35 border-b border-slate-100">
                {files.map((f) => {
                  const active = activeFile?.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSelectedFileId(f.id);
                        setStatusMsg(null);
                      }}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer truncate max-w-[160px]",
                        active
                          ? "bg-[#FFF4DB] text-[#9A3412] border-amber-300"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-amber-50/50"
                      )}
                    >
                      {f.original_filename}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Options OR Inline Gmail Attachment Input */}
            {showGmailForm ? (
              <form onSubmit={handleGmailSendFile} className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGmailForm(false);
                      setStatusMsg(null);
                    }}
                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Back to share options"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <div>
                    <p className="text-xs font-extrabold text-[#451A03]">
                      Send file via Gmail
                    </p>
                    <p className="text-[10.5px] font-medium text-slate-400">
                      Original document is sent as an attachment
                    </p>
                  </div>
                </div>

                <input
                  type="email"
                  required
                  autoFocus
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="recipient@gmail.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#EA580C] text-xs font-semibold text-[#451A03] focus:outline-none transition-colors"
                />

                <button
                  type="submit"
                  disabled={!activeFile || isBusy || !recipientEmail.trim()}
                  className="w-full h-10 rounded-full btn-gradient-amber text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                >
                  {activeAction === "gmail" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {activeAction === "gmail" ? "Sending File..." : "Send Document"}
                  </span>
                </button>
              </form>
            ) : (
              <div className="p-3.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!activeFile || isBusy}
                  onClick={() => {
                    setShowGmailForm(true);
                    setStatusMsg(null);
                  }}
                  className="py-3.5 px-3 rounded-2xl bg-rose-50/75 hover:bg-rose-50 border border-rose-200/80 text-rose-800 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                >
                  <Mail className="w-5 h-5 text-rose-600" />
                  <span className="text-xs font-bold leading-none">Gmail</span>
                </button>

                <button
                  type="button"
                  disabled={!activeFile || isBusy}
                  onClick={handleCopyLink}
                  className="py-3.5 px-3 rounded-2xl bg-amber-50/80 hover:bg-amber-100/70 border border-amber-200/80 text-[#9A3412] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                >
                  {activeAction === "copy" ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                  ) : copiedLink ? (
                    <Check className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Link2 className="w-5 h-5 text-[#EA580C]" />
                  )}
                  <span className="text-xs font-bold leading-none">
                    {copiedLink ? "Copied!" : "Copy Link"}
                  </span>
                </button>
              </div>
            )}
          </div>

          {statusMsg && (
            <p
              className={cn(
                "text-[11.5px] font-bold rounded-xl px-3.5 py-2 border",
                statusMsg.type === "error"
                  ? "text-rose-700 bg-rose-50 border-rose-200"
                  : statusMsg.type === "success"
                  ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                  : "text-[#9A3412] bg-amber-50 border-amber-200/90"
              )}
            >
              {statusMsg.text}
            </p>
          )}
        </div>

        {/* Footer Primary CTA (matches EMI modal footer bar) */}
        <div className="px-5 py-3.5 border-t border-amber-200/60 bg-white/60 shrink-0">
          <button
            type="button"
            disabled={!activeFile || isBusy}
            onClick={handleOtherAppsShare}
            className="w-full h-11 rounded-full btn-gradient-amber text-white text-sm font-extrabold shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {activeAction === "other" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            <span>Share via Other Apps</span>
          </button>
        </div>
      </div>
    </div>,
    window.document.body
  );
}
