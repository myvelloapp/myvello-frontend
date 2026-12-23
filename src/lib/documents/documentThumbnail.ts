"use client";

export const MAX_DOCUMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function validateDocumentFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const isAllowedExt = /\.(jpe?g|png|webp|pdf)$/i.test(lower);
  const isAllowedMime =
    ACCEPTED_DOCUMENT_MIME_TYPES.includes(file.type) ||
    (file.type === "" && isAllowedExt);

  if (!isAllowedMime && !isAllowedExt) {
    return `"${file.name}" is not supported. Please upload JPG, PNG, WEBP, or PDF files.`;
  }

  if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 10 MB maximum file size limit.`;
  }

  return null;
}

export function isPdfDocumentFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

/**
 * Generates a crisp WebP/PNG thumbnail File directly in the browser:
 * - For PDFs: renders Page 1 via pdfjs-dist so the actual document page appears as thumbnail
 * - For Images: scales cleanly to <= 520px width while preserving aspect ratio
 */
export async function generateDocumentThumbnail(
  file: File
): Promise<{ thumbnailFile: File | null; previewDataUrl: string | null; pageCount: number }> {
  if (typeof document === "undefined") {
    return { thumbnailFile: null, previewDataUrl: null, pageCount: 1 };
  }

  if (isPdfDocumentFile(file)) {
    try {
      const pdfjs = await import("pdfjs-dist");
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      }

      const buf = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({
        data: new Uint8Array(buf),
        useSystemFonts: true,
      }).promise;

      const pageCount = Math.max(1, pdf.numPages || 1);
      const page = await pdf.getPage(1);
      const unscaled = page.getViewport({ scale: 1 });
      const targetWidth = 520;
      const scale = Math.max(0.5, Math.min(2.2, targetWidth / Math.max(1, unscaled.width)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { thumbnailFile: null, previewDataUrl: null, pageCount };
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const thumbBlob = await canvasToThumbBlob(canvas);
      const previewDataUrl = canvas.toDataURL("image/webp", 0.85);
      const thumbnailFile = thumbBlob
        ? new File([thumbBlob], `${stemName(file.name)}_thumb.webp`, { type: thumbBlob.type })
        : null;

      return { thumbnailFile, previewDataUrl, pageCount };
    } catch {
      return { thumbnailFile: null, previewDataUrl: null, pageCount: 1 };
    }
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 520;
    const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close?.();
      return { thumbnailFile: null, previewDataUrl: null, pageCount: 1 };
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const thumbBlob = await canvasToThumbBlob(canvas);
    const previewDataUrl = canvas.toDataURL("image/webp", 0.85);
    const thumbnailFile = thumbBlob
      ? new File([thumbBlob], `${stemName(file.name)}_thumb.webp`, { type: thumbBlob.type })
      : null;

    return { thumbnailFile, previewDataUrl, pageCount: 1 };
  } catch {
    return { thumbnailFile: null, previewDataUrl: null, pageCount: 1 };
  }
}

async function canvasToThumbBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  const webp = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.84)
  );
  if (webp && webp.type === "image/webp") return webp;

  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85)
  );
}

function stemName(name: string): string {
  return name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "_") || "doc";
}
