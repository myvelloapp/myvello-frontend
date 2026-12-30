"use client";

import React, { useEffect, useState } from "react";
import {
  DocumentTextIcon as FileText,
  CardIcon as CreditCard,
  MedalRibbonStarIcon as Award,
  HeartPulseIcon as HeartPulse,
  Home2Icon as Home,
  SquareAcademicCapIcon as GraduationCap,
  ShieldIcon as Shield,
  SmileCircleIcon as Baby,
  Book2Icon as BookOpen,
  LockKeyholeIcon as Lock,
  BillListIcon as ReceiptText,
} from "@solar-icons/react/linear";
import { HeartHandshake } from "lucide-react";
import { documentService } from "@/services/documentService";
import { getPresetMeta } from "@/lib/documents/presets";
import type { DocumentFileMeta } from "@/types/document";
import { cn } from "@/lib/utils";

const thumbnailUrlCache = new Map<string, string>();

/**
 * Invalidate or replace the cached thumbnail blob URL for a document file
 * (e.g. immediately after cropping an existing file's cover thumbnail in Edit mode).
 */
export function setEncryptedThumbnailCache(
  documentId: number,
  fileId: number,
  nextUrl: string | null
): void {
  const key = `${documentId}:${fileId}`;
  const prev = thumbnailUrlCache.get(key);
  if (prev && prev !== nextUrl && prev.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(prev);
    } catch {
      // ignore
    }
  }
  if (nextUrl) {
    thumbnailUrlCache.set(key, nextUrl);
  } else {
    thumbnailUrlCache.delete(key);
  }
}

export function PresetGlyph({
  presetType,
  className = "w-6 h-6",
}: {
  presetType?: string | null;
  className?: string;
}) {
  switch (presetType) {
    case "aadhaar":
    case "pan":
    case "voter_id":
      return <CreditCard className={className} strokeWidth={1.65} />;
    case "driving_licence":
      return <Shield className={className} strokeWidth={1.65} />;
    case "passport":
      return <BookOpen className={className} strokeWidth={1.65} />;
    case "marriage_certificate":
      return <HeartHandshake className={className} strokeWidth={1.65} />;
    case "birth_certificate":
      return <Baby className={className} strokeWidth={1.65} />;
    case "education_certificate":
      return <GraduationCap className={className} strokeWidth={1.65} />;
    case "insurance_policy":
      return <HeartPulse className={className} strokeWidth={1.65} />;
    case "property_legal":
      return <Home className={className} strokeWidth={1.65} />;
    case "ration_card":
      return <Award className={className} strokeWidth={1.65} />;
    case "gst_certificate":
      return <ReceiptText className={className} strokeWidth={1.65} />;
    default:
      return <FileText className={className} strokeWidth={1.65} />;
  }
}

interface EncryptedThumbnailProps {
  documentId: number;
  file?: DocumentFileMeta | null;
  presetType?: string | null;
  title?: string;
  isBlurred?: boolean;
  className?: string;
  iconClassName?: string;
  showPdfTag?: boolean;
  cacheBust?: number | string;
}

export function EncryptedThumbnail({
  documentId,
  file,
  presetType,
  title = "Document preview",
  isBlurred = false,
  className,
  iconClassName = "w-7 h-7",
  showPdfTag = true,
  cacheBust,
}: EncryptedThumbnailProps) {
  const cacheKey = file?.id ? `${documentId}:${file.id}` : "";
  const [src, setSrc] = useState<string | null>(() =>
    cacheKey ? thumbnailUrlCache.get(cacheKey) ?? null : null
  );
  const [failed, setFailed] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(file?.id && file.has_thumbnail && !(cacheKey && thumbnailUrlCache.has(cacheKey)))
  );
  const [imgLoaded, setImgLoaded] = useState<boolean>(() =>
    Boolean(cacheKey && thumbnailUrlCache.has(cacheKey))
  );

  useEffect(() => {
    let active = true;
    if (!file?.id || !file.has_thumbnail) {
      setSrc(null);
      setIsLoading(false);
      setImgLoaded(false);
      return;
    }

    const existing = thumbnailUrlCache.get(cacheKey);
    if (existing) {
      setSrc(existing);
      setFailed(false);
      setIsLoading(false);
      setImgLoaded(true);
      return;
    }

    setFailed(false);
    setIsLoading(true);
    setImgLoaded(false);
    documentService
      .fetchThumbnailBlob(documentId, file.id)
      .then((blob) => {
        if (!active) return;
        const objectUrl = URL.createObjectURL(blob);
        thumbnailUrlCache.set(cacheKey, objectUrl);
        setSrc(objectUrl);
        setIsLoading(false);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [documentId, file?.id, file?.has_thumbnail, cacheKey, cacheBust]);

  const presetMeta = getPresetMeta(presetType);
  const isPdf = file?.mime_type === "application/pdf";

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[#FFF9EE] flex items-center justify-center select-none",
        className
      )}
    >
      {isLoading ? (
        <div
          aria-hidden="true"
          className="w-full h-full bg-gradient-to-br from-[#FFFBF2] via-[#FFF1D6] to-[#FFE7C2] animate-pulse flex flex-col items-center justify-center text-[#D97706]/45 p-2"
        >
          <PresetGlyph presetType={presetType} className={cn(iconClassName, "opacity-70")} />
        </div>
      ) : src && !failed ? (
        <>
          {!imgLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#FFFBF2] via-[#FFF1D6] to-[#FFE7C2] animate-pulse"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={title}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            className={cn(
              "w-full h-full object-cover transition-all duration-300",
              imgLoaded ? "opacity-100" : "opacity-0",
              isBlurred && "blur-md scale-105 brightness-95"
            )}
            onError={() => setFailed(true)}
          />
          {isBlurred && (
            <div className="absolute inset-0 bg-amber-950/20 flex items-center justify-center">
              <span className="w-7 h-7 rounded-full bg-white/90 text-[#9A3412] flex items-center justify-center shadow-xs">
                <Lock className="w-3.5 h-3.5" />
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#FFFBF2] via-[#FFF4DF] to-[#FFEBD0] flex flex-col items-center justify-center text-[#B45309]/80 p-2">
          <PresetGlyph presetType={presetType} className={cn(iconClassName, "opacity-85")} />
          <span className="text-[9px] font-black uppercase tracking-wider mt-1 text-[#9A3412]/75 truncate max-w-full">
            {presetMeta.shortLabel}
          </span>
        </div>
      )}

      {showPdfTag && isPdf && (
        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-black tracking-wide uppercase shadow-2xs">
          PDF{file?.page_count && file.page_count > 1 ? ` · ${file.page_count}p` : ""}
        </span>
      )}
    </div>
  );
}
