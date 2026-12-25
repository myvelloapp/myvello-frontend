"use client";

import React, { useState, useCallback } from "react";
import { createPortal } from "react-dom";
import Cropper, { type Point, type Area } from "react-easy-crop";
import { X, Check, RotateCw, ZoomIn, ZoomOut } from "@/components/icons/SolarIcons";

interface DocumentCropModalProps {
  imageSrc: string;
  fileName: string;
  onCancel: () => void;
  onApply: (croppedFile: File) => void;
}

async function getCroppedImageFile(
  imageSrc: string,
  cropArea: Area,
  rotation: number,
  fileName: string
): Promise<File> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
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

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedPixels(croppedAreaPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedPixels) return;
    setSaving(true);
    try {
      const file = await getCroppedImageFile(imageSrc, croppedPixels, rotation, fileName);
      onApply(file);
    } finally {
      setSaving(false);
    }
  };

  if (typeof window === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 select-none">
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs" onClick={onCancel} />

      <div className="relative z-10 w-full h-full sm:h-auto sm:max-w-xl bg-white sm:rounded-[24px] overflow-hidden flex flex-col shadow-2xl">
        <div className="card-gradient-amber px-4 py-3.5 text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black">Crop &amp; Straighten Document</h3>
            <p className="text-[11px] text-amber-100">Trim away WhatsApp/table background cleanly</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative w-full flex-1 min-h-[320px] sm:h-[380px] bg-slate-950">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1.586}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="p-4 bg-white border-t border-amber-100 space-y-3">
          {/* Zoom & Rotate Controls */}
          <div className="flex items-center justify-end gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.2).toFixed(2))))}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#9A3412] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotate</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirm}
              className="flex-1 h-10 rounded-xl btn-gradient-amber text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? "Applying..." : "Apply Crop"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    window.document.body
  );
}
