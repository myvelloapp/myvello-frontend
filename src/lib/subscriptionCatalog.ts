import type { BillingCycle } from "@/types/subscription";

export type SubscriptionCatalogGroup =
  | "All"
  | "Streaming"
  | "Music"
  | "Cloud"
  | "AI & Work"
  | "Internet"
  | "Gaming"
  | "Memberships";

export const SUBSCRIPTION_CATALOG_GROUPS: SubscriptionCatalogGroup[] = [
  "All",
  "Streaming",
  "Music",
  "Cloud",
  "AI & Work",
  "Internet",
  "Gaming",
  "Memberships",
];

export interface SubscriptionCatalogPlan {
  label: string;
  amount: number;
  cycle: BillingCycle;
  currency?: string;
}

export interface SubscriptionCatalogItem {
  id: string;
  name: string;
  merchant: string;
  domain: string;
  group: Exclude<SubscriptionCatalogGroup, "All">;
  categorySlug: string;
  keywords?: string[];
  plans?: SubscriptionCatalogPlan[];
}

export const SUBSCRIPTION_CATALOG: SubscriptionCatalogItem[] = [
  // Streaming & Video
  {
    id: "netflix",
    name: "Netflix",
    merchant: "Netflix",
    domain: "netflix.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [
      { label: "Mobile", amount: 149, cycle: "monthly" },
      { label: "Basic", amount: 199, cycle: "monthly" },
      { label: "Standard", amount: 499, cycle: "monthly" },
      { label: "Premium 4K", amount: 649, cycle: "monthly" },
    ],
  },
  {
    id: "amazon_prime",
    name: "Amazon Prime",
    merchant: "Amazon Prime",
    domain: "primevideo.com",
    group: "Streaming",
    categorySlug: "shopping-membership",
    keywords: ["prime", "prime video", "amazon"],
    plans: [
      { label: "Monthly", amount: 299, cycle: "monthly" },
      { label: "Quarterly", amount: 599, cycle: "quarterly" },
      { label: "Annual", amount: 1499, cycle: "yearly" },
    ],
  },
  {
    id: "myvello",
    name: "MyVello",
    merchant: "MyVello",
    domain: "myvello.app",
    group: "Memberships",
    categorySlug: "productivity",
    keywords: ["myvello", "myvello pro", "myvello ultra", "vello", "wallet"],
    plans: [
      { label: "Pro Monthly", amount: 99, cycle: "monthly" },
      { label: "Pro Annual", amount: 899, cycle: "yearly" },
      { label: "Ultra Monthly", amount: 199, cycle: "monthly" },
      { label: "Ultra Annual", amount: 1799, cycle: "yearly" },
    ],
  },
  {
    id: "youtube_premium",
    name: "YouTube Premium",
    merchant: "YouTube Premium",
    domain: "youtube.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    keywords: ["youtube", "yt premium"],
    plans: [
      { label: "Individual", amount: 149, cycle: "monthly" },
      { label: "Family", amount: 299, cycle: "monthly" },
      { label: "Annual", amount: 1490, cycle: "yearly" },
    ],
  },
  {
    id: "jiohotstar",
    name: "JioHotstar",
    merchant: "JioHotstar",
    domain: "hotstar.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    keywords: ["hotstar", "disney", "jiohotstar", "jiocinema"],
    plans: [
      { label: "Super", amount: 299, cycle: "quarterly" },
      { label: "Super Annual", amount: 899, cycle: "yearly" },
      { label: "Premium Annual", amount: 1499, cycle: "yearly" },
    ],
  },
  {
    id: "sonyliv",
    name: "SonyLIV",
    merchant: "SonyLIV",
    domain: "sonyliv.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [
      { label: "Monthly", amount: 399, cycle: "monthly" },
      { label: "Annual", amount: 1499, cycle: "yearly" },
    ],
  },
  {
    id: "zee5",
    name: "ZEE5",
    merchant: "ZEE5",
    domain: "zee5.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [
      { label: "HD Annual", amount: 899, cycle: "yearly" },
      { label: "4K Annual", amount: 1199, cycle: "yearly" },
    ],
  },
  {
    id: "apple_tv",
    name: "Apple TV+",
    merchant: "Apple TV+",
    domain: "tv.apple.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [{ label: "Monthly", amount: 99, cycle: "monthly" }],
  },
  {
    id: "sunnxt",
    name: "Sun NXT",
    merchant: "Sun NXT",
    domain: "sunnxt.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [{ label: "Annual", amount: 799, cycle: "yearly" }],
  },
  {
    id: "aha",
    name: "aha Video",
    merchant: "aha",
    domain: "aha.video",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [{ label: "Gold Annual", amount: 699, cycle: "yearly" }],
  },
  {
    id: "hoichoi",
    name: "Hoichoi",
    merchant: "Hoichoi",
    domain: "hoichoi.tv",
    group: "Streaming",
    categorySlug: "video-streaming",
  },
  {
    id: "mubi",
    name: "MUBI",
    merchant: "MUBI",
    domain: "mubi.com",
    group: "Streaming",
    categorySlug: "video-streaming",
  },
  {
    id: "crunchyroll",
    name: "Crunchyroll",
    merchant: "Crunchyroll",
    domain: "crunchyroll.com",
    group: "Streaming",
    categorySlug: "video-streaming",
    plans: [
      { label: "Fan Monthly", amount: 79, cycle: "monthly" },
      { label: "Mega Fan", amount: 99, cycle: "monthly" },
    ],
  },

  // Music & Audio
  {
    id: "spotify",
    name: "Spotify Premium",
    merchant: "Spotify",
    domain: "spotify.com",
    group: "Music",
    categorySlug: "music",
    plans: [
      { label: "Individual", amount: 119, cycle: "monthly" },
      { label: "Duo", amount: 149, cycle: "monthly" },
      { label: "Family", amount: 179, cycle: "monthly" },
    ],
  },
  {
    id: "apple_music",
    name: "Apple Music",
    merchant: "Apple Music",
    domain: "music.apple.com",
    group: "Music",
    categorySlug: "music",
    plans: [
      { label: "Individual", amount: 119, cycle: "monthly" },
      { label: "Family", amount: 179, cycle: "monthly" },
    ],
  },
  {
    id: "youtube_music",
    name: "YouTube Music",
    merchant: "YouTube Music",
    domain: "music.youtube.com",
    group: "Music",
    categorySlug: "music",
    plans: [{ label: "Individual", amount: 119, cycle: "monthly" }],
  },
  {
    id: "jiosaavn",
    name: "JioSaavn Pro",
    merchant: "JioSaavn",
    domain: "jiosaavn.com",
    group: "Music",
    categorySlug: "music",
    plans: [{ label: "Pro Monthly", amount: 99, cycle: "monthly" }],
  },
  {
    id: "gaana",
    name: "Gaana Plus",
    merchant: "Gaana",
    domain: "gaana.com",
    group: "Music",
    categorySlug: "music",
  },
  {
    id: "audible",
    name: "Audible",
    merchant: "Audible",
    domain: "audible.in",
    group: "Music",
    categorySlug: "entertainment",
    plans: [{ label: "Monthly", amount: 199, cycle: "monthly" }],
  },

  // Cloud Storage & Backups
  {
    id: "google_one",
    name: "Google One",
    merchant: "Google One",
    domain: "one.google.com",
    group: "Cloud",
    categorySlug: "cloud-storage",
    keywords: ["google drive", "google photos", "google one"],
    plans: [
      { label: "100 GB", amount: 130, cycle: "monthly" },
      { label: "200 GB", amount: 210, cycle: "monthly" },
      { label: "2 TB", amount: 650, cycle: "monthly" },
    ],
  },
  {
    id: "icloud",
    name: "Apple iCloud+",
    merchant: "Apple iCloud",
    domain: "icloud.com",
    group: "Cloud",
    categorySlug: "cloud-storage",
    keywords: ["apple", "icloud"],
    plans: [
      { label: "50 GB", amount: 75, cycle: "monthly" },
      { label: "200 GB", amount: 219, cycle: "monthly" },
      { label: "2 TB", amount: 749, cycle: "monthly" },
    ],
  },
  {
    id: "apple_one",
    name: "Apple One",
    merchant: "Apple",
    domain: "apple.com",
    group: "Cloud",
    categorySlug: "cloud-storage",
    plans: [
      { label: "Individual", amount: 195, cycle: "monthly" },
      { label: "Family", amount: 365, cycle: "monthly" },
    ],
  },
  {
    id: "dropbox",
    name: "Dropbox Plus",
    merchant: "Dropbox",
    domain: "dropbox.com",
    group: "Cloud",
    categorySlug: "cloud-storage",
  },
  {
    id: "onedrive",
    name: "Microsoft OneDrive",
    merchant: "Microsoft",
    domain: "onedrive.live.com",
    group: "Cloud",
    categorySlug: "cloud-storage",
  },

  // AI & Work / Software
  {
    id: "chatgpt",
    name: "ChatGPT Plus",
    merchant: "OpenAI",
    domain: "openai.com",
    group: "AI & Work",
    categorySlug: "ai-tools",
    keywords: ["openai", "gpt"],
    plans: [
      { label: "Plus", amount: 1999, cycle: "monthly" },
      { label: "USD Plan", amount: 20, cycle: "monthly", currency: "USD" },
    ],
  },
  {
    id: "claude",
    name: "Claude Pro",
    merchant: "Anthropic",
    domain: "claude.ai",
    group: "AI & Work",
    categorySlug: "ai-tools",
    keywords: ["anthropic", "claude"],
    plans: [
      { label: "Pro", amount: 1999, cycle: "monthly" },
      { label: "USD Pro", amount: 20, cycle: "monthly", currency: "USD" },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini Advanced",
    merchant: "Google",
    domain: "gemini.google.com",
    group: "AI & Work",
    categorySlug: "ai-tools",
    plans: [{ label: "AI Premium", amount: 1950, cycle: "monthly" }],
  },
  {
    id: "perplexity",
    name: "Perplexity Pro",
    merchant: "Perplexity",
    domain: "perplexity.ai",
    group: "AI & Work",
    categorySlug: "ai-tools",
    plans: [{ label: "Pro", amount: 20, cycle: "monthly", currency: "USD" }],
  },
  {
    id: "midjourney",
    name: "Midjourney",
    merchant: "Midjourney",
    domain: "midjourney.com",
    group: "AI & Work",
    categorySlug: "ai-tools",
  },
  {
    id: "cursor",
    name: "Cursor Pro",
    merchant: "Cursor",
    domain: "cursor.com",
    group: "AI & Work",
    categorySlug: "software",
    plans: [{ label: "Pro", amount: 20, cycle: "monthly", currency: "USD" }],
  },
  {
    id: "github_copilot",
    name: "GitHub Copilot",
    merchant: "GitHub",
    domain: "github.com",
    group: "AI & Work",
    categorySlug: "software",
    plans: [{ label: "Individual", amount: 10, cycle: "monthly", currency: "USD" }],
  },
  {
    id: "canva",
    name: "Canva Pro",
    merchant: "Canva",
    domain: "canva.com",
    group: "AI & Work",
    categorySlug: "productivity",
    plans: [
      { label: "Monthly", amount: 500, cycle: "monthly" },
      { label: "Annual", amount: 4000, cycle: "yearly" },
    ],
  },
  {
    id: "adobe_cc",
    name: "Adobe Creative Cloud",
    merchant: "Adobe",
    domain: "adobe.com",
    group: "AI & Work",
    categorySlug: "software",
  },
  {
    id: "microsoft_365",
    name: "Microsoft 365",
    merchant: "Microsoft",
    domain: "microsoft.com",
    group: "AI & Work",
    categorySlug: "productivity",
    plans: [
      { label: "Personal Monthly", amount: 489, cycle: "monthly" },
      { label: "Personal Annual", amount: 4899, cycle: "yearly" },
      { label: "Family Annual", amount: 6199, cycle: "yearly" },
    ],
  },
  {
    id: "notion",
    name: "Notion Plus",
    merchant: "Notion",
    domain: "notion.so",
    group: "AI & Work",
    categorySlug: "productivity",
  },
  {
    id: "figma",
    name: "Figma Professional",
    merchant: "Figma",
    domain: "figma.com",
    group: "AI & Work",
    categorySlug: "software",
  },
  {
    id: "zoom",
    name: "Zoom Pro",
    merchant: "Zoom",
    domain: "zoom.us",
    group: "AI & Work",
    categorySlug: "productivity",
  },
  {
    id: "slack",
    name: "Slack Pro",
    merchant: "Slack",
    domain: "slack.com",
    group: "AI & Work",
    categorySlug: "productivity",
  },
  {
    id: "grammarly",
    name: "Grammarly Premium",
    merchant: "Grammarly",
    domain: "grammarly.com",
    group: "AI & Work",
    categorySlug: "productivity",
  },
  {
    id: "1password",
    name: "1Password",
    merchant: "1Password",
    domain: "1password.com",
    group: "AI & Work",
    categorySlug: "software",
  },
  {
    id: "nordvpn",
    name: "NordVPN",
    merchant: "NordVPN",
    domain: "nordvpn.com",
    group: "AI & Work",
    categorySlug: "software",
  },
  {
    id: "linear",
    name: "Linear",
    merchant: "Linear",
    domain: "linear.app",
    group: "AI & Work",
    categorySlug: "productivity",
  },

  // Internet & Telecom
  {
    id: "jiofiber",
    name: "JioFiber Broadband",
    merchant: "Jio",
    domain: "jio.com",
    group: "Internet",
    categorySlug: "internet",
    keywords: ["jio", "jiofiber", "jioairfiber"],
    plans: [
      { label: "30 Mbps + GST", amount: 471, cycle: "monthly" },
      { label: "100 Mbps + GST", amount: 825, cycle: "monthly" },
      { label: "150 Mbps + GST", amount: 1179, cycle: "monthly" },
    ],
  },
  {
    id: "airtel",
    name: "Airtel Black / Fiber",
    merchant: "Airtel",
    domain: "airtel.in",
    group: "Internet",
    categorySlug: "internet",
    keywords: ["airtel", "xstream", "airtel black"],
    plans: [
      { label: "40 Mbps Fiber", amount: 589, cycle: "monthly" },
      { label: "Airtel Black", amount: 707, cycle: "monthly" },
      { label: "100 Mbps Fiber", amount: 943, cycle: "monthly" },
    ],
  },
  {
    id: "act_fibernet",
    name: "ACT Fibernet",
    merchant: "ACT Fibernet",
    domain: "actcorp.in",
    group: "Internet",
    categorySlug: "internet",
  },
  {
    id: "tataplay_fiber",
    name: "Tata Play Fiber",
    merchant: "Tata Play",
    domain: "tataplayfiber.com",
    group: "Internet",
    categorySlug: "internet",
  },

  // Gaming
  {
    id: "playstation",
    name: "PlayStation Plus",
    merchant: "PlayStation",
    domain: "playstation.com",
    group: "Gaming",
    categorySlug: "gaming",
    keywords: ["ps plus", "psn", "sony playstation"],
    plans: [
      { label: "Essential", amount: 499, cycle: "monthly" },
      { label: "Extra", amount: 749, cycle: "monthly" },
      { label: "Deluxe", amount: 849, cycle: "monthly" },
    ],
  },
  {
    id: "xbox",
    name: "Xbox Game Pass",
    merchant: "Xbox",
    domain: "xbox.com",
    group: "Gaming",
    categorySlug: "gaming",
    plans: [
      { label: "PC Game Pass", amount: 449, cycle: "monthly" },
      { label: "Ultimate", amount: 829, cycle: "monthly" },
    ],
  },
  {
    id: "nintendo",
    name: "Nintendo Switch Online",
    merchant: "Nintendo",
    domain: "nintendo.com",
    group: "Gaming",
    categorySlug: "gaming",
  },

  // Memberships / Lifestyle / Learning
  {
    id: "swiggy_one",
    name: "Swiggy One",
    merchant: "Swiggy",
    domain: "swiggy.com",
    group: "Memberships",
    categorySlug: "shopping-membership",
    plans: [{ label: "3 Months", amount: 299, cycle: "quarterly" }],
  },
  {
    id: "zomato_gold",
    name: "Zomato Gold",
    merchant: "Zomato",
    domain: "zomato.com",
    group: "Memberships",
    categorySlug: "shopping-membership",
    plans: [{ label: "3 Months", amount: 149, cycle: "quarterly" }],
  },
  {
    id: "flipkart_vip",
    name: "Flipkart VIP",
    merchant: "Flipkart",
    domain: "flipkart.com",
    group: "Memberships",
    categorySlug: "shopping-membership",
  },
  {
    id: "cultfit",
    name: "Cult.fit",
    merchant: "Cult.fit",
    domain: "cult.fit",
    group: "Memberships",
    categorySlug: "fitness",
  },
  {
    id: "linkedin",
    name: "LinkedIn Premium",
    merchant: "LinkedIn",
    domain: "linkedin.com",
    group: "Memberships",
    categorySlug: "productivity",
    plans: [{ label: "Career", amount: 1500, cycle: "monthly" }],
  },
  {
    id: "duolingo",
    name: "Super Duolingo",
    merchant: "Duolingo",
    domain: "duolingo.com",
    group: "Memberships",
    categorySlug: "education",
    plans: [{ label: "Individual", amount: 199, cycle: "monthly" }],
  },
  {
    id: "coursera",
    name: "Coursera Plus",
    merchant: "Coursera",
    domain: "coursera.org",
    group: "Memberships",
    categorySlug: "education",
  },
  {
    id: "medium",
    name: "Medium Membership",
    merchant: "Medium",
    domain: "medium.com",
    group: "Memberships",
    categorySlug: "education",
  },
];

export function findSubscriptionCatalogItem(
  query?: string | null
): SubscriptionCatalogItem | undefined {
  const clean = (query || "").trim().toLowerCase();
  if (!clean) return undefined;

  return SUBSCRIPTION_CATALOG.find(
    (item) =>
      item.name.toLowerCase() === clean ||
      item.merchant.toLowerCase() === clean ||
      item.keywords?.some((kw) => clean.includes(kw))
  );
}
