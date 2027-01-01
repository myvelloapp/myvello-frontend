"use client";

import React, { useEffect, useState } from "react";
import { FileText, ShieldCheck } from "lucide-react";
import { vehicleService } from "@/services/vehicleService";
import type { VehicleDocumentItem } from "@/types/vehicle";
import { cn } from "@/lib/utils";

const vehicleDocThumbCache = new Map<string, string>();
const inFlightThumbPromises = new Map<string, Promise<string | null>>();

function isPdfDoc(doc: VehicleDocumentItem): boolean {
  const mime = (doc.mime_type || "").toLowerCase();
  const name = (doc.original_filename || "").toLowerCase();
  return mime.includes("pdf") || name.endsWith(".pdf");
}

async function renderPdfBlobToThumbUrl(blob: Blob): Promise<string | null> {
  if (typeof document === "undefined") return null;
  try {
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    }

    const buf = await blob.arrayBuffer();
    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(buf),
      useSystemFonts: true,
    }).promise;

    const page = await pdf.getPage(1);
    const unscaled = page.getViewport({ scale: 1 });
    const targetWidth = 220;
    const scale = Math.max(0.4, Math.min(2, targetWidth / Math.max(1, unscaled.width)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const thumbBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.82)
    );
    const finalBlob =
      thumbBlob ??
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.84)
      ));

    return finalBlob ? URL.createObjectURL(finalBlob) : null;
  } catch {
    return null;
  }
}

async function resolveVehicleDocThumb(
  vehicleId: number,
  doc: VehicleDocumentItem,
  cacheKey: string
): Promise<string | null> {
  const cached = vehicleDocThumbCache.get(cacheKey);
  if (cached) return cached;

  const existingPromise = inFlightThumbPromises.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    try {
      const blob = await vehicleService.fetchDocumentBlob(vehicleId, doc.id, false);
      let url: string | null = null;
      if (isPdfDoc(doc) || blob.type.toLowerCase().includes("pdf")) {
        url = await renderPdfBlobToThumbUrl(blob);
      } else {
        url = URL.createObjectURL(blob);
      }
      if (url) {
        vehicleDocThumbCache.set(cacheKey, url);
      }
      return url;
    } catch {
      return null;
    } finally {
      inFlightThumbPromises.delete(cacheKey);
    }
  })();

  inFlightThumbPromises.set(cacheKey, task);
  return task;
}

interface VehicleDocumentThumbnailProps {
  vehicleId: number;
  doc: VehicleDocumentItem;
  borderClass?: string;
  fallbackTileClass?: string;
  className?: string;
  onClick?: () => void;
}

/**
 * Renders the actual decrypted image (or Page 1 preview for PDFs) of an uploaded vehicle document
 * inside a compact rounded thumbnail tile, with in-memory caching and graceful icon fallback.
 */
export function VehicleDocumentThumbnail({
  vehicleId,
  doc,
  borderClass = "border-[#F7E5E9]",
  fallbackTileClass = "bg-[#FCEEF1] text-[#881337]",
  className = "w-11 h-11 rounded-[14px]",
  onClick,
}: VehicleDocumentThumbnailProps) {
  const cacheKey = `${vehicleId}:${doc.id}:${doc.version_number ?? 1}`;
  const cachedInitial = vehicleDocThumbCache.get(cacheKey) ?? null;

  const [thumbState, setThumbState] = useState<{
    key: string;
    url: string | null;
    failed: boolean;
    loaded: boolean;
  }>(() => ({
    key: cacheKey,
    url: cachedInitial,
    failed: false,
    loaded: Boolean(cachedInitial),
  }));

  const isCurrentKey = thumbState.key === cacheKey;
  const src = isCurrentKey ? thumbState.url : cachedInitial;
  const failed = isCurrentKey ? thumbState.failed : false;
  const imgLoaded = isCurrentKey ? thumbState.loaded : Boolean(cachedInitial);

  useEffect(() => {
    let active = true;
    if (vehicleDocThumbCache.has(cacheKey)) {
      const hit = vehicleDocThumbCache.get(cacheKey) ?? null;
      Promise.resolve().then(() => {
        if (!active) return;
        setThumbState({ key: cacheKey, url: hit, failed: false, loaded: Boolean(hit) });
      });
      return () => {
        active = false;
      };
    }

    resolveVehicleDocThumb(vehicleId, doc, cacheKey).then((url) => {
      if (!active) return;
      if (url) {
        setThumbState({ key: cacheKey, url, failed: false, loaded: false });
      } else {
        setThumbState({ key: cacheKey, url: null, failed: true, loaded: false });
      }
    });

    return () => {
      active = false;
    };
  }, [vehicleId, doc, cacheKey]);

  const isPdf = isPdfDoc(doc);
  const FallbackIcon = doc.doc_type === "insurance" ? ShieldCheck : FileText;

  const content = (
    <>
      {src && !failed ? (
        <>
          {!imgLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#FCEEF1]/75 animate-pulse"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={doc.title || doc.original_filename || "Document preview"}
            loading="lazy"
            onLoad={() =>
              setThumbState((prev) =>
                prev.key === cacheKey ? { ...prev, loaded: true } : prev
              )
            }
            onError={() =>
              setThumbState((prev) =>
                prev.key === cacheKey ? { ...prev, failed: true } : prev
              )
            }
            className={cn(
              "w-full h-full object-cover transition-opacity duration-200 select-none",
              imgLoaded ? "opacity-100" : "opacity-0"
            )}
          />
          {isPdf && imgLoaded && (
            <span className="absolute bottom-0.5 right-0.5 px-1 py-px rounded bg-slate-900/75 text-white text-[7px] font-black uppercase leading-none tracking-wide">
              PDF
            </span>
          )}
        </>
      ) : (
        <div
          className={cn(
            "w-full h-full flex items-center justify-center",
            !failed && "animate-pulse",
            fallbackTileClass
          )}
        >
          <FallbackIcon className="w-4.5 h-4.5" strokeWidth={2} />
        </div>
      )}
    </>
  );

  const sharedClasses = cn(
    "relative overflow-hidden border bg-white shrink-0 flex items-center justify-center shadow-[0_2px_8px_-4px_rgba(74,13,29,0.18)]",
    borderClass,
    className,
    onClick && "cursor-pointer transition-transform active:scale-95 hover:scale-[1.03]"
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={`View ${doc.title || "document"}`}
        aria-label={`Preview ${doc.title || "document"}`}
        className={sharedClasses}
      >
        {content}
      </button>
    );
  }

  return <div className={sharedClasses}>{content}</div>;
}
