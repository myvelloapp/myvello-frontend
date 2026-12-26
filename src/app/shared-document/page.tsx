"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import { BrandLogo } from "@/components/common/BrandLogo";
import { formatFileSize } from "@/lib/documents/presets";
import {
  buildCombinedVehiclePapersPdf,
  triggerBrowserDownload,
} from "@/lib/vehicles/pdfPack";

interface SharedDocFile {
  id: number;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
}

interface SharedDocumentMeta {
  title: string;
  holder_name?: string | null;
  preset_type: string;
  shared_by?: string | null;
  mime_type: string;
  file_size_bytes: number;
  original_filename: string;
  expires_at?: string | null;
  remaining_views?: number | null;
  files?: SharedDocFile[];
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

function SharedDocumentContent() {
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") || "";

  const [meta, setMeta] = useState<SharedDocumentMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Invalid share link. Token is missing.");
      setIsLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/shared-documents/resolve?token=${encodeURIComponent(token)}`
        );
        const json = await res.json();
        if (!active) return;
        if (!res.ok || !json?.success) {
          setError(
            json?.message ||
              "This temporary document link has expired, reached its view limit, or been revoked."
          );
        } else {
          setMeta(json.data);
        }
      } catch {
        if (active) setError("Unable to load shared document right now.");
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const files: SharedDocFile[] =
    meta?.files && meta.files.length > 0
      ? meta.files
      : meta
      ? [
          {
            id: 0,
            original_filename: meta.original_filename,
            mime_type: meta.mime_type,
            file_size_bytes: meta.file_size_bytes,
          },
        ]
      : [];

  const getStreamUrl = (fileId: number, download: boolean) => {
    const base = `${API_BASE}/shared-documents/stream?token=${encodeURIComponent(token)}`;
    const withFile = fileId > 0 ? `${base}&file_id=${fileId}` : base;
    return download ? `${withFile}&download=1` : withFile;
  };

  const handleDownloadAllPdf = async () => {
    if (!meta || files.length === 0 || isDownloadingAll) return;
    setIsDownloadingAll(true);
    try {
      const items = await Promise.all(
        files.map(async (f, idx) => {
          const url = getStreamUrl(f.id, false);
          const res = await fetch(url);
          const bytes = await res.arrayBuffer();
          return {
            label: `Page ${idx + 1}`,
            mimeType: f.mime_type || res.headers.get("content-type") || "application/pdf",
            filename: f.original_filename || `page-${idx + 1}.pdf`,
            bytes,
          };
        })
      );
      const pdfBlob = await buildCombinedVehiclePapersPdf(items);
      const safeTitle = (meta.title || "Document").replace(/[^A-Za-z0-9_-]+/g, "_");
      triggerBrowserDownload(pdfBlob, `${safeTitle}.pdf`);
    } finally {
      setIsDownloadingAll(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFFCF5] flex flex-col items-center justify-center p-6 gap-4 text-center">
        <BrandLogo className="h-11 w-auto animate-pulse" theme="document" href="" />
        <div className="flex items-center gap-2 text-xs font-bold text-[#9A3412]">
          <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
          <span>Loading verified document...</span>
        </div>
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="min-h-screen bg-[#FFFCF5] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <BrandLogo className="h-10 w-auto" theme="document" href="/" />
        <div className="max-w-sm w-full bg-white rounded-[24px] border border-amber-200 p-6 shadow-sm space-y-2.5">
          <AlertCircle className="w-9 h-9 text-rose-600 mx-auto" />
          <h1 className="text-base font-black text-[#451A03]">Link Unavailable</h1>
          <p className="text-xs font-medium text-amber-900/70">
            {error || "This temporary link is invalid or has expired."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFCF5] py-6 px-4 sm:py-10">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Brand Header (Exact match to /shared-vehicle) */}
        <div className="flex items-center justify-between gap-3 px-1">
          <BrandLogo className="h-8.5 w-auto" theme="document" href="/" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Read-Only Link</span>
          </span>
        </div>

        {/* Document Summary Card */}
        <div className="bg-white rounded-[24px] border border-amber-200/90 shadow-[0_8px_28px_-8px_rgba(120,53,15,0.12)] overflow-hidden">
          <div className="p-4 sm:p-5 bg-gradient-to-b from-white to-[#FFF4DB]/60 border-b border-amber-200/75 flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white border border-amber-200 text-[#C2410C] flex items-center justify-center shrink-0">
              <FileText className="w-7 h-7" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <h1 className="text-base font-black text-[#451A03] truncate">{meta.title}</h1>
              {meta.holder_name && (
                <p className="text-xs font-bold text-[#9A3412] truncate">{meta.holder_name}</p>
              )}
              <p className="text-[11px] font-semibold text-amber-900/70">
                {meta.shared_by ? `Shared by ${meta.shared_by}` : "Temporary link"}
                {meta.expires_at
                  ? ` • Expires ${new Date(meta.expires_at).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : ""}
              </p>
            </div>
          </div>

          {/* Shared Files / Pages List */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-900/75">
                Verified Pages ({files.length})
              </h2>
              {files.length > 1 && (
                <button
                  type="button"
                  disabled={isDownloadingAll}
                  onClick={handleDownloadAllPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full btn-gradient-amber text-white text-[11px] font-extrabold cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isDownloadingAll ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3" />
                  )}
                  <span>Download All PDF</span>
                </button>
              )}
            </div>

            {files.map((f, idx) => {
              const viewUrl = getStreamUrl(f.id, false);
              const dlUrl = getStreamUrl(f.id, true);
              const isPdf = (f.mime_type || "").toLowerCase().includes("pdf");

              return (
                <div
                  key={f.id || idx}
                  className="px-3.5 py-3 rounded-2xl bg-[#FFFBF5] border border-amber-200/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white border border-amber-200/80 text-[#C2410C] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#451A03] truncate">
                        {files.length > 1 ? `Page ${idx + 1}` : meta.title}
                      </p>
                      <p className="text-[10.5px] font-semibold text-amber-900/70 truncate">
                        {f.original_filename || (isPdf ? "PDF Document" : "Image file")}
                        {f.file_size_bytes ? ` • ${formatFileSize(f.file_size_bytes)}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-full bg-white hover:bg-amber-50 border border-amber-200 text-[#C2410C] flex items-center justify-center transition-colors"
                      title="View page"
                      aria-label="View page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={dlUrl}
                      className="w-8 h-8 rounded-full bg-white hover:bg-amber-50 border border-amber-200 text-[#C2410C] flex items-center justify-center transition-colors"
                      title="Download page"
                      aria-label="Download page"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[10.5px] font-semibold text-amber-900/60">
          Protected with AES-256 encryption • Powered by Myvello Vault
        </p>
      </div>
    </div>
  );
}

export default function SharedDocumentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFFCF5] flex flex-col items-center justify-center p-6 gap-4">
          <BrandLogo className="h-11 w-auto animate-pulse" theme="document" href="" />
          <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
        </div>
      }
    >
      <SharedDocumentContent />
    </Suspense>
  );
}
