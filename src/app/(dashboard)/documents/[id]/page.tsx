"use client";

import React, { useCallback, useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import {
  ArrowLeft,
  Loader2,
  X,
  Upload,
  RefreshCw,
  Trash2,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BrandLogo } from "@/components/common/BrandLogo";
import {
  DocumentDetailTopBar,
  DocumentDetailHeroCard,
  DocumentKpiCardsRow,
} from "@/components/documents/DocumentDetailSections";
import { DocumentDetailTabsCard } from "@/components/documents/DocumentDetailTabsCard";
import { DocumentQuickViewer } from "@/components/documents/DocumentQuickViewer";
import { documentService } from "@/services/documentService";
import {
  dedupeRequest,
  getQuickCache,
  listenQuickSync,
  setQuickCache,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import {
  generateDocumentThumbnail,
  validateDocumentFile,
} from "@/lib/documents/documentThumbnail";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";

const ShareDocumentModal = dynamic(
  () => import("@/components/documents/ShareDocumentModal").then((m) => m.ShareDocumentModal),
  { ssr: false }
);

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();
  const docId = Number(params.id);

  const [doc, setDoc] = useState<VaultDocument | null>(() =>
    !Number.isNaN(docId) ? getQuickCache<VaultDocument>(`doc_detail:${docId}`) ?? null : null
  );
  const [isLoading, setIsLoading] = useState(() =>
    !Number.isNaN(docId) ? !getQuickCache<VaultDocument>(`doc_detail:${docId}`) : true
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);

  const [selectedFileId, setSelectedFileId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [revealNumber, setRevealNumber] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  // Renew / Upload New Version State
  const renewInputRef = useRef<HTMLInputElement>(null);
  const [renewFile, setRenewFile] = useState<File | null>(null);
  const [renewThumb, setRenewThumb] = useState<File | null>(null);
  const [renewIssueDate, setRenewIssueDate] = useState("");
  const [renewExpiryDate, setRenewExpiryDate] = useState("");
  const [renewNextDate, setRenewNextDate] = useState("");
  const [isScanningRenew, setIsScanningRenew] = useState(false);
  const [renewExtractedUpdates, setRenewExtractedUpdates] = useState<Partial<VaultDocument>>({});
  const [isRenewing, setIsRenewing] = useState(false);

  const loadDoc = useCallback(async (isSilent = false) => {
    if (!docId || Number.isNaN(docId)) {
      setErrorMsg("Invalid document ID.");
      setIsLoading(false);
      return;
    }
    const cacheKey = `doc_detail:${docId}`;
    const cached = getQuickCache<VaultDocument>(cacheKey);
    if (cached && !isSilent) {
      setDoc(cached);
      setIsLoading(false);
    }
    try {
      const data = await dedupeRequest(cacheKey, () => documentService.getDocument(docId));
      setQuickCache(cacheKey, data);
      lastFetchAtRef.current = Date.now();
      setDoc(data);
      setSelectedFileId((prev) => {
        if (prev && data.all_files?.some((f) => f.id === prev)) return prev;
        return data.files?.[0]?.id ?? data.all_files?.[0]?.id ?? null;
      });
      setRenewIssueDate((prev) => prev || new Date().toISOString().slice(0, 10));
      setRenewExpiryDate((prev) => prev || data.expiry_date || "");
      setRenewNextDate((prev) => prev || data.next_renewal_date || "");
    } catch {
      if (!cached) {
        setErrorMsg("Document not found or access denied.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    loadDoc();
  }, [loadDoc]);

  useEffect(() => {
    const unsub = listenQuickSync(["documents"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void loadDoc(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadDoc(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadDoc]);

  const allFiles: DocumentFileMeta[] = doc?.all_files || doc?.files || [];
  const activeFile = allFiles.find((f) => f.id === selectedFileId) || allFiles[0] || null;
  const currentFiles = allFiles.filter((f) => f.is_current !== false);
  const archivedFiles = allFiles.filter((f) => f.is_current === false);

  const activeDocId = doc?.id ?? null;
  const activeFileId = activeFile?.id ?? null;

  // Fetch decrypted full image / PDF preview blob ONLY when document or selected file ID actually changes
  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    if (!activeDocId || !activeFileId) {
      setPreviewUrl(null);
      return;
    }

    setLoadingPreview(true);
    documentService
      .fetchFileBlob(activeDocId, activeFileId, false)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPreviewUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [activeDocId, activeFileId]);

  const handleDownload = async () => {
    if (!doc || !activeFile) return;
    setDownloading(true);
    try {
      const blob = await documentService.fetchFileBlob(doc.id, activeFile.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = activeFile.original_filename || doc.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("Document downloaded");
      loadDoc();
    } catch {
      showToast("Failed to download document");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async (label: string, val?: string | null) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      showToast(`${label} copied`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      showToast("Failed to copy");
    }
  };

  const handleCopyLink = async () => {
    if (!doc || !activeFile) return;
    setCopyingLink(true);
    try {
      const res = await documentService.createShareLink(doc.id, {
        file_id: activeFile.id,
        expires_in_minutes: 60,
        share_channel: "secure_link",
      });
      await navigator.clipboard.writeText(res.share_url);
      setLinkCopied(true);
      showToast("Secure share link copied");
      loadDoc();
      setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      showToast("Failed to copy secure link");
    } finally {
      setCopyingLink(false);
    }
  };

  const handleDirectShare = async () => {
    if (!doc || !activeFile) return;
    setSharing(true);
    try {
      const blob = await documentService.fetchFileBlob(doc.id, activeFile.id, false);
      const fileObj = new File(
        [blob],
        activeFile.original_filename || `${doc.title}.pdf`,
        { type: activeFile.mime_type || "application/octet-stream" }
      );

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [fileObj] })
      ) {
        await navigator.share({ title: doc.title, files: [fileObj] });
        await documentService
          .logClientShare(doc.id, { file_id: activeFile.id, share_channel: "native_share" })
          .catch(() => {});
        loadDoc();
      } else if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const res = await documentService.createShareLink(doc.id, {
          file_id: activeFile.id,
          expires_in_minutes: 60,
          share_channel: "secure_link",
        });
        await navigator.share({ title: doc.title, url: res.share_url });
        loadDoc();
      } else {
        setIsShareOpen(true);
      }
    } catch (err: unknown) {
      const e = err as { name?: string };
      if (e?.name !== "AbortError") {
        setIsShareOpen(true);
      }
    } finally {
      setSharing(false);
    }
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc || !renewFile) return;
    setIsRenewing(true);
    try {
      let updated = await documentService.uploadAdditionalFiles(doc.id, {
        files: [renewFile],
        thumbnails: [renewThumb],
        file_roles: ["primary"],
        is_renewal: true,
        issue_date: renewIssueDate || undefined,
        expiry_date: renewExpiryDate || undefined,
        next_renewal_date: renewNextDate || undefined,
      });

      const mergedUpdates: Partial<VaultDocument> = {
        ...renewExtractedUpdates,
        ...(renewIssueDate ? { issue_date: renewIssueDate } : {}),
        ...(renewExpiryDate ? { expiry_date: renewExpiryDate } : {}),
        ...(renewNextDate ? { next_renewal_date: renewNextDate } : {}),
      };
      if (Object.keys(renewExtractedUpdates).length > 0) {
        updated = await documentService.updateDocument(doc.id, mergedUpdates);
      }

      setDoc(updated);
      setSelectedFileId(updated.files?.[0]?.id ?? null);
      setIsRenewOpen(false);
      setRenewFile(null);
      setRenewThumb(null);
      setRenewExtractedUpdates({});
      showToast(
        Object.keys(renewExtractedUpdates).length > 0
          ? "Renewed copy saved & document details updated!"
          : "Renewed copy saved & previous version archived!"
      );
    } catch {
      showToast("Failed to save renewed copy");
    } finally {
      setIsRenewing(false);
    }
  };

  const handleArchiveRestore = async () => {
    if (!doc) return;
    setIsArchiving(true);
    try {
      if (doc.status === "archived") {
        await documentService.restoreDocument(doc.id);
        showToast("Restored to active vault");
      } else {
        await documentService.archiveDocument(doc.id);
        showToast("Document archived");
      }
      loadDoc();
    } catch {
      showToast("Failed to update status");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRevokeShareLink = async (shareId: number) => {
    if (!doc) return;
    try {
      await documentService.revokeShareLink(doc.id, shareId);
      showToast("Share link revoked");
      loadDoc();
    } catch {
      showToast("Could not revoke link");
    }
  };

  const handleDelete = async () => {
    if (!doc) return;
    setIsDeleting(true);
    try {
      await documentService.deleteDocument(doc.id);
      showToast("Document permanently deleted");
      router.replace("/documents");
    } catch {
      showToast("Failed to delete document");
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="min-h-screen min-h-dvh flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="mb-4 flex items-center justify-center">
            <BrandLogo className="h-10 w-auto" href="" theme="document" />
          </div>
          <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500">
            <span className="w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin border-orange-500" />
            <span>Decrypting vault document...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (errorMsg || !doc) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-black text-[#451A03]">{errorMsg || "Document not found"}</h1>
          <Link
            href="/documents"
            className="inline-flex h-10 px-5 rounded-full btn-gradient-amber text-white text-xs font-black items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Documents</span>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const vaultLabel =
    doc.ownership_type === "family_shared" && doc.family?.name
      ? doc.family.name
      : "Documents Vault";

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button (Exact match to EMI Detail Page) */}
      <header className="hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none animate-popup-enter">
        <button
          type="button"
          onClick={() => goBack({ fallback: "/documents" })}
          aria-label="Close popup and return to previous page"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-[#451A03] shadow-[0_4px_16px_-4px_rgba(120,53,15,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-amber-200"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 overflow-x-clip select-none">
        {/* 1. Minimalist Top Bar (Matches EmiDetailTopBar) */}
        <DocumentDetailTopBar
          vaultLabel={vaultLabel}
          isFamilyShared={doc.ownership_type === "family_shared"}
          canEdit={Boolean(doc.can_edit)}
          isArchived={doc.status === "archived"}
          hasFile={Boolean(activeFile)}
          isDownloading={downloading}
          isCopyingLink={copyingLink}
          linkCopied={linkCopied}
          isSharing={sharing}
          isArchiving={isArchiving}
          onBack={() => goBack({ fallback: "/documents" })}
          onQuickView={() => setIsQuickViewOpen(true)}
          onEdit={() => router.push(`/documents/new?edit=${doc.id}`)}
          onDownload={handleDownload}
          onCopyLink={handleCopyLink}
          onShare={handleDirectShare}
          onOpenRenew={() => setIsRenewOpen(true)}
          onToggleArchive={handleArchiveRestore}
          onDelete={() => setIsDeleteOpen(true)}
        />

        {/* 2. Hero Summary Card (Matches EmiDetailHeroCard) */}
        <DocumentDetailHeroCard
          doc={doc}
          activeFile={activeFile}
          revealNumber={revealNumber}
          copiedField={copiedField}
          onToggleReveal={() => setRevealNumber((v) => !v)}
          onCopy={handleCopy}
        />

        {/* 3. Swipeable KPI Strip / Desktop 4-Col Grid (Matches LoanKpiCardsRow) */}
        <DocumentKpiCardsRow
          doc={doc}
          activeFilesCount={currentFiles.length}
          archivedFilesCount={archivedFiles.length}
        />

        {/* Prominent Renew Action — shown ONLY when document has expired */}
        {doc.can_edit && doc.lifecycle?.urgency_status === "expired" && (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50/75 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_14px_-4px_rgba(225,29,72,0.12)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-black text-rose-800 leading-tight">
                  Document Expired
                </p>
                <p className="text-[11px] font-semibold text-rose-700/85 truncate mt-0.5">
                  Upload the renewed copy to automatically update details &amp; archive the old file
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsRenewOpen(true)}
              className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-[0.98] shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Renew &amp; Upload</span>
            </button>
          </div>
        )}

        {/* 4. Unified 3-Tab Card: Preview / Files & Versions / Details (Matches EmiDetailTabsCard) */}
        <DocumentDetailTabsCard
          doc={doc}
          activeFile={activeFile}
          currentFiles={currentFiles}
          archivedFiles={archivedFiles}
          previewUrl={previewUrl}
          loadingPreview={loadingPreview}
          revealNumber={revealNumber}
          copiedField={copiedField}
          onSelectFile={setSelectedFileId}
          onToggleReveal={() => setRevealNumber((v) => !v)}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onShare={handleDirectShare}
          onOpenRenew={() => setIsRenewOpen(true)}
          onRevokeShareLink={handleRevokeShareLink}
        />
      </div>

      {/* Share Fallback Modal (only for browsers without Web Share API) */}
      {isShareOpen && (
        <ShareDocumentModal
          document={doc}
          initialFileId={activeFile?.id}
          onClose={() => setIsShareOpen(false)}
          onShared={loadDoc}
        />
      )}

      {/* Renew / Upload New Version Modal (Cream Sheet Standard) */}
      {isRenewOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-popup-backdrop"
            onClick={() => setIsRenewOpen(false)}
          />
          <form
            onSubmit={handleRenewSubmit}
            className="relative z-10 w-full sm:max-w-md bg-[#FFF8F1] rounded-t-[28px] sm:rounded-[28px] border border-amber-200/70 shadow-2xl overflow-hidden animate-sheet-up max-h-[90dvh] flex flex-col"
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <div className="w-10 h-1 rounded-full bg-amber-900/15" />
            </div>

            <div className="px-5 pt-3.5 sm:pt-5 pb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[19px] font-black text-[#451A03] leading-tight">
                  Upload Renewed Copy
                </h3>
                <p className="text-[12px] font-medium text-slate-500 mt-0.5">
                  Previous file is safely archived in version history
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRenewOpen(false)}
                className="w-9 h-9 rounded-full bg-white hover:bg-amber-50 border border-amber-200/70 text-[#78350F] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pb-4 space-y-3 overflow-y-auto">
              <div className="bg-white rounded-[22px] border border-amber-100 p-4 space-y-3">
                <button
                  type="button"
                  onClick={() => renewInputRef.current?.click()}
                  className="w-full py-5 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/40 hover:bg-amber-50 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload className="w-5 h-5 text-[#EA580C]" />
                  <span className="text-xs font-bold text-[#451A03]">
                    {renewFile ? renewFile.name : "Choose PDF or Image"}
                  </span>
                </button>
                <input
                  ref={renewInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const err = validateDocumentFile(f);
                    if (err) {
                      showToast(err);
                      return;
                    }
                    setRenewFile(f);
                    setRenewExtractedUpdates({});
                    const thumb = await generateDocumentThumbnail(f).catch(() => null);
                    setRenewThumb(thumb?.thumbnailFile ?? null);

                    // Auto-scan renewed copy with AI to fill new dates & update document details
                    setIsScanningRenew(true);
                    try {
                      const res = await documentService.analyzeDocumentsWithAi<Record<string, unknown>>([f]);
                      const ext = res?.data && typeof res.data === "object" ? res.data : null;
                      if (ext) {
                        const updates: Partial<VaultDocument> = {};
                        const str = (key: string) => {
                          const v = ext[key];
                          return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
                        };
                        const isIsoDate = (v: string | null) => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

                        const issueDate = str("issue_date");
                        const expiryDate = str("expiry_date");
                        const nextDate = str("next_renewal_date");
                        if (isIsoDate(issueDate)) {
                          setRenewIssueDate(issueDate!);
                          updates.issue_date = issueDate!;
                        }
                        if (isIsoDate(expiryDate)) {
                          setRenewExpiryDate(expiryDate!);
                          updates.expiry_date = expiryDate!;
                        }
                        if (isIsoDate(nextDate)) {
                          setRenewNextDate(nextDate!);
                          updates.next_renewal_date = nextDate!;
                        }

                        const holderName = str("holder_name");
                        const authority = str("issuing_authority");
                        const docNo = str("document_number");
                        if (holderName) updates.holder_name = holderName;
                        if (authority) updates.issuing_authority = authority;
                        if (docNo) updates.document_number = docNo;
                        if (Array.isArray(ext.metadata) && ext.metadata.length > 0) {
                          updates.metadata = ext.metadata as VaultDocument["metadata"];
                        }
                        setRenewExtractedUpdates(updates);
                      }
                    } catch {
                      // Graceful fallback when AI scan is unavailable
                    } finally {
                      setIsScanningRenew(false);
                    }
                  }}
                />

                {isScanningRenew && (
                  <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center gap-2 text-[11px] font-bold text-[#9A3412]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Scanning with AI to auto-fill renewed details...</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-500">Issue Date</label>
                    <input
                      type="date"
                      value={renewIssueDate}
                      onChange={(e) => setRenewIssueDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#451A03]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-500">New Expiry Date</label>
                    <input
                      type="date"
                      value={renewExpiryDate}
                      onChange={(e) => setRenewExpiryDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#451A03]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-amber-200/60 bg-white/60">
              <button
                type="submit"
                disabled={!renewFile || isRenewing}
                className="w-full h-11 rounded-full btn-gradient-amber text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isRenewing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>{isRenewing ? "Saving Version..." : "Save Renewed Copy"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal (Cream Sheet Standard) */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-popup-backdrop"
            onClick={() => setIsDeleteOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-sm bg-[#FFF8F1] rounded-t-[28px] sm:rounded-[28px] border border-amber-200/70 shadow-2xl overflow-hidden animate-sheet-up">
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <div className="w-10 h-1 rounded-full bg-amber-900/15" />
            </div>

            <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[19px] font-black text-[#451A03]">Delete Document?</h3>
                <p className="text-[12px] font-medium text-slate-500 mt-0.5">
                  Permanently remove <span className="font-bold text-[#C2410C]">{doc.title}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="w-9 h-9 rounded-full bg-white hover:bg-amber-50 border border-amber-200/70 text-[#78350F] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pb-4">
              <div className="bg-white rounded-[20px] border border-rose-100 p-3.5 text-xs font-medium text-slate-600">
                All encrypted files, archived versions, and active share links for this document will be permanently deleted.
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-amber-200/60 bg-white/60 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="flex-1 h-10 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="flex-1 h-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>{isDeleting ? "Deleting..." : "Yes, Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isQuickViewOpen && (
        <DocumentQuickViewer
          document={doc}
          files={currentFiles}
          initialFileId={activeFile?.id}
          onClose={() => setIsQuickViewOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
