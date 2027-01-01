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
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { vehicleService } from "@/services/vehicleService";
import {
  VEHICLE_CLASS_META,
  VEHICLE_DOC_META,
  formatVehicleDate,
  getVehicleDisplayTitle,
} from "@/lib/vehicles/presets";
import type { Vehicle, VehicleDocType, VehicleDocumentItem } from "@/types/vehicle";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

interface InspectionSlide {
  key: string;
  doc: VehicleDocumentItem;
  pageNumber: number;
  totalPages: number;
  imageUrl: string;
}

interface DocLoadState {
  status: "loading" | "ready" | "error";
  slides: InspectionSlide[];
  blob?: Blob;
  errorMsg?: string;
}

interface VehicleInspectionViewerProps {
  vehicle: Vehicle;
  documents: VehicleDocumentItem[];
  initialDocId?: number | null;
  mode?: "mvd" | "paper";
  headerTitle?: string;
  onClose: () => void;
}

function getExpiryDateForDoc(vehicle: Vehicle, doc: VehicleDocumentItem): string | null {
  if (doc.expiry_date) return doc.expiry_date;
  switch (doc.doc_type) {
    case "rc":
      return vehicle.rc_valid_upto || null;
    case "insurance":
      return vehicle.insurance_valid_upto || null;
    case "puc":
      return vehicle.puc_valid_upto || null;
    case "fitness":
      return vehicle.fitness_valid_upto || null;
    case "permit":
      return vehicle.permit_valid_upto || null;
    case "tax":
      return vehicle.tax_valid_upto || null;
    default:
      return null;
  }
}

function getDocStatus(expiryDate: string | null): "valid" | "expiring" | "expired" | "unknown" {
  if (!expiryDate) return "unknown";
  const target = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return "unknown";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "valid";
}

function isPdfDoc(doc: VehicleDocumentItem, blob?: Blob): boolean {
  const mime = (blob?.type || doc.mime_type || "").toLowerCase();
  const name = (doc.original_filename || "").toLowerCase();
  return mime.includes("pdf") || name.endsWith(".pdf");
}

async function renderPdfToSlides(
  doc: VehicleDocumentItem,
  blob: Blob
): Promise<InspectionSlide[]> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const buffer = await blob.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await task.promise;
  const pageCount = Math.min(pdf.numPages, 20);
  const slides: InspectionSlide[] = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 1400;
    const scale = Math.min(2.2, Math.max(1.2, targetWidth / Math.max(baseViewport.width, 1)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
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
      key: `${doc.id}-p${p}`,
      doc,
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

export function VehicleInspectionViewer({
  vehicle,
  documents,
  initialDocId,
  mode = "mvd",
  headerTitle,
  onClose,
}: VehicleInspectionViewerProps) {
  const isPaperMode = mode === "paper";

  const orderedDocs = useMemo(() => {
    const mandatoryOrder = VEHICLE_CLASS_META[vehicle.vehicle_class].mandatoryDocs;
    const rank = (dt: VehicleDocType) => {
      const idx = mandatoryOrder.indexOf(dt);
      return idx >= 0 ? idx : mandatoryOrder.length + 1;
    };
    return [...documents].sort((a, b) => {
      const rDiff = rank(a.doc_type) - rank(b.doc_type);
      if (rDiff !== 0) return rDiff;
      return (a.version_number ?? 0) - (b.version_number ?? 0) || a.id - b.id;
    });
  }, [documents, vehicle.vehicle_class]);

  // Count how many files exist per doc_type so multi-file papers show clean numbered labels
  const docTypeTotals = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of orderedDocs) {
      counts[d.doc_type] = (counts[d.doc_type] || 0) + 1;
    }
    return counts;
  }, [orderedDocs]);

  const docTypeOrdinals = useMemo(() => {
    const seen: Record<string, number> = {};
    const map: Record<number, number> = {};
    for (const d of orderedDocs) {
      seen[d.doc_type] = (seen[d.doc_type] || 0) + 1;
      map[d.id] = seen[d.doc_type];
    }
    return map;
  }, [orderedDocs]);

  const initialIdx = useMemo(() => {
    if (!initialDocId) return 0;
    const found = orderedDocs.findIndex((d) => d.id === initialDocId);
    return found >= 0 ? found : 0;
  }, [orderedDocs, initialDocId]);

  const [docStates, setDocStates] = useState<Record<number, DocLoadState>>({});
  const [activeDocIndex, setActiveDocIndex] = useState(initialIdx);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const isZoomed = zoom > 1.01;
  const objectUrlsRef = useRef<string[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    midX: number;
    midY: number;
  }>({ active: false, startDist: 0, startZoom: 1, startPanX: 0, startPanY: 0, midX: 0, midY: 0 });
  const lastTapRef = useRef<number>(0);
  const mountedRef = useRef(true);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  }, []);

  const clampPan = useCallback((x: number, y: number, scale: number) => {
    const el = stageRef.current;
    if (!el || scale <= 1.01) return { x: 0, y: 0 };
    const maxX = el.clientWidth * (scale - 1) * 0.65;
    const maxY = el.clientHeight * (scale - 1) * 0.65;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const zoomAtPoint = useCallback(
    (nextScaleRaw: number, clientX?: number, clientY?: number) => {
      const nextScale = Math.max(1, Math.min(4, Number(nextScaleRaw.toFixed(2))));
      if (nextScale <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }

      const el = stageRef.current;
      if (el && typeof clientX === "number" && typeof clientY === "number") {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        setPan((prev) => {
          const ratio = nextScale / Math.max(zoom, 1);
          const nx = dx - (dx - prev.x) * ratio;
          const ny = dy - (dy - prev.y) * ratio;
          return clampPan(nx, ny, nextScale);
        });
      } else {
        setPan((prev) => clampPan(prev.x, prev.y, nextScale));
      }
      setZoom(nextScale);
    },
    [zoom, clampPan]
  );

  useEffect(() => {
    mountedRef.current = true;

    // Best-effort screen Wake Lock on mobile while showing papers to an inspector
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

  const loadDocument = useCallback(
    async (doc: VehicleDocumentItem) => {
      setDocStates((prev) => ({
        ...prev,
        [doc.id]: { status: "loading", slides: [] },
      }));

      try {
        const blob = await vehicleService.fetchDocumentBlob(vehicle.id, doc.id, false);
        let slides: InspectionSlide[];
        if (isPdfDoc(doc, blob)) {
          slides = await renderPdfToSlides(doc, blob);
        } else {
          const url = URL.createObjectURL(blob);
          slides = [
            {
              key: `${doc.id}-img`,
              doc,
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

        setDocStates((prev) => ({
          ...prev,
          [doc.id]: { status: "ready", slides, blob },
        }));
      } catch {
        if (!mountedRef.current) return;
        setDocStates((prev) => ({
          ...prev,
          [doc.id]: {
            status: "error",
            slides: [],
            errorMsg: "Could not load this document preview.",
          },
        }));
      }
    },
    [vehicle.id]
  );

  // Prioritize active doc immediately, then preload remaining docs in parallel pairs
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (orderedDocs.length === 0) return;
      const firstDoc = orderedDocs[initialIdx] ?? orderedDocs[0];
      if (firstDoc && !cancelled) {
        await loadDocument(firstDoc);
      }
      const rest = orderedDocs.filter((d) => d.id !== firstDoc?.id);
      for (let i = 0; i < rest.length; i += 2) {
        if (cancelled) break;
        await Promise.all(rest.slice(i, i + 2).map((d) => loadDocument(d)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderedDocs, initialIdx, loadDocument]);

  const activeDoc = orderedDocs[activeDocIndex];
  const activeState = activeDoc ? docStates[activeDoc.id] : undefined;
  const activeSlides = activeState?.slides ?? [];
  const activeSlide = activeSlides[activePageIndex] ?? activeSlides[0] ?? null;

  const goPrev = useCallback(() => {
    resetZoom();
    if (activePageIndex > 0) {
      setActivePageIndex((p) => p - 1);
      return;
    }
    if (activeDocIndex > 0) {
      const prevIdx = activeDocIndex - 1;
      const prevDoc = orderedDocs[prevIdx];
      const prevCount = docStates[prevDoc.id]?.slides.length ?? 1;
      setActiveDocIndex(prevIdx);
      setActivePageIndex(Math.max(0, prevCount - 1));
    }
  }, [activeDocIndex, activePageIndex, orderedDocs, docStates, resetZoom]);

  const goNext = useCallback(() => {
    resetZoom();
    if (activePageIndex + 1 < activeSlides.length) {
      setActivePageIndex((p) => p + 1);
      return;
    }
    if (activeDocIndex + 1 < orderedDocs.length) {
      setActiveDocIndex((i) => i + 1);
      setActivePageIndex(0);
    }
  }, [activeDocIndex, activePageIndex, activeSlides.length, orderedDocs.length, resetZoom]);

  const canGoPrev = activeDocIndex > 0 || activePageIndex > 0;
  const canGoNext =
    activeDocIndex + 1 < orderedDocs.length || activePageIndex + 1 < activeSlides.length;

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
    if (!activeDoc) return;
    try {
      const blob =
        activeState?.blob ||
        (await vehicleService.fetchDocumentBlob(vehicle.id, activeDoc.id, true));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = activeDoc.original_filename || activeDoc.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      // ignore
    }
  };

  const activeExpiry = activeDoc ? getExpiryDateForDoc(vehicle, activeDoc) : null;
  const activeStatus = getDocStatus(activeExpiry);
  const activeMeta = activeDoc ? VEHICLE_DOC_META[activeDoc.doc_type] : null;
  const displayTitle = getVehicleDisplayTitle(vehicle);

  return (
    <div
      className="fixed inset-0 z-[140] bg-[#16070B]/96 backdrop-blur-md flex flex-col select-none animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Vehicle Inspection Mode"
    >
      {/* Top Bar: Vehicle Plate + Title + Controls */}
      <header className="px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="hidden sm:flex w-9 h-9 rounded-xl bg-[#881337]/40 border border-rose-300/25 text-rose-200 flex-col items-center justify-center gap-0.5 shrink-0">
            {isPaperMode ? (
              <FileText className="w-4 h-4 stroke-[2.1]" />
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 stroke-[2.2]" />
                <span className="text-[6.5px] font-black tracking-wider leading-none">MVD</span>
              </>
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <VehicleNumberPlate
                plate={vehicle.formatted_plate}
                isCommercial={vehicle.is_commercial}
                size="sm"
              />
              <span className="text-xs sm:text-sm font-black text-white truncate">
                {displayTitle}
              </span>
            </div>
            <p className="text-[10.5px] font-semibold text-rose-200/75 truncate">
              {isPaperMode
                ? `${headerTitle || activeMeta?.label || activeDoc?.title || "Vehicle Paper"} • ${orderedDocs.length} File${orderedDocs.length === 1 ? "" : "s"}`
                : `Inspection Mode • ${orderedDocs.length} Paper${orderedDocs.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeSlide && (
            <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => zoomAtPoint(zoom - 0.5)}
                disabled={zoom <= 1.01}
                aria-label="Zoom out"
                title="Zoom out"
                className="w-8 h-9 hover:bg-white/15 disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                title="Reset zoom"
                className="px-2 h-9 text-[11px] font-black tabular-nums text-rose-100 hover:bg-white/15 cursor-pointer min-w-[44px] text-center"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => zoomAtPoint(zoom + 0.6)}
                disabled={zoom >= 4}
                aria-label="Zoom in"
                title="Zoom in"
                className="w-8 h-9 hover:bg-white/15 disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}
          {activeDoc && (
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
            aria-label="Close inspection mode"
            className="w-9 h-9 rounded-xl bg-white text-[#4A0D1D] hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4.5 h-4.5 stroke-[2.4]" />
          </button>
        </div>
      </header>

      {/* Quick One-Tap Paper / File Tabs (Hidden in single-file Paper Mode) */}
      {(!isPaperMode || orderedDocs.length > 1) && (
        <nav
          aria-label={isPaperMode ? "Document files" : "Vehicle papers"}
          className="border-b border-white/10 shrink-0"
        >
          <ScrollFadeRow scrollClassName="px-3.5 sm:px-6 py-2.5 flex items-center gap-2">
          {orderedDocs.map((doc, idx) => {
            const meta = VEHICLE_DOC_META[doc.doc_type];
            const expiry = getExpiryDateForDoc(vehicle, doc);
            const status = getDocStatus(expiry);
            const isActive = idx === activeDocIndex;
            const dotColor =
              status === "expired"
                ? "bg-rose-400"
                : status === "expiring"
                ? "bg-amber-400"
                : status === "valid"
                ? "bg-emerald-400"
                : "bg-slate-400";
            const sameTypeTotal = docTypeTotals[doc.doc_type] || 1;
            const sameTypeOrdinal = docTypeOrdinals[doc.id] || 1;
            const tabLabel = isPaperMode
              ? `File ${idx + 1}`
              : sameTypeTotal > 1
              ? `${meta?.shortLabel || doc.doc_type.toUpperCase()} ${sameTypeOrdinal}`
              : meta?.shortLabel || doc.doc_type.toUpperCase();

            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  resetZoom();
                  setActiveDocIndex(idx);
                  setActivePageIndex(0);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shrink-0 border",
                  isActive
                    ? "bg-white text-[#4A0D1D] border-white shadow-sm"
                    : "bg-white/10 text-rose-100/90 border-white/10 hover:bg-white/15"
                )}
              >
                <span className={cn("w-2 h-2 rounded-full shrink-0", dotColor)} />
                <span>{tabLabel}</span>
                {docStates[doc.id]?.slides.length > 1 && (
                  <span
                    className={cn(
                      "text-[10px] font-black",
                      isActive ? "text-[#881337]" : "text-rose-200/70"
                    )}
                  >
                    ({docStates[doc.id].slides.length}p)
                  </span>
                )}
              </button>
            );
          })}
          </ScrollFadeRow>
        </nav>
      )}

      {/* Center One-by-One Slide Area (Supports Click-to-Zoom at Spot, Drag-to-Pan, Wheel Zoom & Pinch-to-Zoom) */}
      <main
        ref={stageRef}
        className={cn(
          "flex-1 relative min-h-0 flex items-center justify-center overflow-hidden p-3 sm:p-6",
          isZoomed ? "touch-none" : "touch-pan-y"
        )}
        onWheel={(e) => {
          if (!activeSlide) return;
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.35 : -0.35;
          zoomAtPoint(zoom + delta, e.clientX, e.clientY);
        }}
        onTouchStart={(e) => {
          if (!activeSlide) return;
          if (e.touches.length === 2) {
            const [t1, t2] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            pinchStateRef.current = {
              active: true,
              startDist: Math.max(dist, 1),
              startZoom: zoom,
              startPanX: pan.x,
              startPanY: pan.y,
              midX: (t1.clientX + t2.clientX) / 2,
              midY: (t1.clientY + t2.clientY) / 2,
            };
            touchStartXRef.current = null;
            return;
          }

          if (e.touches.length === 1) {
            const t = e.touches[0];
            if (isZoomed) {
              dragStateRef.current = {
                active: true,
                startX: t.clientX,
                startY: t.clientY,
                originX: pan.x,
                originY: pan.y,
                moved: false,
              };
              setIsDragging(true);
            } else {
              touchStartXRef.current = t.clientX;
            }
          }
        }}
        onTouchMove={(e) => {
          if (!activeSlide) return;
          if (e.touches.length === 2 && pinchStateRef.current.active) {
            e.preventDefault();
            const [t1, t2] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const ps = pinchStateRef.current;
            const nextScale = Math.max(1, Math.min(4, ps.startZoom * (dist / ps.startDist)));
            const el = stageRef.current;
            if (el && nextScale > 1.01) {
              const rect = el.getBoundingClientRect();
              const cx = rect.left + rect.width / 2;
              const cy = rect.top + rect.height / 2;
              const midX = (t1.clientX + t2.clientX) / 2;
              const midY = (t1.clientY + t2.clientY) / 2;
              const dx = ps.midX - cx;
              const dy = ps.midY - cy;
              const ratio = nextScale / Math.max(ps.startZoom, 1);
              const nx = dx - (dx - ps.startPanX) * ratio + (midX - ps.midX);
              const ny = dy - (dy - ps.startPanY) * ratio + (midY - ps.midY);
              setPan(clampPan(nx, ny, nextScale));
            } else {
              setPan({ x: 0, y: 0 });
            }
            setZoom(nextScale);
            return;
          }

          if (e.touches.length === 1 && dragStateRef.current.active && isZoomed) {
            e.preventDefault();
            const t = e.touches[0];
            const ds = dragStateRef.current;
            const dx = t.clientX - ds.startX;
            const dy = t.clientY - ds.startY;
            if (Math.hypot(dx, dy) > 4) ds.moved = true;
            setPan(clampPan(ds.originX + dx, ds.originY + dy, zoom));
          }
        }}
        onTouchEnd={(e) => {
          if (pinchStateRef.current.active) {
            if (e.touches.length < 2) {
              pinchStateRef.current.active = false;
              if (zoom <= 1.05) resetZoom();
            }
            return;
          }

          if (dragStateRef.current.active) {
            const wasMoved = dragStateRef.current.moved;
            dragStateRef.current.active = false;
            setIsDragging(false);
            if (!wasMoved) {
              const now = Date.now();
              if (now - lastTapRef.current < 280) {
                resetZoom();
                lastTapRef.current = 0;
              } else {
                lastTapRef.current = now;
              }
            }
            return;
          }

          if (!isZoomed && touchStartXRef.current !== null) {
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const delta = endX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (delta > 50 && canGoPrev) goPrev();
            else if (delta < -50 && canGoNext) goNext();
            else if (Math.abs(delta) < 10) {
              const now = Date.now();
              const touch = e.changedTouches[0];
              if (now - lastTapRef.current < 280 && touch) {
                zoomAtPoint(2.2, touch.clientX, touch.clientY);
                lastTapRef.current = 0;
              } else {
                lastTapRef.current = now;
              }
            }
          }
        }}
      >
        {/* Prev Arrow */}
        <button
          type="button"
          onClick={goPrev}
          disabled={!canGoPrev}
          aria-label="Previous paper"
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-25 text-white items-center justify-center cursor-pointer transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Slide Content */}
        {!activeDoc ? (
          <div className="text-center text-rose-100/80 space-y-2">
            <FileText className="w-10 h-10 mx-auto opacity-60" />
            <p className="text-sm font-bold">No documents uploaded yet</p>
          </div>
        ) : !activeState || activeState.status === "loading" ? (
          <div className="flex flex-col items-center gap-3 text-rose-100/90">
            <Loader2 className="w-8 h-8 animate-spin text-rose-300" />
            <p className="text-xs font-bold">
              Decrypting &amp; preparing {activeMeta?.shortLabel || "document"}...
            </p>
          </div>
        ) : activeState.status === "error" ? (
          <div className="max-w-sm w-full rounded-2xl bg-white/10 border border-white/15 p-6 text-center space-y-4">
            <AlertCircle className="w-9 h-9 text-rose-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-black text-white">Preview Unavailable</p>
              <p className="text-xs text-rose-100/75">
                {activeState.errorMsg || "Could not display this file."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => loadDocument(activeDoc)}
                className="h-9 px-4 rounded-xl bg-white text-[#4A0D1D] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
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
                "w-full h-full flex items-center justify-center overflow-hidden",
                isZoomed
                  ? isDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : "cursor-zoom-in"
              )}
              onMouseDown={(e) => {
                if (!isZoomed || e.button !== 0) return;
                e.preventDefault();
                dragStateRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  originX: pan.x,
                  originY: pan.y,
                  moved: false,
                };
                setIsDragging(true);
              }}
              onMouseMove={(e) => {
                if (!dragStateRef.current.active || !isZoomed) return;
                const ds = dragStateRef.current;
                const dx = e.clientX - ds.startX;
                const dy = e.clientY - ds.startY;
                if (Math.hypot(dx, dy) > 4) ds.moved = true;
                setPan(clampPan(ds.originX + dx, ds.originY + dy, zoom));
              }}
              onMouseUp={(e) => {
                if (dragStateRef.current.active) {
                  const wasMoved = dragStateRef.current.moved;
                  dragStateRef.current.active = false;
                  setIsDragging(false);
                  // Clean click (without dragging) resets zoom back to 100%
                  if (!wasMoved) {
                    resetZoom();
                  }
                  return;
                }
                // At 100%, click zooms smoothly right into the clicked spot!
                if (!isZoomed && e.button === 0) {
                  zoomAtPoint(2.2, e.clientX, e.clientY);
                }
              }}
              onMouseLeave={() => {
                if (dragStateRef.current.active) {
                  dragStateRef.current.active = false;
                  setIsDragging(false);
                }
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSlide.imageUrl}
                alt={`${activeMeta?.label || activeDoc.title} — Page ${activeSlide.pageNumber}`}
                className={cn(
                  "rounded-xl shadow-2xl bg-white select-none max-w-full max-h-full object-contain origin-center",
                  !isDragging && "transition-transform duration-150 ease-out"
                )}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
                draggable={false}
              />
            </div>
          )
        )}

        {/* Next Arrow */}
        <button
          type="button"
          onClick={goNext}
          disabled={!canGoNext}
          aria-label="Next paper"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-25 text-white items-center justify-center cursor-pointer transition-all"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </main>

      {/* Bottom Info Bar */}
      {activeDoc && (
        <footer className="px-3.5 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-white truncate">
                {activeMeta?.label || activeDoc.title}
              </span>
              {orderedDocs.length > 1 && isPaperMode && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-rose-100 text-[10px] font-bold">
                  File {activeDocIndex + 1} of {orderedDocs.length}
                </span>
              )}
              {activeSlide && activeSlide.totalPages > 1 && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-rose-100 text-[10px] font-bold">
                  Page {activeSlide.pageNumber} of {activeSlide.totalPages}
                </span>
              )}
              {activeExpiry && (
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                    activeStatus === "expired"
                      ? "bg-rose-500/25 text-rose-200 border border-rose-400/30"
                      : activeStatus === "expiring"
                      ? "bg-amber-500/25 text-amber-200 border border-amber-400/30"
                      : "bg-emerald-500/25 text-emerald-200 border border-emerald-400/30"
                  )}
                >
                  {activeStatus === "expired" ? "Expired" : "Valid till"}{" "}
                  {formatVehicleDate(activeExpiry)}
                </span>
              )}
            </div>
            {(activeDoc.reference_number || activeDoc.issuer_name) && (
              <p className="text-[11px] font-medium text-rose-100/70 truncate mt-0.5">
                {[activeDoc.reference_number, activeDoc.issuer_name].filter(Boolean).join(" • ")}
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
            <span className="text-xs font-black text-rose-200 tabular-nums px-1">
              {activeDocIndex + 1} / {orderedDocs.length}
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
