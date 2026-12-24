import {
  DEFAULT_GLOBAL_META,
  DEFAULT_STATIC_PAGES_SEO,
  GlobalMetaConfig,
  StaticPagesSeoMap,
} from "@/services/siteConfigService";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://api.myvello.app/api/v1";

export interface ServerSeoSnapshot {
  meta: GlobalMetaConfig;
  pages: StaticPagesSeoMap;
  gscVerificationCode: string;
}

export async function fetchServerSeoConfig(): Promise<ServerSeoSnapshot> {
  try {
    const res = await fetch(`${API_BASE}/public/site-config`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    const data = json?.data || {};
    return {
      meta: { ...DEFAULT_GLOBAL_META, ...(data.meta || {}) },
      pages: { ...DEFAULT_STATIC_PAGES_SEO, ...(data.pages || {}) },
      gscVerificationCode: String(data?.seo?.gsc_verification_code || ""),
    };
  } catch {
    return {
      meta: DEFAULT_GLOBAL_META,
      pages: DEFAULT_STATIC_PAGES_SEO,
      gscVerificationCode: "",
    };
  }
}
