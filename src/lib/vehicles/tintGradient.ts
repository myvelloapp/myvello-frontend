/**
 * Dynamic EMI-style thumbnail background generator:
 * ONLY applies a color-matched white-to-pastel gradient AFTER a converted cutout PNG/WebP exists
 * and its real dominant pixel tint has been extracted from the cutout.
 * Before conversion, returns a clean neutral white stage.
 */
export interface VehicleGradientStyle {
  background: string;
  borderColor: string;
  tint: string | null;
}

function darkenHex(hex: string, factor = 0.91): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#F5D5DC";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function isValidHex(hex?: string | null): hex is string {
  return Boolean(hex && /^#[0-9A-Fa-f]{6}$/.test(hex.trim()));
}

export function buildVehicleThumbnailGradient(
  dominantTint?: string | null,
  hasConvertedImage = false
): VehicleGradientStyle {
  // Strictly wait until the cutout image exists AND carries a pixel-extracted hex tint
  if (hasConvertedImage && isValidHex(dominantTint)) {
    const tint = dominantTint.trim();
    return {
      tint,
      background: `linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 22%, ${tint} 100%)`,
      borderColor: darkenHex(tint, 0.9),
    };
  }

  return {
    tint: null,
    background: "linear-gradient(180deg, #FFFFFF 0%, #FDF6F7 100%)",
    borderColor: "#F5D5DC",
  };
}

function toHexByte(v: number, min: number, max: number): string {
  return Math.max(min, Math.min(max, Math.round(v)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
}

/**
 * Client-side pixel tint extractor mirroring backend `VehicleImageCatalogService::extractPastelTintHexFromFile`.
 * Used immediately after manual vehicle photo cutout/compression in Create mode so the user sees
 * the exact matching white-to-pastel gradient privately BEFORE saving!
 */
export async function extractPastelTintHexFromBlob(blob: Blob): Promise<string | null> {
  if (typeof document === "undefined") return null;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const grid = 48;
    const canvas = document.createElement("canvas");
    canvas.width = grid;
    canvas.height = grid;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, grid, grid);
    ctx.drawImage(img, 0, 0, grid, grid);
    const data = ctx.getImageData(0, 0, grid, grid).data;

    const hueBuckets = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
    let totalOpaqueWeight = 0;
    let totalVibrantWeight = 0;
    let neutralR = 0;
    let neutralG = 0;
    let neutralB = 0;
    let neutralWeight = 0;
    let rawLumSum = 0;
    let rawLumCount = 0;

    for (let y = 0; y < grid; y++) {
      const yRatio = y / grid;
      const bodyWeight = yRatio >= 0.18 && yRatio <= 0.74 ? 2.2 : 0.7;

      for (let x = 0; x < grid; x++) {
        const i = (y * grid + x) * 4;
        const a = data[i + 3];
        // Ignore transparent pixels (~matches PHP GD alpha > 30 / 127)
        if (a < 194) continue;

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        rawLumSum += lum;
        rawLumCount++;

        const max = Math.max(r, g, b) / 255;
        const min = Math.min(r, g, b) / 255;
        const delta = max - min;
        const sat = max > 0 ? delta / max : 0;

        if (max < 0.14 || (max > 0.96 && sat < 0.05)) {
          neutralWeight += bodyWeight * 0.4;
          neutralR += r * bodyWeight * 0.4;
          neutralG += g * bodyWeight * 0.4;
          neutralB += b * bodyWeight * 0.4;
          continue;
        }

        totalOpaqueWeight += bodyWeight;

        if (sat >= 0.25 && delta > 0.09) {
          let hue = 0;
          if (max === r / 255) {
            hue = (((g - b) / 255) / delta + 6) % 6;
          } else if (max === g / 255) {
            hue = ((b - r) / 255) / delta + 2;
          } else {
            hue = ((r - g) / 255) / delta + 4;
          }
          const bucket = Math.floor(hue * 2) % 12;
          totalVibrantWeight += bodyWeight;
          const w = bodyWeight * (0.7 + sat * 0.6);
          hueBuckets[bucket].weight += w;
          hueBuckets[bucket].r += r * w;
          hueBuckets[bucket].g += g * w;
          hueBuckets[bucket].b += b * w;
        } else {
          neutralWeight += bodyWeight;
          neutralR += r * bodyWeight;
          neutralG += g * bodyWeight;
          neutralB += b * bodyWeight;
        }
      }
    }

    if (rawLumCount === 0) return null;

    const vibrantShare = totalOpaqueWeight > 0 ? totalVibrantWeight / totalOpaqueWeight : 0;
    let bestBucket = hueBuckets[0];
    for (const b of hueBuckets) {
      if (b.weight > bestBucket.weight) bestBucket = b;
    }

    if (bestBucket && vibrantShare >= 0.12 && bestBucket.weight > 0) {
      const r = bestBucket.r / bestBucket.weight;
      const g = bestBucket.g / bestBucket.weight;
      const b = bestBucket.b / bestBucket.weight;
      const mix = 0.78;
      return `#${toHexByte(r * (1 - mix) + 255 * mix, 210, 252)}${toHexByte(g * (1 - mix) + 255 * mix, 210, 252)}${toHexByte(b * (1 - mix) + 255 * mix, 210, 252)}`;
    }

    const avgLum = rawLumSum / rawLumCount;
    const nr = neutralWeight > 0 ? neutralR / neutralWeight : avgLum;
    const ng = neutralWeight > 0 ? neutralG / neutralWeight : avgLum;
    const nb = neutralWeight > 0 ? neutralB / neutralWeight : avgLum;
    const mix = avgLum >= 165 ? 0.8 : avgLum >= 95 ? 0.84 : 0.86;

    return `#${toHexByte(nr * (1 - mix) + 250 * mix, 216, 244)}${toHexByte(ng * (1 - mix) + 252 * mix, 219, 246)}${toHexByte(nb * (1 - mix) + 255 * mix, 224, 249)}`;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
