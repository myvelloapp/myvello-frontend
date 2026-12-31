import type { BillingCycle } from "@/types/subscription";

export type SubscriptionBrandKey =
  | "myvello"
  | "netflix"
  | "google_one"
  | "spotify"
  | "youtube"
  | "amazon_prime"
  | "icloud"
  | "apple_tv"
  | "apple_music"
  | "chatgpt"
  | "claude"
  | "microsoft_365"
  | "notion"
  | "adobe"
  | "canva"
  | "figma"
  | "github"
  | "dropbox"
  | "zoom"
  | "slack"
  | "discord"
  | "jiohotstar"
  | "sonyliv"
  | "zee5"
  | "jio"
  | "airtel"
  | "playstation"
  | "xbox"
  | "linkedin"
  | "duolingo"
  | "audible"
  | "perplexity"
  | "coursera"
  | "cultfit"
  | "swiggy"
  | "zomato"
  | "nordvpn"
  | "1password"
  | "cursor";

export interface SubscriptionBrandMeta {
  key: SubscriptionBrandKey;
  displayName: string;
  domain: string;
  keywords: string[];
  accentColor: string;
  rimColor: string;
  heroGradient: string;
  tileBg: string;
  shortLabel: string;
}

export interface SubscriptionVisualTheme {
  brandKey: SubscriptionBrandKey | null;
  displayBrand: string;
  domain: string | null;
  accentColor: string;
  rimColor: string;
  heroGradient: string;
  tileBg: string;
  shortLabel: string;
}

export const SUBSCRIPTION_BRANDS: SubscriptionBrandMeta[] = [
  {
    key: "myvello",
    displayName: "MyVello",
    domain: "myvello.app",
    keywords: ["myvello", "myvello pro", "myvello ultra", "vello"],
    accentColor: "#B45309",
    rimColor: "#C2571A",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FDF3E7 54%, #F6DCBE 100%)",
    tileBg: "#FDF3E7",
    shortLabel: "Personal Finance",
  },
  {
    key: "netflix",
    displayName: "Netflix",
    domain: "netflix.com",
    keywords: ["netflix"],
    accentColor: "#E50914",
    rimColor: "#EF4444",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF1F2 54%, #FFE0E3 100%)",
    tileBg: "#141414",
    shortLabel: "Entertainment",
  },
  {
    key: "google_one",
    displayName: "Google One",
    domain: "one.google.com",
    keywords: ["google one", "google workspace", "google drive", "google play"],
    accentColor: "#4285F4",
    rimColor: "#6366F1",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #DCE8FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Cloud Storage",
  },
  {
    key: "spotify",
    displayName: "Spotify",
    domain: "spotify.com",
    keywords: ["spotify"],
    accentColor: "#1DB954",
    rimColor: "#10B981",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #ECFFF4 54%, #CCF7DE 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Music",
  },
  {
    key: "youtube",
    displayName: "YouTube Premium",
    domain: "youtube.com",
    keywords: ["youtube", "yt premium"],
    accentColor: "#FF0000",
    rimColor: "#F43F5E",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF1F2 54%, #FFE2E6 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Video Streaming",
  },
  {
    key: "amazon_prime",
    displayName: "Amazon Prime",
    domain: "primevideo.com",
    keywords: ["amazon prime", "prime video", "amazon"],
    accentColor: "#00A8E1",
    rimColor: "#0EA5E9",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #ECF9FF 54%, #CDEEFF 100%)",
    tileBg: "#00A8E1",
    shortLabel: "Streaming & Shopping",
  },
  {
    key: "icloud",
    displayName: "Apple iCloud+",
    domain: "icloud.com",
    keywords: ["icloud", "apple icloud", "apple one"],
    accentColor: "#007AFF",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EDF5FF 54%, #D2E6FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Cloud Storage",
  },
  {
    key: "apple_music",
    displayName: "Apple Music",
    domain: "music.apple.com",
    keywords: ["apple music"],
    accentColor: "#FA243C",
    rimColor: "#F43F5E",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF0F3 54%, #FFD9E2 100%)",
    tileBg: "#FA243C",
    shortLabel: "Music",
  },
  {
    key: "apple_tv",
    displayName: "Apple TV+",
    domain: "tv.apple.com",
    keywords: ["apple tv"],
    accentColor: "#1D1D1F",
    rimColor: "#6366F1",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F4F3FF 54%, #E3DFFF 100%)",
    tileBg: "#1D1D1F",
    shortLabel: "Video Streaming",
  },
  {
    key: "chatgpt",
    displayName: "ChatGPT",
    domain: "openai.com",
    keywords: ["chatgpt", "openai"],
    accentColor: "#10A37F",
    rimColor: "#14B8A6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EBFCF7 54%, #CCF5EA 100%)",
    tileBg: "#10A37F",
    shortLabel: "AI Tools",
  },
  {
    key: "claude",
    displayName: "Claude",
    domain: "claude.ai",
    keywords: ["claude", "anthropic"],
    accentColor: "#D97757",
    rimColor: "#F59E0B",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF5F0 54%, #FDE3D5 100%)",
    tileBg: "#F4EBE3",
    shortLabel: "AI Tools",
  },
  {
    key: "perplexity",
    displayName: "Perplexity",
    domain: "perplexity.ai",
    keywords: ["perplexity"],
    accentColor: "#20808D",
    rimColor: "#06B6D4",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #ECFAFC 54%, #CEEFE4 100%)",
    tileBg: "#19353B",
    shortLabel: "AI Tools",
  },
  {
    key: "microsoft_365",
    displayName: "Microsoft 365",
    domain: "microsoft.com",
    keywords: ["microsoft 365", "office 365", "microsoft office", "onedrive", "microsoft"],
    accentColor: "#D83B01",
    rimColor: "#6366F1",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F4F1FF 54%, #E2DCFF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Productivity",
  },
  {
    key: "notion",
    displayName: "Notion",
    domain: "notion.so",
    keywords: ["notion"],
    accentColor: "#191919",
    rimColor: "#7C3AED",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F4F2FF 54%, #E5E0FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Productivity",
  },
  {
    key: "canva",
    displayName: "Canva",
    domain: "canva.com",
    keywords: ["canva"],
    accentColor: "#00C4CC",
    rimColor: "#7C3AED",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEFBFC 54%, #D2F4F7 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Design & Software",
  },
  {
    key: "adobe",
    displayName: "Adobe Creative Cloud",
    domain: "adobe.com",
    keywords: ["adobe", "photoshop", "lightroom", "premiere"],
    accentColor: "#FA0F00",
    rimColor: "#EF4444",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF1F0 54%, #FFDAD6 100%)",
    tileBg: "#FA0F00",
    shortLabel: "Software",
  },
  {
    key: "figma",
    displayName: "Figma",
    domain: "figma.com",
    keywords: ["figma"],
    accentColor: "#A259FF",
    rimColor: "#8B5CF6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F4EEFF 54%, #E3D6FF 100%)",
    tileBg: "#1E1E1E",
    shortLabel: "Software",
  },
  {
    key: "github",
    displayName: "GitHub",
    domain: "github.com",
    keywords: ["github", "copilot"],
    accentColor: "#24292F",
    rimColor: "#6366F1",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F1F3F9 54%, #DEE3F0 100%)",
    tileBg: "#24292F",
    shortLabel: "Software",
  },
  {
    key: "cursor",
    displayName: "Cursor",
    domain: "cursor.com",
    keywords: ["cursor"],
    accentColor: "#111827",
    rimColor: "#7C3AED",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F2F0FF 54%, #E0DAFF 100%)",
    tileBg: "#111827",
    shortLabel: "AI & Code",
  },
  {
    key: "dropbox",
    displayName: "Dropbox",
    domain: "dropbox.com",
    keywords: ["dropbox"],
    accentColor: "#0061FF",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #D4E4FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Cloud Storage",
  },
  {
    key: "zoom",
    displayName: "Zoom",
    domain: "zoom.us",
    keywords: ["zoom"],
    accentColor: "#0B5CFF",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #D6E4FF 100%)",
    tileBg: "#0B5CFF",
    shortLabel: "Productivity",
  },
  {
    key: "slack",
    displayName: "Slack",
    domain: "slack.com",
    keywords: ["slack"],
    accentColor: "#4A154B",
    rimColor: "#8B5CF6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F8EEFF 54%, #EBD6FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Productivity",
  },
  {
    key: "discord",
    displayName: "Discord Nitro",
    domain: "discord.com",
    keywords: ["discord"],
    accentColor: "#5865F2",
    rimColor: "#6366F1",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EFF1FF 54%, #D8DDFF 100%)",
    tileBg: "#5865F2",
    shortLabel: "Gaming",
  },
  {
    key: "jiohotstar",
    displayName: "JioHotstar",
    domain: "hotstar.com",
    keywords: ["hotstar", "jiohotstar", "disney+", "disney hotstar"],
    accentColor: "#0F5CE6",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #D4E4FF 100%)",
    tileBg: "#0A1B48",
    shortLabel: "Video Streaming",
  },
  {
    key: "sonyliv",
    displayName: "SonyLIV",
    domain: "sonyliv.com",
    keywords: ["sonyliv", "sony liv"],
    accentColor: "#F59E0B",
    rimColor: "#8B5CF6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF7E6 54%, #FDE7B8 100%)",
    tileBg: "#111827",
    shortLabel: "Video Streaming",
  },
  {
    key: "zee5",
    displayName: "ZEE5",
    domain: "zee5.com",
    keywords: ["zee5", "zee 5"],
    accentColor: "#8230C6",
    rimColor: "#A855F7",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F6EEFF 54%, #E6D3FF 100%)",
    tileBg: "#1A0529",
    shortLabel: "Video Streaming",
  },
  {
    key: "jio",
    displayName: "JioFiber / Jio",
    domain: "jio.com",
    keywords: ["jiofiber", "jio fiber", "jiocinema", "jio"],
    accentColor: "#0F3CC9",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF3FF 54%, #D4E0FF 100%)",
    tileBg: "#0F3CC9",
    shortLabel: "Internet",
  },
  {
    key: "airtel",
    displayName: "Airtel",
    domain: "airtel.in",
    keywords: ["airtel", "xstream"],
    accentColor: "#E40000",
    rimColor: "#EF4444",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF1F0 54%, #FFD9D6 100%)",
    tileBg: "#E40000",
    shortLabel: "Internet",
  },
  {
    key: "playstation",
    displayName: "PlayStation Plus",
    domain: "playstation.com",
    keywords: ["playstation", "ps plus", "psn"],
    accentColor: "#003791",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EDF3FF 54%, #D0E0FF 100%)",
    tileBg: "#003791",
    shortLabel: "Gaming",
  },
  {
    key: "xbox",
    displayName: "Xbox Game Pass",
    domain: "xbox.com",
    keywords: ["xbox", "game pass"],
    accentColor: "#107C10",
    rimColor: "#10B981",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #ECFDF1 54%, #CCF7DA 100%)",
    tileBg: "#107C10",
    shortLabel: "Gaming",
  },
  {
    key: "linkedin",
    displayName: "LinkedIn Premium",
    domain: "linkedin.com",
    keywords: ["linkedin"],
    accentColor: "#0A66C2",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EDF5FF 54%, #D0E4FF 100%)",
    tileBg: "#0A66C2",
    shortLabel: "Productivity",
  },
  {
    key: "duolingo",
    displayName: "Duolingo",
    domain: "duolingo.com",
    keywords: ["duolingo"],
    accentColor: "#58CC02",
    rimColor: "#22C55E",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F0FFE8 54%, #D6FAC2 100%)",
    tileBg: "#58CC02",
    shortLabel: "Education",
  },
  {
    key: "audible",
    displayName: "Audible",
    domain: "audible.in",
    keywords: ["audible"],
    accentColor: "#F8991D",
    rimColor: "#F59E0B",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF7EA 54%, #FFE5BD 100%)",
    tileBg: "#F8991D",
    shortLabel: "Audio & Books",
  },
  {
    key: "coursera",
    displayName: "Coursera",
    domain: "coursera.org",
    keywords: ["coursera"],
    accentColor: "#0056D2",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EDF4FF 54%, #D2E3FF 100%)",
    tileBg: "#0056D2",
    shortLabel: "Education",
  },
  {
    key: "cultfit",
    displayName: "Cult.fit",
    domain: "cult.fit",
    keywords: ["cult.fit", "cultfit", "cult fit"],
    accentColor: "#FF3278",
    rimColor: "#EC4899",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF0F6 54%, #FFD6E8 100%)",
    tileBg: "#171717",
    shortLabel: "Fitness",
  },
  {
    key: "swiggy",
    displayName: "Swiggy One",
    domain: "swiggy.com",
    keywords: ["swiggy"],
    accentColor: "#FC8019",
    rimColor: "#F97316",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF4EA 54%, #FFE0C2 100%)",
    tileBg: "#FC8019",
    shortLabel: "Membership",
  },
  {
    key: "zomato",
    displayName: "Zomato Gold",
    domain: "zomato.com",
    keywords: ["zomato"],
    accentColor: "#E23744",
    rimColor: "#EF4444",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF0F1 54%, #FFD9DC 100%)",
    tileBg: "#E23744",
    shortLabel: "Membership",
  },
  {
    key: "nordvpn",
    displayName: "NordVPN",
    domain: "nordvpn.com",
    keywords: ["nordvpn", "nord vpn"],
    accentColor: "#4687FF",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #D4E4FF 100%)",
    tileBg: "#FFFFFF",
    shortLabel: "Security",
  },
  {
    key: "1password",
    displayName: "1Password",
    domain: "1password.com",
    keywords: ["1password"],
    accentColor: "#0572EC",
    rimColor: "#3B82F6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EDF5FF 54%, #CFE4FF 100%)",
    tileBg: "#0572EC",
    shortLabel: "Security",
  },
];

export function matchSubscriptionBrand(
  name?: string | null,
  merchant?: string | null
): SubscriptionBrandMeta | undefined {
  const combined = `${merchant || ""} ${name || ""}`.toLowerCase().trim();
  if (!combined) return undefined;

  for (const brand of SUBSCRIPTION_BRANDS) {
    if (brand.keywords.some((kw) => combined.includes(kw))) {
      return brand;
    }
  }
  return undefined;
}

export function extractDomainFromUrlOrMerchant(
  websiteUrl?: string | null,
  merchant?: string | null,
  name?: string | null
): string | null {
  if (websiteUrl) {
    try {
      const normalized = /^https?:\/\//i.test(websiteUrl)
        ? websiteUrl
        : `https://${websiteUrl}`;
      const host = new URL(normalized).hostname.replace(/^www\./, "");
      if (host.includes(".")) return host;
    } catch {
      // Ignore invalid URL
    }
  }

  const raw = (merchant || name || "").trim().toLowerCase();
  if (!raw) return null;

  // If the merchant already contains a domain like "example.com"
  const domainMatch = raw.match(/\b([a-z0-9-]+\.[a-z]{2,10})\b/);
  if (domainMatch) {
    return domainMatch[1];
  }

  // Infer a clean .com lookup domain for single/dual-word unknown services (e.g. "Grammarly", "Mubi")
  const alphaOnly = raw
    .replace(/\b(plus|pro|premium|plan|subscription|monthly|yearly|annual)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
  if (alphaOnly.length >= 3 && alphaOnly.length <= 24) {
    return `${alphaOnly}.com`;
  }

  return null;
}

export function getSubscriptionVisualTheme({
  name,
  merchant,
  categoryName,
  websiteUrl,
}: {
  name?: string | null;
  merchant?: string | null;
  categoryName?: string | null;
  websiteUrl?: string | null;
}): SubscriptionVisualTheme {
  const matched = matchSubscriptionBrand(name, merchant);
  if (matched) {
    return {
      brandKey: matched.key,
      displayBrand: matched.displayName,
      domain: matched.domain,
      accentColor: matched.accentColor,
      rimColor: matched.rimColor,
      heroGradient: matched.heroGradient,
      tileBg: matched.tileBg,
      shortLabel: categoryName || matched.shortLabel,
    };
  }

  const catLower = (categoryName || "").toLowerCase();
  const domain = extractDomainFromUrlOrMerchant(websiteUrl, merchant, name);

  if (catLower.includes("cloud") || catLower.includes("internet")) {
    return {
      brandKey: null,
      displayBrand: merchant || name || "Subscription",
      domain,
      accentColor: "#3B82F6",
      rimColor: "#6366F1",
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEF4FF 54%, #D4E4FF 100%)",
      tileBg: "#EFF6FF",
      shortLabel: categoryName || "Cloud",
    };
  }

  if (catLower.includes("video") || catLower.includes("entertain") || catLower.includes("gaming")) {
    return {
      brandKey: null,
      displayBrand: merchant || name || "Subscription",
      domain,
      accentColor: "#7C3AED",
      rimColor: "#8B5CF6",
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F4EEFF 54%, #E4D6FF 100%)",
      tileBg: "#F5F3FF",
      shortLabel: categoryName || "Entertainment",
    };
  }

  if (catLower.includes("music") || catLower.includes("ai") || catLower.includes("fitness")) {
    return {
      brandKey: null,
      displayBrand: merchant || name || "Subscription",
      domain,
      accentColor: "#14B8A6",
      rimColor: "#6366F1",
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EEFBF8 54%, #D2F4EC 100%)",
      tileBg: "#F0FDFA",
      shortLabel: categoryName || "Membership",
    };
  }

  return {
    brandKey: null,
    displayBrand: merchant || name || "Subscription",
    domain,
    accentColor: "#6D28D9",
    rimColor: "#8B5CF6",
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F5F2FF 54%, #E6DFFE 100%)",
    tileBg: "#F5F3FF",
    shortLabel: categoryName || "Subscription",
  };
}

export function parseLocalIsoDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  // Pure calendar date ("YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS" without timezone suffix)
  if (/^\d{4}-\d{2}-\d{2}(?:$|\s+\d{2}:\d{2})/.test(trimmed)) {
    const parts = trimmed.slice(0, 10).split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    const [y, m, d] = parts;
    return new Date(y, m - 1, d);
  }

  // Timezone-aware ISO string (e.g. "2026-12-23T18:30:00.000000Z") -> resolve local calendar day
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }

  const iso = trimmed.slice(0, 10);
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d);
}

export function toLocalIsoDateString(dateStr?: string | null, fallback = ""): string {
  const parsed = parseLocalIsoDate(dateStr);
  if (!parsed) return fallback;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeSubscriptionDaysUntil(
  nextPaymentDate?: string | null,
  fallbackDays?: number | null
): number | null {
  const parsed = parseLocalIsoDate(nextPaymentDate);
  if (!parsed) {
    return typeof fallbackDays === "number" ? fallbackDays : null;
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatSubscriptionDate(dateStr?: string | null): string {
  const parsed = parseLocalIsoDate(dateStr);
  if (!parsed) return "—";
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mon = SHORT_MONTHS[parsed.getMonth()] || "";
  return `${dd} ${mon}, ${parsed.getFullYear()}`;
}

export function getBillingCycleLabel(cycle: BillingCycle | string, compact = false): string {
  switch (cycle) {
    case "daily":
      return compact ? "/ day" : "Daily";
    case "weekly":
      return compact ? "/ week" : "Weekly";
    case "monthly":
      return compact ? "/ month" : "Monthly";
    case "quarterly":
      return compact ? "/ quarter" : "Quarterly";
    case "half_yearly":
      return compact ? "/ 6 mos" : "Half-Yearly";
    case "yearly":
      return compact ? "/ year" : "Yearly";
    default:
      return compact ? "/ cycle" : "Custom";
  }
}

export function computeMonthlyEquivalent(
  amount: number,
  cycle: BillingCycle | string,
  interval = 1
): number {
  const safeAmount = Number(amount) || 0;
  const safeInterval = Math.max(1, Number(interval) || 1);
  switch (cycle) {
    case "daily":
      return (safeAmount * 30) / safeInterval;
    case "weekly":
      return ((safeAmount * 52) / 12) / safeInterval;
    case "monthly":
      return safeAmount / safeInterval;
    case "quarterly":
      return safeAmount / 3 / safeInterval;
    case "half_yearly":
      return safeAmount / 6 / safeInterval;
    case "yearly":
      return safeAmount / 12 / safeInterval;
    default:
      return safeAmount / safeInterval;
  }
}

export interface SubscriptionCycleProgress {
  daysLeft: number | null;
  totalCycleDays: number;
  /** Elapsed cycle fraction from 0 to 1 toward the next due date. */
  progress: number;
}

/**
 * Compute remaining days and current billing-cycle completion ratio for circular progress rings.
 */
export function computeSubscriptionCycleProgress(
  nextPaymentDate?: string | null,
  billingCycle: BillingCycle | string = "monthly",
  billingInterval = 1,
  fallbackDays?: number | null
): SubscriptionCycleProgress {
  const safeInterval = Math.max(1, Number(billingInterval) || 1);
  const daysLeft = computeSubscriptionDaysUntil(nextPaymentDate, fallbackDays);
  const nextDue = parseLocalIsoDate(nextPaymentDate);

  let totalCycleDays: number;
  if (billingCycle === "daily") {
    totalCycleDays = 1 * safeInterval;
  } else if (billingCycle === "weekly") {
    totalCycleDays = 7 * safeInterval;
  } else if (nextDue) {
    const monthsStep =
      billingCycle === "yearly"
        ? 12 * safeInterval
        : billingCycle === "half_yearly"
        ? 6 * safeInterval
        : billingCycle === "quarterly"
        ? 3 * safeInterval
        : 1 * safeInterval;

    const prevDue = new Date(
      nextDue.getFullYear(),
      nextDue.getMonth() - monthsStep,
      nextDue.getDate()
    );
    const diff = Math.round(
      (nextDue.getTime() - prevDue.getTime()) / (1000 * 60 * 60 * 24)
    );
    totalCycleDays = Math.max(1, diff || 30);
  } else {
    totalCycleDays =
      billingCycle === "yearly"
        ? 365 * safeInterval
        : billingCycle === "half_yearly"
        ? 182 * safeInterval
        : billingCycle === "quarterly"
        ? 91 * safeInterval
        : 30 * safeInterval;
  }

  if (daysLeft === null) {
    return { daysLeft: null, totalCycleDays, progress: 0 };
  }

  if (daysLeft <= 0) {
    return { daysLeft, totalCycleDays, progress: 1 };
  }

  if (daysLeft >= totalCycleDays) {
    return { daysLeft, totalCycleDays, progress: 0.08 };
  }

  const ratio = (totalCycleDays - daysLeft) / totalCycleDays;
  return {
    daysLeft,
    totalCycleDays,
    progress: Math.max(0.08, Math.min(1, ratio)),
  };
}

function addMonthsNoOverflowLocal(date: Date, months: number): Date {
  const targetMonthIndex = date.getMonth() + months;
  const targetYear = date.getFullYear() + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(date.getDate(), maxDayInMonth);
  return new Date(targetYear, normalizedMonth, clampedDay);
}

/**
 * Advance a local calendar Date forward by N billing cycles matching backend SubscriptionBillingService.
 */
export function addSubscriptionCycles(
  baseDate: Date,
  billingCycle: BillingCycle | string = "monthly",
  billingInterval = 1,
  cycles = 1
): Date {
  const step = Math.max(1, Number(billingInterval) || 1) * Math.max(1, cycles);
  const result = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate()
  );

  switch (billingCycle) {
    case "daily":
    case "custom":
      result.setDate(result.getDate() + step);
      return result;
    case "weekly":
      result.setDate(result.getDate() + step * 7);
      return result;
    case "monthly":
      return addMonthsNoOverflowLocal(result, step);
    case "quarterly":
      return addMonthsNoOverflowLocal(result, step * 3);
    case "half_yearly":
      return addMonthsNoOverflowLocal(result, step * 6);
    case "yearly":
      return addMonthsNoOverflowLocal(result, step * 12);
    default:
      return addMonthsNoOverflowLocal(result, step);
  }
}

function formatDateObjIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function formatCycleDurationPhrase(
  billingCycle: BillingCycle | string = "monthly",
  billingInterval = 1
): string {
  const safe = Math.max(1, Number(billingInterval) || 1);
  switch (billingCycle) {
    case "daily":
      return safe === 1 ? "1 day" : `${safe} days`;
    case "weekly":
      return safe === 1 ? "1 week" : `${safe} weeks`;
    case "monthly":
      return safe === 1 ? "1 month" : `${safe} months`;
    case "quarterly":
      return safe === 1 ? "3 months" : `${safe * 3} months`;
    case "half_yearly":
      return safe === 1 ? "6 months" : `${safe * 6} months`;
    case "yearly":
      return safe === 1 ? "1 year" : `${safe} years`;
    case "custom":
      return safe === 1 ? "1 day" : `${safe} days`;
    default:
      return safe === 1 ? "1 month" : `${safe} months`;
  }
}

export interface RenewalSchedulePreview {
  isOverduePayment: boolean;
  overdueDays: number;
  fromPaymentIso: string;
  preserveAnchorIso: string;
  anchorDescriptor: string;
}

/**
 * Compute live next-renewal previews matching backend resolveNextDueDateForPayment().
 */
export function resolveRenewalSchedulePreview(options: {
  paymentDate: string;
  currentNextDate?: string | null;
  billingCycle: BillingCycle | string;
  billingInterval?: number;
}): RenewalSchedulePreview {
  const paymentDay =
    parseLocalIsoDate(options.paymentDate) ||
    new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const anchorDay = parseLocalIsoDate(options.currentNextDate);
  const interval = Math.max(1, Number(options.billingInterval) || 1);

  const fromPaymentDate = addSubscriptionCycles(
    paymentDay,
    options.billingCycle,
    interval,
    1
  );

  if (!anchorDay) {
    return {
      isOverduePayment: false,
      overdueDays: 0,
      fromPaymentIso: formatDateObjIso(fromPaymentDate),
      preserveAnchorIso: formatDateObjIso(fromPaymentDate),
      anchorDescriptor: formatOrdinalDay(paymentDay.getDate()),
    };
  }

  const overdueDays = Math.max(
    0,
    Math.round((paymentDay.getTime() - anchorDay.getTime()) / (1000 * 60 * 60 * 24))
  );
  const isOverduePayment = paymentDay.getTime() > anchorDay.getTime();

  let cycles = 1;
  if (isOverduePayment) {
    if (
      options.billingCycle === "daily" ||
      options.billingCycle === "weekly" ||
      options.billingCycle === "custom"
    ) {
      const unitDays = options.billingCycle === "weekly" ? interval * 7 : interval;
      cycles = Math.max(1, Math.floor(overdueDays / Math.max(1, unitDays)));
    } else {
      const monthsDiff = Math.max(
        0,
        (paymentDay.getFullYear() - anchorDay.getFullYear()) * 12 +
          (paymentDay.getMonth() - anchorDay.getMonth())
      );
      const monthsPerCycle =
        options.billingCycle === "yearly"
          ? interval * 12
          : options.billingCycle === "half_yearly"
          ? interval * 6
          : options.billingCycle === "quarterly"
          ? interval * 3
          : interval;
      cycles = Math.max(1, Math.floor(monthsDiff / Math.max(1, monthsPerCycle)));
    }
  }

  let candidate = addSubscriptionCycles(
    anchorDay,
    options.billingCycle,
    interval,
    cycles
  );
  let guard = 0;
  while (candidate.getTime() <= paymentDay.getTime() && guard < 600) {
    cycles += 1;
    guard += 1;
    candidate = addSubscriptionCycles(anchorDay, options.billingCycle, interval, cycles);
  }

  const weekdayName = anchorDay.toLocaleDateString("en-US", { weekday: "short" });
  const anchorDescriptor =
    options.billingCycle === "weekly"
      ? weekdayName
      : formatOrdinalDay(anchorDay.getDate());

  return {
    isOverduePayment,
    overdueDays,
    fromPaymentIso: formatDateObjIso(fromPaymentDate),
    preserveAnchorIso: formatDateObjIso(candidate),
    anchorDescriptor,
  };
}

/**
 * Distinguish recent grace-period overdue vs lapsed subscriptions (missed >= 1 full cycle).
 */
export function isSubscriptionMissedCycleLapsed(options: {
  status?: string;
  nextPaymentDate?: string | null;
  billingCycle?: BillingCycle | string;
  billingInterval?: number;
  fallbackDays?: number | null;
}): boolean {
  if (options.status && options.status !== "active") return false;
  const metrics = computeSubscriptionCycleProgress(
    options.nextPaymentDate,
    options.billingCycle || "monthly",
    options.billingInterval || 1,
    options.fallbackDays
  );
  if (metrics.daysLeft === null || metrics.daysLeft >= 0) return false;
  return Math.abs(metrics.daysLeft) > metrics.totalCycleDays;
}
