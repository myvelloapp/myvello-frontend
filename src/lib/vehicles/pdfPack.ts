export interface PdfPackItem {
  label: string;
  mimeType: string;
  filename: string;
  bytes: ArrayBuffer;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const PAGE_MARGIN = 24;

async function convertImageBytesToPng(bytes: ArrayBuffer, mimeType: string): Promise<Uint8Array> {
  const blob = new Blob([bytes], { type: mimeType || "image/png" });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image"));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png");
    });
    return new Uint8Array(await pngBlob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Merges multiple vehicle documents (PDF, JPG, PNG, WebP) into a single crisp PDF pack
 * purely client-side so decrypted bytes never touch unencrypted server storage.
 */
export async function buildCombinedVehiclePapersPdf(items: PdfPackItem[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();

  for (const item of items) {
    const lowerMime = (item.mimeType || "").toLowerCase();
    const lowerName = (item.filename || "").toLowerCase();
    const isPdf = lowerMime.includes("pdf") || lowerName.endsWith(".pdf");

    if (isPdf) {
      try {
        const srcDoc = await PDFDocument.load(item.bytes, { ignoreEncryption: true });
        const copiedPages = await merged.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((p) => merged.addPage(p));
        continue;
      } catch {
        // Skip unreadable PDF rather than failing the whole pack
        continue;
      }
    }

    const isJpeg = lowerMime.includes("jpeg") || lowerMime.includes("jpg") || lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg");
    const isPng = lowerMime.includes("png") || lowerName.endsWith(".png");

    try {
      const embedded = isJpeg
        ? await merged.embedJpg(item.bytes)
        : isPng
        ? await merged.embedPng(item.bytes)
        : await merged.embedPng(await convertImageBytesToPng(item.bytes, item.mimeType));

      const imgDims = embedded.scale(1);
      const isLandscape = imgDims.width > imgDims.height * 1.15;
      const pageWidth = isLandscape ? A4_HEIGHT : A4_WIDTH;
      const pageHeight = isLandscape ? A4_WIDTH : A4_HEIGHT;
      const maxW = pageWidth - PAGE_MARGIN * 2;
      const maxH = pageHeight - PAGE_MARGIN * 2;

      const scale = Math.min(maxW / imgDims.width, maxH / imgDims.height, 1);
      const drawW = imgDims.width * scale;
      const drawH = imgDims.height * scale;

      const page = merged.addPage([pageWidth, pageHeight]);
      page.drawImage(embedded, {
        x: (pageWidth - drawW) / 2,
        y: (pageHeight - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    } catch {
      // Skip unsupported image gracefully
    }
  }

  const pdfBytes = await merged.save();
  return new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
