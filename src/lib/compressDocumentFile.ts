/**
 * Client-side, visually lossless image compression executed BEFORE uploading
 * to MyVello's AES-256 encrypted vault (Documents & Vehicle Garage).
 *
 * - Keeps text, RC numbers, signatures & QR codes razor-sharp (max 2000px longest side).
 * - Converts large photos to compact WebP (q=0.84) or JPEG fallback.
 * - Preserves transparency when present (PNG/WebP).
 * - NEVER makes a file larger: returns the original if savings are < 5%.
 * - Leaves PDFs untouched on the client (handled losslessly server-side if Ghostscript is available).
 */
const MAX_DIMENSION = 2000;
const QUALITY = 0.84;
const MIN_COMPRESS_BYTES = 40 * 1024; // Skip tiny images < 40 KB

function replaceExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  return `${base || "document"}.${ext}`;
}

export async function compressDocumentFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }
  if (file.size < MIN_COMPRESS_BYTES) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    let source: CanvasImageSource;
    let origW: number;
    let origH: number;

    if (typeof createImageBitmap === "function") {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch {
        bitmap = await createImageBitmap(file);
      }
      source = bitmap;
      origW = bitmap.width;
      origH = bitmap.height;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = objectUrl!;
      });
      source = img;
      origW = img.naturalWidth || img.width;
      origH = img.naturalHeight || img.height;
    }

    if (origW <= 0 || origH <= 0) return file;

    const longest = Math.max(origW, origH);
    const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetW, targetH);

    // Prefer WebP for best quality-per-byte ratio on documents & camera photos
    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY)
    );

    const candidateBlob =
      webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0
        ? webpBlob
        : await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, file.type === "image/png" ? "image/png" : "image/jpeg", QUALITY)
          );

    if (!candidateBlob || candidateBlob.size === 0) {
      return file;
    }

    // Strict safety rule: only accept compressed version if meaningfully smaller (>= 5% savings)
    if (candidateBlob.size >= file.size * 0.95) {
      return file;
    }

    const ext =
      candidateBlob.type === "image/webp"
        ? "webp"
        : candidateBlob.type === "image/png"
        ? "png"
        : "jpg";

    return new File([candidateBlob], replaceExtension(file.name, ext), {
      type: candidateBlob.type,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
