"use client";

import React, { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Cropper, { type Point, type Area } from "react-easy-crop";
import { RotateCcw } from "lucide-react";
import { Check, RotateCw } from "@/components/icons/SolarIcons";

interface DocumentCropModalProps {
  imageSrc: string;
  fileName: string;
  onCancel: () => void;
  onApply: (croppedFile: File) => void | Promise<void>;
}

/** Fixed 1.6:1 aspect ratio matching document card & summary capsule thumbnails 1:1. */
const CARD_THUMBNAIL_ASPECT = 1.6;

async function getCroppedImageFile(
  imageSrc: string,
  cropArea: Area,
  rotation: number,
  fileName: string
): Promise<File> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const rad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const rotW = Math.floor(image.width * cos + image.height * sin);
  const rotH = Math.floor(image.width * sin + image.height * cos);

  const rotCanvas = document.createElement("canvas");
  rotCanvas.width = rotW;
  rotCanvas.height = rotH;
  const rCtx = rotCanvas.getContext("2d");
  if (!rCtx) throw new Error("Canvas unsupported");

  rCtx.translate(rotW / 2, rotH / 2);
  rCtx.rotate(rad);
  rCtx.drawImage(image, -image.width / 2, -image.height / 2);

  const outCanvas = document.createElement("canvas");
  outCanvas.width = Math.max(1, Math.round(cropArea.width));
  outCanvas.height = Math.max(1, Math.round(cropArea.height));
  const oCtx = outCanvas.getContext("2d");
  if (!oCtx) throw new Error("Canvas unsupported");

  oCtx.drawImage(
    rotCanvas,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    outCanvas.width,
    outCanvas.height
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    outCanvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
  );
  if (!blob) throw new Error("Failed to export cropped image");

  const stem = fileName.replace(/\.[^.]+$/, "") || "cropped_doc";
  return new File([blob], `${stem}.jpg`, { type: "image/jpeg" });
}

/**
 * MarkAsPaid-standard slide-up sheet for cropping document card thumbnails.
 * Mirrors Flutter's `DocumentCropModal` 1:1:
 * - Warm `#451A03/45` blurred backdrop (tap outside or press Esc to dismiss)
 * - `#FFF8EB` tinted sheet with top drag handle & NO `×` close button
 * - Fixed 1.6:1 card thumbnail crop frame
 * - Only `Reset` & `Rotate` quick controls + full-width amber gradient `Apply Crop ✓` footer
 */
export function DocumentCropModal({
  imageSrc,
  fileName,
  onCancel,
  onApply,
}: DocumentCropModalProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedPixels, setCroppedPixels] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onCancel]);

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedPixels(croppedAreaPixels);
  }, []);

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const handleConfirm = async () => {
    if (!croppedPixels || saving) return;
    setSaving(true);
    try {
      const file = await getCroppedImageFile(imageSrc, croppedPixels, rotation, fileName);
      await onApply(file);
    } finally {
      setSaving(false);
    }
  };

  if (typeof window === "undefined") return null;

  const isModified = crop.x !== 0 || crop.y !== 0 || zoom !== 1 || rotation !== 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#451A03]/45 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onCancel();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-doc-thumb-title"
    >
      <div className="relative w-full max-w-lg bg-[#FFF8EB] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-[#FDE68A] overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up">
        {/* Clean MarkAsPaid-Standard Header (Drag Handle + Title/Subtitle, No X Button) */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 shrink-0">
          <div className="w-10 h-1 bg-[#451A03]/15 rounded-full mx-auto mb-3.5 sm:hidden" />
          <div className="min-w-0">
            <h3
              id="crop-doc-thumb-title"
              className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#451A03] leading-tight"
            >
              Crop Thumbnail
            </h3>
            <p className="text-xs text-[#9A6B4C] font-medium mt-0.5 truncate">
              Frame how this card appears in your vault
            </p>
          </div>
        </div>

        {/* Framed Crop Canvas Card */}
        <div className="px-4 sm:px-6 pb-4 space-y-3">
          <div className="relative w-full h-[290px] sm:h-[330px] rounded-[20px] overflow-hidden border border-[#FDE68A] bg-[#1C120B] shadow-[0_6px_22px_-8px_rgba(69,26,3,0.22)]">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={CARD_THUMBNAIL_ASPECT}
              minZoom={1}
              maxZoom={3}
              showGrid
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
              style={{
                containerStyle: { background: "#1C120B" },
                cropAreaStyle: {
                  border: "2px solid #FFFFFF",
                  borderRadius: "14px",
                  boxShadow: "0 0 0 9999px rgba(28, 18, 11, 0.56)",
                },
              }}
            />
          </div>

          {/* Minimal Action Row: Only Reset & Rotate */}
          <div className="flex items-center justify-between gap-2.5">
            <span className="text-[11px] font-semibold text-[#9A6B4C]">
              Drag to frame &bull; Original file stays untouched
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={saving || !isModified}
                onClick={handleReset}
                className="h-9 px-3 rounded-xl bg-white hover:bg-[#FFF3DC] border border-[#FDE68A] text-[#78350F] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed touch-manipulation"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="h-9 px-3 rounded-xl bg-white hover:bg-[#FFF3DC] border border-[#FDE68A] text-[#C2410C] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
              >
                <RotateCw className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Rotate</span>
              </button>
            </div>
          </div>
        </div>

        {/* MarkAsPaid-Standard Single Gradient CTA Footer */}
        <div className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t border-amber-100/80 shrink-0">
          <button
            type="button"
            disabled={saving || !croppedPixels}
            onClick={handleConfirm}
            className="w-full h-12 min-h-[48px] rounded-2xl btn-gradient-amber text-white text-sm font-extrabold shadow-md shadow-orange-600/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 touch-manipulation"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Applying Crop...</span>
              </>
            ) : (
              <>
                <span>Apply Crop</span>
                <Check className="w-4 h-4 stroke-[2.8]" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    window.document.body
  );
}
