/**
 * Dynamic EMI-style thumbnail background generator powered by OKLCH perceptual color space:
 * Extracts the vehicle's true painted-body hue (ignoring transparent ground shadows, edge halos,
 * black rubber tires, and window sky glare) and converts it into a crisp, uniform pastel surface
 * matching Material You tonal rules (L ≈ 0.915, controlled chroma C).
 */
export interface VehicleGradientStyle {
  background: string;
  borderColor: string;
  tint: string | null;
}

function darkenHex(hex: string, factor = 0.90): string {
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

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function rgbToOklch(r8: number, g8: number, b8: number): { L: number; C: number; h: number } {
  const r = srgbToLinear(r8 / 255);
  const g = srgbToLinear(g8 / 255);
  const b = srgbToLinear(b8 / 255);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;

  return { L, C, h };
}

function oklchToLinearRgb(L: number, C: number, hDeg: number): [number, number, number] {
  const rad = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const bb = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bb;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return [r, g, b];
}

function oklchToHex(L: number, C: number, hDeg: number): string {
  // Gamut-fit chroma cleanly so hues never clip/shift
  let c = Math.max(0, C);
  let rgb = oklchToLinearRgb(L, c, hDeg);
  let steps = 0;
  while (
    c > 0.001 &&
    steps < 14 &&
    (rgb[0] < 0 || rgb[0] > 1 || rgb[1] < 0 || rgb[1] > 1 || rgb[2] < 0 || rgb[2] > 1)
  ) {
    c *= 0.88;
    rgb = oklchToLinearRgb(L, c, hDeg);
    steps += 1;
  }

  const toByte = (v: number) =>
    Math.max(0, Math.min(255, Math.round(linearToSrgb(Math.max(0, Math.min(1, v))) * 255)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

function hueHintFromColorName(color?: string | null): number | null {
  const c = (color || "").toLowerCase().trim();
  if (!c) return null;
  if (/\b(maroon|burgundy|garnet|wine)\b/.test(c)) return 14;
  if (/\b(red|crimson|scarlet|ruby|cherry|fiery|flame)\b/.test(c)) return 26;
  if (/\b(orange|tangerine|coral|saffron|papaya)\b/.test(c)) return 46;
  if (/\b(brown|bronze|copper|mocha|espresso|chocolate|magma)\b/.test(c)) return 58;
  if (/\b(gold|golden|yellow|mustard|amber)\b/.test(c)) return 88;
  if (/\b(green|olive|emerald|forest|mint|sage)\b/.test(c)) return 152;
  if (/\b(teal|aqua|cyan|turquoise)\b/.test(c)) return 195;
  if (/\b(blue|navy|cobalt|sapphire|indigo|azure|nexa)\b/.test(c)) return 255;
  if (/\b(purple|violet|plum|lavender|magenta)\b/.test(c)) return 305;
  return null;
}

/**
 * Client-side OKLCH pastel tint extractor mirroring backend `VehicleImageCatalogService::extractPastelTintHexFromFile`.
 * Used immediately after manual vehicle photo cutout/compression so the preview matches backend 1:1.
 */
export async function extractPastelTintHexFromBlob(
  blob: Blob,
  fallbackColor?: string | null
): Promise<string | null> {
  if (typeof document === "undefined") return null;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const grid = 64;
    const canvas = document.createElement("canvas");
    canvas.width = grid;
    canvas.height = grid;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, grid, grid);
    ctx.drawImage(img, 0, 0, grid, grid);
    const data = ctx.getImageData(0, 0, grid, grid).data;

    const BINS = 36; // 10° precision per bin
    const bins = Array.from({ length: BINS }, () => ({
      weight: 0,
      chromaSum: 0,
      sinSum: 0,
      cosSum: 0,
    }));

    let totalBodyWeight = 0;
    let totalColoredWeight = 0;
    let lumSum = 0;
    let lumWeight = 0;

    for (let y = 0; y < grid; y += 1) {
      const yRatio = y / grid;
      // Focus strongly on painted doors/hood/panels (32%–76%), avoid sky/glass glare & black tires
      const bodyWeight =
        yRatio >= 0.32 && yRatio <= 0.76 ? 2.4 : yRatio >= 0.16 && yRatio < 0.32 ? 0.7 : 0.25;

      for (let x = 0; x < grid; x += 1) {
        const i = (y * grid + x) * 4;
        const a = data[i + 3];
        // Strictly ignore transparent BG, edge halos, and soft ground shadows
        if (a < 230) continue;

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const { L, C, h } = rgbToOklch(r, g, b);

        lumSum += L * bodyWeight;
        lumWeight += bodyWeight;

        // Ignore pure black rubber/undercarriage and blown-out white specular glints
        if (L < 0.14 || (L > 0.96 && C < 0.025)) {
          continue;
        }

        totalBodyWeight += bodyWeight;

        // Capture both vivid paints (C >= 0.032) AND deep dark/metallic paints (forest green, navy, maroon)
        // using relative chroma C/L so pale blue windshield reflections (high L, low C/L) don't win!
        const relChroma = C / Math.max(0.18, L);
        const isDarkPaint = C >= 0.018 && L >= 0.16 && L <= 0.48 && relChroma >= 0.055;
        const isVividPaint = C >= 0.032 && L <= 0.93;

        if (isVividPaint || isDarkPaint) {
          const bin = Math.floor(h / 10) % BINS;
          const strength = isVividPaint ? Math.min(0.28, C) * 4.5 : relChroma * 1.8;
          const w = bodyWeight * (0.6 + strength);
          const rad = (h * Math.PI) / 180;
          bins[bin].weight += w;
          bins[bin].chromaSum += C * w;
          bins[bin].sinSum += Math.sin(rad) * w;
          bins[bin].cosSum += Math.cos(rad) * w;
          totalColoredWeight += bodyWeight;
        }
      }
    }

    if (lumWeight === 0) return null;

    // Pick strongest 30° arc (winning bin ± 1 neighbor)
    let bestBin = 0;
    let bestArcWeight = 0;
    for (let i = 0; i < BINS; i += 1) {
      const prev = (i + BINS - 1) % BINS;
      const next = (i + 1) % BINS;
      const arcW = bins[prev].weight + bins[i].weight + bins[next].weight;
      if (arcW > bestArcWeight) {
        bestArcWeight = arcW;
        bestBin = i;
      }
    }

    const prevB = (bestBin + BINS - 1) % BINS;
    const nextB = (bestBin + 1) % BINS;
    const arcIndices = [prevB, bestBin, nextB];
    const totalBinWeighted = bins.reduce((acc, b) => acc + b.weight, 0);
    const coloredShare = totalBodyWeight > 0 ? totalColoredWeight / totalBodyWeight : 0;
    const dominance = totalBinWeighted > 0 ? bestArcWeight / totalBinWeighted : 0;

    if (coloredShare >= 0.04 && dominance >= 0.34 && bestArcWeight > 0) {
      let sinS = 0;
      let cosS = 0;
      let cSum = 0;
      let wSum = 0;
      for (const idx of arcIndices) {
        sinS += bins[idx].sinSum;
        cosS += bins[idx].cosSum;
        cSum += bins[idx].chromaSum;
        wSum += bins[idx].weight;
      }
      let avgH = (Math.atan2(sinS, cosS) * 180) / Math.PI;
      if (avgH < 0) avgH += 360;
      const avgC = cSum / wSum;
      const targetL = avgH >= 70 && avgH <= 195 ? 0.926 : 0.916;
      const targetC = Math.max(0.040, Math.min(0.068, 0.034 + avgC * 0.24));
      return oklchToHex(targetL, targetC, avgH);
    }

    // Strictly derive from actual image pixels (never let stale RC text like "DESERT YELLOW"
    // tint a custom-uploaded dark green or black vehicle!)
    void fallbackColor;

    // True neutral pastel matching actual vehicle brightness (no fake baby-blue cast!)
    const avgL = lumSum / lumWeight;
    if (avgL >= 0.78) return "#EEF0F3"; // White / Pearl
    if (avgL >= 0.56) return "#E9ECEF"; // Silver
    if (avgL >= 0.36) return "#E4E7EB"; // Mid Grey
    return "#DEE1E6"; // Black / Dark Charcoal
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
