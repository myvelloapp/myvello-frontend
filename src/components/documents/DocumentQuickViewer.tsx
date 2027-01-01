"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  AlertCircle,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Eye,
  FileText,
} from "@/components/icons/SolarIcons";
import { documentService } from "@/services/documentService";
import { formatDocumentDate, getPresetMeta } from "@/lib/documents/presets";
import type { DocumentFileMeta, VaultDocument } from "@/types/document";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

interface DocumentSlide {
  key: string;
  file: DocumentFileMeta;
  pageNumber: number;
  totalPages: number;
  imageUrl: string;
}

interface FileLoadState {
  status: "loading" | "ready" | "error";
  slides: DocumentSlide[];
  blob?: Blob;
  errorMsg?: string;
}

interface DocumentQuickViewerProps {
  document: VaultDocument;
  files: DocumentFileMeta[];
  initialFileId?: number | null;
  onClose: () => void;
}

function isPdfFile(file: DocumentFileMeta, blob?: Blob): boolean {
  const mime = (blob?.type || file.mime_type || "").toLowerCase();
  const name = (file.original_filename || "").toLowerCase();
  return mime.includes("pdf") || name.endsWith(".pdf");
}

function getFileRoleLabel(file: DocumentFileMeta, idx: number, total: number): string {
  switch (file.file_role) {
    case "front":
      return "Front";
    case "back":
      return "Back";
    case "primary":
      return total > 1 ? "Main" : "Document";
    case "supporting":
      return `Attachment ${idx + 1}`;
    default:
      return total > 1 ? `File ${idx + 1}` : "Document";
  }
}

async function renderPdfToSlides(
  file: DocumentFileMeta,
  blob: Blob
): Promise<DocumentSlide[]> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const buffer = await blob.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await task.promise;
  const pageCount = Math.min(pdf.numPages, 20);
  const slides: DocumentSlide[] = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 1400;
    const scale = Math.min(2.2, Math.max(1.2, targetWidth / Math.max(baseViewport.width, 1)));
    const viewport = page.getViewport({ scale });

    const canvas = window.document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const imgBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
    );
    if (!imgBlob) continue;

    slides.push({
      key: `${file.id}-p${p}`,
      file,
      pageNumber: p,
      totalPages: pageCount,
      imageUrl: URL.createObjectURL(imgBlob),
    });
  }

  await task.destroy();
  if (slides.length === 0) {
    throw new Error("Could not render PDF pages");
  }
  return slides;
}

export function DocumentQuickViewer({
  document: doc,
  files,
  initialFileId,
  onClose,
}: DocumentQuickViewerProps) {
  const orderedFiles = useMemo(() => {
    const rank = (role: DocumentFileMeta["file_role"]) => {
      if (role === "primary" || role === "front") return 0;
      if (role === "back") return 1;
      if (role === "supporting") return 2;
      return 3;
    };
    return [...files].sort(
      (a, b) => rank(a.file_role) - rank(b.file_role) || a.id - b.id
    );
  }, [files]);

  const initialIdx = useMemo(() => {
    if (!initialFileId) return 0;
    const found = orderedFiles.findIndex((f) => f.id === initialFileId);
    return found >= 0 ? found : 0;
  }, [orderedFiles, initialFileId]);

  const [fileStates, setFileStates] = useState<Record<number, FileLoadState>>({});
  const [activeFileIndex, setActiveFileIndex] = useState(initialIdx);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const objectUrlsRef = useRef<string[]>([]);
  const touchStartXRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      nav.wakeLock
        ?.request("screen")
        .then((s) => {
          wakeLockSentinel = s;
        })
        .catch(() => {});
    }

    return () => {
      mountedRef.current = false;
      wakeLockSentinel?.release().catch(() => {});
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      objectUrlsRef.current = [];
    };
  }, []);

  const loadFile = useCallback(
    async (file: DocumentFileMeta) => {
      setFileStates((prev) => ({
        ...prev,
        [file.id]: { status: "loading", slides: [] },
      }));

      try {
        const blob = await documentService.fetchFileBlob(doc.id, file.id, false);
        let slides: DocumentSlide[];
        if (isPdfFile(file, blob)) {
          slides = await renderPdfToSlides(file, blob);
        } else {
          const url = URL.createObjectURL(blob);
          slides = [
            {
              key: `${file.id}-img`,
              file,
              pageNumber: 1,
              totalPages: 1,
              imageUrl: url,
            },
          ];
        }

        if (!mountedRef.current) {
          slides.forEach((s) => URL.revokeObjectURL(s.imageUrl));
          return;
        }
        slides.forEach((s) => objectUrlsRef.current.push(s.imageUrl));

        setFileStates((prev) => ({
          ...prev,
          [file.id]: { status: "ready", slides, blob },
        }));
      } catch {
        if (!mountedRef.current) return;
        setFileStates((prev) => ({
          ...prev,
          [file.id]: {
            status: "error",
            slides: [],
            errorMsg: "Could not load this document preview.",
          },
        }));
      }
    },
    [doc.id]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (orderedFiles.length === 0) return;
      const firstFile = orderedFiles[initialIdx] ?? orderedFiles[0];
      if (firstFile && !cancelled) {
        await loadFile(firstFile);
      }
      const rest = orderedFiles.filter((f) => f.id !== firstFile?.id);
      for (let i = 0; i < rest.length; i += 2) {
        if (cancelled) break;
        await Promise.all(rest.slice(i, i + 2).map((f) => loadFile(f)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderedFiles, initialIdx, loadFile]);

  const activeFile = orderedFiles[activeFileIndex];
  const activeState = activeFile ? fileStates[activeFile.id] : undefined;
  const activeSlides = activeState?.slides ?? [];
  const activeSlide = activeSlides[activePageIndex] ?? activeSlides[0] ?? null;

  const goPrev = useCallback(() => {
    setIsZoomed(false);
    if (activePageIndex > 0) {
      setActivePageIndex((p) => p - 1);
      return;
    }
    if (activeFileIndex > 0) {
      const prevIdx = activeFileIndex - 1;
      const prevFile = orderedFiles[prevIdx];
      const prevCount = fileStates[prevFile.id]?.slides.length ?? 1;
      setActiveFileIndex(prevIdx);
      setActivePageIndex(Math.max(0, prevCount - 1));
    }
  }, [activeFileIndex, activePageIndex, orderedFiles, fileStates]);

  const goNext = useCallback(() => {
    setIsZoomed(false);
    if (activePageIndex + 1 < activeSlides.length) {
      setActivePageIndex((p) => p + 1);
      return;
    }
    if (activeFileIndex + 1 < orderedFiles.length) {
      setActiveFileIndex((i) => i + 1);
      setActivePageIndex(0);
    }
  }, [activeFileIndex, activePageIndex, activeSlides.length, orderedFiles.length]);

  const canGoPrev = activeFileIndex > 0 || activePageIndex > 0;
  const canGoNext =
    activeFileIndex + 1 < orderedFiles.length || activePageIndex + 1 < activeSlides.length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, goPrev, goNext]);

  const handleDownloadActive = async () => {
    if (!activeFile) return;
    try {
      const blob =
        activeState?.blob ||
        (await documentService.fetchFileBlob(doc.id, activeFile.id, true));
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = activeFile.original_filename || doc.title;
      window.document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      // ignore
    }
  };

  const preset = getPresetMeta(doc.preset_type);
  const urgency = doc.lifecycle?.urgency_status;
  const targetDate = doc.lifecycle?.target_date;

  return (
    <div
      className="fixed inset-0 z-[140] bg-[#1C0F06]/96 backdrop-blur-md flex flex-col select-none animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Document Quick Viewer"
    >
      {/* Top Bar */}
      <header className="px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="hidden sm:flex w-9 h-9 rounded-xl bg-[#EA580C]/35 border border-amber-300/30 text-amber-100 flex-col items-center justify-center gap-0.5 shrink-0">
            <Eye className="w-3.5 h-3.5 stroke-[2.2]" />
            <span className="text-[6px] font-black tracking-wider leading-none">VIEW</span>
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/30 text-amber-100 text-[10px] font-black shrink-0">
                {preset.shortLabel}
              </span>
              <span className="text-xs sm:text-sm font-black text-white truncate">
                {doc.title}
              </span>
            </div>
            <p className="text-[10.5px] font-semibold text-amber-100/70 truncate">
              Quick View • {orderedFiles.length} File{orderedFiles.length === 1 ? "" : "s"}
              {doc.holder_name ? ` • ${doc.holder_name}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeSlide && (
            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              aria-label={isZoomed ? "Zoom out" : "Zoom in"}
              title={isZoomed ? "Zoom out" : "Zoom in"}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            </button>
          )}
          {activeFile && (
            <button
              type="button"
              onClick={handleDownloadActive}
              aria-label="Download original file"
              title="Download original"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document viewer"
            className="w-9 h-9 rounded-xl bg-white text-[#451A03] hover:bg-amber-50 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4.5 h-4.5 stroke-[2.4]" />
          </button>
        </div>
      </header>

      {/* One-Tap File Tabs (shown when multiple files exist) */}
      {orderedFiles.length > 1 && (
        <nav
          aria-label="Document files"
          className="border-b border-white/10 shrink-0"
        >
          <ScrollFadeRow scrollClassName="px-3.5 sm:px-6 py-2.5 flex items-center gap-2">
          {orderedFiles.map((file, idx) => {
            const isActive = idx === activeFileIndex;
            const label = getFileRoleLabel(file, idx, orderedFiles.length);
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => {
                  setIsZoomed(false);
                  setActiveFileIndex(idx);
                  setActivePageIndex(0);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shrink-0 border",
                  isActive
                    ? "bg-white text-[#451A03] border-white shadow-sm"
                    : "bg-white/10 text-amber-100/90 border-white/10 hover:bg-white/15"
                )}
              >
                <span>{label}</span>
                {fileStates[file.id]?.slides.length > 1 && (
                  <span
                    className={cn(
                      "text-[10px] font-black",
                      isActive ? "text-[#C2410C]" : "text-amber-200/75"
                    )}
                  >
                    ({fileStates[file.id].slides.length}p)
                  </span>
                )}
              </button>
            );
          })}
          </ScrollFadeRow>
        </nav>
      )}

      {/* Center One-by-One Slide Area */}
      <main
        className="flex-1 relative min-h-0 flex items-center justify-center overflow-hidden p-3 sm:p-6"
        onTouchStart={(e) => {
          if (isZoomed) return;
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (isZoomed || touchStartXRef.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const delta = endX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (delta > 50 && canGoPrev) goPrev();
          else if (delta < -50 && canGoNext) goNext();
        }}
      >
        <button
          type="button"
          onClick={goPrev}
          disabled={!canGoPrev}
          aria-label="Previous page"
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-25 text-white items-center justify-center cursor-pointer transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {!activeFile ? (
          <div className="text-center text-amber-100/80 space-y-2">
            <FileText className="w-10 h-10 mx-auto opacity-60" />
            <p className="text-sm font-bold">No files attached yet</p>
          </div>
        ) : !activeState || activeState.status === "loading" ? (
          <div className="flex flex-col items-center gap-3 text-amber-100/90">
            <Loader2 className="w-8 h-8 animate-spin text-amber-300" />
            <p className="text-xs font-bold">Decrypting &amp; preparing document...</p>
          </div>
        ) : activeState.status === "error" ? (
          <div className="max-w-sm w-full rounded-2xl bg-white/10 border border-white/15 p-6 text-center space-y-4">
            <AlertCircle className="w-9 h-9 text-amber-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-black text-white">Preview Unavailable</p>
              <p className="text-xs text-amber-100/75">
                {activeState.errorMsg || "Could not display this file."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => loadFile(activeFile)}
                className="h-9 px-4 rounded-xl bg-white text-[#451A03] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadActive}
                className="h-9 px-4 rounded-xl bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>
        ) : (
          activeSlide && (
            <div
              className={cn(
                "w-full h-full flex items-center justify-center",
                isZoomed ? "overflow-auto cursor-zoom-out" : "overflow-hidden cursor-zoom-in"
              )}
              onClick={() => setIsZoomed((z) => !z)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSlide.imageUrl}
                alt={`${doc.title} — Page ${activeSlide.pageNumber}`}
                className={cn(
                  "rounded-xl shadow-2xl bg-white transition-transform duration-200 select-none",
                  isZoomed
                    ? "max-w-none w-[160%] sm:w-[140%] h-auto"
                    : "max-w-full max-h-full object-contain"
                )}
                draggable={false}
              />
            </div>
          )
        )}

        <button
          type="button"
          onClick={goNext}
          disabled={!canGoNext}
          aria-label="Next page"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-25 text-white items-center justify-center cursor-pointer transition-all"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </main>

      {/* Bottom Info Bar */}
      {activeFile && (
        <footer className="px-3.5 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-white truncate">
                {getFileRoleLabel(activeFile, activeFileIndex, orderedFiles.length)}
              </span>
              {activeSlide && activeSlide.totalPages > 1 && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-amber-100 text-[10px] font-bold">
                  Page {activeSlide.pageNumber} of {activeSlide.totalPages}
                </span>
              )}
              {targetDate && (
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                    urgency === "expired"
                      ? "bg-rose-500/25 text-rose-200 border border-rose-400/30"
                      : urgency === "expiring_soon"
                      ? "bg-amber-500/25 text-amber-200 border border-amber-400/30"
                      : "bg-emerald-500/25 text-emerald-200 border border-emerald-400/30"
                  )}
                >
                  {urgency === "expired" ? "Expired" : "Valid till"}{" "}
                  {formatDocumentDate(targetDate)}
                </span>
              )}
            </div>
            {(doc.document_number_masked || doc.issuing_authority) && (
              <p className="text-[11px] font-medium text-amber-100/70 truncate mt-0.5">
                {[doc.document_number_masked, doc.issuing_authority].filter(Boolean).join(" • ")}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={goPrev}
              disabled={!canGoPrev}
              className="sm:hidden h-8 px-2.5 rounded-lg bg-white/10 disabled:opacity-30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <span className="text-xs font-black text-amber-200 tabular-nums px-1">
              {activeFileIndex + 1} / {orderedFiles.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={!canGoNext}
              className="sm:hidden h-8 px-2.5 rounded-lg bg-white/10 disabled:opacity-30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
