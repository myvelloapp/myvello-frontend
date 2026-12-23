"use client";

import type Tesseract from "tesseract.js";

/**
 * Pure Client-Side Receipt & Invoice Text Extractor (Zero Server File Upload).
 * Supports text files (.txt, .csv, .eml), digital PDFs via local pdfjs-dist WASM/worker,
 * scanned image PDFs via canvas-to-Tesseract fallback, screenshots, and multi-page camera photos.
 */

export const MAX_SCAN_IMAGES = 6;

interface OcrProgressHook {
  onStatus?: (status: string) => void;
  setLabel: (label: string) => void;
}

async function createSharedOcrWorker(
  pageSegMode: Tesseract.PSM,
  progressHook: OcrProgressHook
): Promise<Tesseract.Worker> {
  const TesseractMod = await import("tesseract.js");
  let activeLabel = "Scanning document locally";
  progressHook.setLabel = (lbl: string) => {
    activeLabel = lbl;
  };

  const worker = await TesseractMod.createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        progressHook.onStatus?.(`${activeLabel} (${Math.round(m.progress * 100)}%)...`);
      }
    },
  });

  await worker.setParameters({
    tessedit_pageseg_mode: pageSegMode,
  });

  return worker;
}

async function extractTextFromPdfBuffer(
  buffer: ArrayBuffer,
  onProgress?: (status: string) => void
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;
  const maxPages = Math.min(pdf.numPages, 12);

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    onProgress?.(`Reading PDF page ${pageNum} of ${maxPages} locally...`);
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings: string[] = [];
    for (const item of content.items) {
      if ("str" in item && typeof item.str === "string" && item.str.trim().length > 0) {
        strings.push(item.str);
      }
    }
    const joined = strings.join(" ").replace(/[ \t]+/g, " ").trim();
    if (joined) {
      pageTexts.push(joined);
    }
  }

  const combined = pageTexts.join("\n").trim();
  const alphaNumCount = combined.replace(/[^A-Za-z0-9]/g, "").length;

  // Scanned/image-only PDF fallback: render top pages to canvas and OCR locally with one shared worker
  if (alphaNumCount < 50 && typeof document !== "undefined") {
    const TesseractMod = await import("tesseract.js");
    const ocrPages = Math.min(pdf.numPages, 3);
    const ocrTexts: string[] = [];
    const progressHook: OcrProgressHook = {
      onStatus: onProgress,
      setLabel: () => {},
    };

    const worker = await createSharedOcrWorker(TesseractMod.PSM.AUTO, progressHook);
    try {
      for (let pageNum = 1; pageNum <= ocrPages; pageNum++) {
        progressHook.setLabel(`OCR scanning PDF page ${pageNum}/${ocrPages}`);
        onProgress?.(`Scanned PDF detected — running local OCR (page ${pageNum}/${ocrPages})...`);
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const result = await worker.recognize(canvas);
        if (result.data?.text?.trim()) {
          ocrTexts.push(result.data.text.trim());
        }
      }
    } finally {
      await worker.terminate().catch(() => {});
    }

    const ocrCombined = ocrTexts.join("\n").replace(/[ \t]+/g, " ").trim();
    if (ocrCombined.length > combined.length) {
      return ocrCombined;
    }
  }

  return combined;
}

/**
 * Prepares an image (screenshot or camera photo) for high-accuracy, fast on-device OCR.
 * - Caps oversized camera photos (12MP-48MP) at 2000px to keep mobile OCR snappy & memory-safe
 * - Upscales small screenshots so thin numbers/decimals read cleanly
 * - Applies gentle grayscale + linear contrast boost when enhanceDocument is enabled
 */
async function preprocessImageForOcr(
  file: File,
  enhanceDocument = false
): Promise<Blob | File> {
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = Math.max(bitmap.width, bitmap.height);
    const minDim = Math.min(bitmap.width, bitmap.height);

    let scale = 1;
    if (maxDim > 2000) {
      // Downscale high-MP camera photos cleanly
      scale = 2000 / maxDim;
    } else if (bitmap.width < 1100 && !enhanceDocument) {
      // Upscale small screenshots for sharper text recognition
      scale = Math.min(2.5, Math.max(1.5, 1600 / Math.max(1, bitmap.width)));
    } else if (minDim < 900) {
      scale = Math.min(2, 1400 / Math.max(1, minDim));
    }

    const pad = 20;
    const drawW = Math.max(1, Math.round(bitmap.width * scale));
    const drawH = Math.max(1, Math.round(bitmap.height * scale));
    const targetW = drawW + pad * 2;
    const targetH = drawH + pad * 2;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d", { willReadFrequently: enhanceDocument });
    if (!ctx) {
      bitmap.close?.();
      return file;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, pad, pad, drawW, drawH);
    bitmap.close?.();

    // For camera photos of printed paper, apply grayscale + gentle contrast stretch to reduce shadows
    if (enhanceDocument) {
      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      const data = imgData.data;
      const contrast = 1.32;
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const stretched = Math.min(255, Math.max(0, (lum - 128) * contrast + 132));
        data[i] = stretched;
        data[i + 1] = stretched;
        data[i + 2] = stretched;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    return blob || file;
  } catch {
    return file;
  }
}

function isTextLikeFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    file.type.startsWith("text/") ||
    lower.endsWith(".txt") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".eml") ||
    lower.endsWith(".html")
  );
}

function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|heic|heif)$/i.test(file.name);
}

/**
 * Extracts and merges OCR / document text from one or multiple files (e.g. multi-page camera photos,
 * multiple gallery screenshots, PDFs, or text files) using a single shared Tesseract worker.
 */
export async function extractTextFromReceiptFiles(
  files: File[],
  onProgress?: (status: string) => void,
  options?: { enhanceDocument?: boolean }
): Promise<string> {
  if (!files || files.length === 0) {
    throw new Error("No files selected to scan.");
  }

  const batch = files.slice(0, MAX_SCAN_IMAGES);
  const enhanceDocument = Boolean(options?.enhanceDocument);
  const total = batch.length;
  const results: string[] = [];

  const hasImages = batch.some((f) => isImageFile(f));
  let sharedWorker: Tesseract.Worker | null = null;
  const progressHook: OcrProgressHook = {
    onStatus: onProgress,
    setLabel: () => {},
  };

  try {
    if (hasImages) {
      const TesseractMod = await import("tesseract.js");
      onProgress?.("Preparing on-device OCR engine...");
      const psm =
        enhanceDocument || total > 1 ? TesseractMod.PSM.AUTO : TesseractMod.PSM.SINGLE_BLOCK;
      sharedWorker = await createSharedOcrWorker(psm, progressHook);
    }

    for (let idx = 0; idx < total; idx++) {
      const file = batch[idx];
      const pagePrefix = total > 1 ? `page ${idx + 1} of ${total}` : "";

      if (isTextLikeFile(file)) {
        onProgress?.(total > 1 ? `Reading text (${pagePrefix})...` : "Reading receipt text locally...");
        const raw = await file.text();
        const cleaned = raw.replace(/<[^>]+>/g, " ").replace(/[ \t]+/g, " ").trim();
        if (cleaned) results.push(cleaned);
        continue;
      }

      if (isPdfFile(file)) {
        onProgress?.(
          total > 1
            ? `Decoding PDF (${pagePrefix}) locally...`
            : "Decoding PDF invoice locally on your device..."
        );
        const buf = await file.arrayBuffer();
        const pdfText = await extractTextFromPdfBuffer(buf, onProgress);
        if (pdfText) results.push(pdfText);
        continue;
      }

      if (isImageFile(file)) {
        const label =
          total > 1
            ? `Scanning photo ${idx + 1} of ${total} locally`
            : enhanceDocument
            ? "Scanning camera photo locally"
            : "OCR scanning locally";
        onProgress?.(
          total > 1
            ? `Optimizing photo ${idx + 1} of ${total}...`
            : "Optimizing & scanning image locally on your device..."
        );
        const prepared = await preprocessImageForOcr(file, enhanceDocument);
        progressHook.setLabel(label);

        if (sharedWorker) {
          const result = await sharedWorker.recognize(prepared as Tesseract.ImageLike);
          const pageText = (result.data?.text || "").trim();
          if (pageText) results.push(pageText);
        }
        continue;
      }

      if (total === 1) {
        throw new Error("Unsupported receipt format. Please drop an image, PDF, or text invoice.");
      }
    }
  } finally {
    if (sharedWorker) {
      await sharedWorker.terminate().catch(() => {});
    }
  }

  return results
    .join("\n\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromReceiptFile(
  file: File,
  onProgress?: (status: string) => void
): Promise<string> {
  return extractTextFromReceiptFiles([file], onProgress);
}
