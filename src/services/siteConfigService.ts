import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";

export interface SeoScriptsConfig {
  ga4_enabled: boolean;
  ga4_measurement_id: string;
  gsc_verification_code: string;
  clarity_enabled: boolean;
  clarity_project_id: string;
  meta_pixel_enabled: boolean;
  meta_pixel_id: string;
  head_scripts_enabled: boolean;
  custom_head_scripts: string;
  footer_scripts_enabled: boolean;
  custom_footer_scripts: string;
  scripts_scope: "public_only" | "all_except_admin";
}

export interface GlobalMetaConfig {
  site_title: string;
  site_tagline: string;
  meta_title: string;
  meta_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  organization_name: string;
  business_type: string;
  contact_email: string;
  contact_phone: string;
}

export interface StaticPageSeo {
  label: string;
  path: string;
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
}

export type StaticPagesSeoMap = Record<string, StaticPageSeo>;

export interface PlanLimits {
  emis: number;
  vehicles: number;
  subscriptions: number;
  documents: number;
  family_members: number;
  ai_scans_per_month: number;
  storage_mb: number;
}

export interface PlanEntitlements {
  ai_ocr_scan: boolean;
  email_push_reminders: boolean;
  social_auth: boolean;
  family_sharing: boolean;
  shared_calendar: boolean;
  family_outflow: boolean;
  priority_support: boolean;
}

export const LIMIT_CATALOG: Array<{
  key: keyof PlanLimits;
  label: string;
  unit?: string;
  unlimitedAllowed?: boolean;
}> = [
  { key: "emis", label: "EMI & Loan Records", unlimitedAllowed: true },
  { key: "vehicles", label: "Vehicles (Garage)", unlimitedAllowed: true },
  { key: "subscriptions", label: "Subscriptions", unlimitedAllowed: true },
  { key: "documents", label: "Document Vault Items", unlimitedAllowed: true },
  { key: "family_members", label: "Family Members", unlimitedAllowed: true },
  { key: "ai_scans_per_month", label: "AI Smart Scans / mo", unlimitedAllowed: true },
  { key: "storage_mb", label: "Cloud Vault Storage", unit: "MB", unlimitedAllowed: false },
];

export const ENTITLEMENT_CATALOG: Array<{
  key: keyof PlanEntitlements;
  label: string;
  desc: string;
}> = [
  { key: "ai_ocr_scan", label: "AI OCR Auto-Fill", desc: "Auto-read RC, Insurance & documents" },
  { key: "email_push_reminders", label: "Email & Push Alerts", desc: "Scheduled due-date reminders" },
  { key: "social_auth", label: "Google & WhatsApp Login", desc: "One-tap passwordless sign-in" },
  { key: "family_sharing", label: "Family Group Sharing", desc: "Share selected EMIs & records" },
  { key: "shared_calendar", label: "Shared Due Calendar", desc: "Unified household payment dates" },
  { key: "family_outflow", label: "Family Outflow View", desc: "Consolidated household monthly total" },
  { key: "priority_support", label: "Priority Support", desc: "Faster email & issue resolution" },
];

export interface PricingPlanItem {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  price_monthly: number;
  price_yearly: number;
  highlighted: boolean;
  cta_label: string;
  cta_href: string;
  status: "active" | "coming_soon" | "hidden";
  limits?: PlanLimits;
  entitlements?: PlanEntitlements;
  features: string[];
}

export interface PricingConfig {
  billing_notice: string;
  currency: "INR" | "USD";
  plans: PricingPlanItem[];
}

export interface SiteConfigData {
  seo: SeoScriptsConfig;
  meta?: GlobalMetaConfig;
  pages?: StaticPagesSeoMap;
  pricing: PricingConfig;
}

export const DEFAULT_GLOBAL_META: GlobalMetaConfig = {
  site_title: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents in One Place",
  site_tagline: "Your Life. Your Records. One Place.",
  meta_title: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents in One Place",
  meta_description:
    "Private personal and family platform to track loan EMIs, vehicle RC & insurance expiries, recurring subscriptions, and important documents with timely reminders.",
  canonical_url: "https://myvello.app",
  og_title: "MyVello app — Your Life. Your Records. One Place.",
  og_description:
    "Track loan EMIs, vehicle RC & insurance renewals, recurring subscriptions, and important family documents with timely reminders.",
  og_image_url: "https://myvello.app/images/og.png",
  organization_name: "MyVello app",
  business_type: "Personal Finance & Record Management SaaS",
  contact_email: "myvelloapp@gmail.com",
  contact_phone: "",
};

export const DEFAULT_STATIC_PAGES_SEO: StaticPagesSeoMap = {
  home: {
    label: "Home Page",
    path: "/",
    meta_title: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents in One Place",
    meta_description:
      "Never miss a loan EMI, car insurance, PUC renewal, subscription bill, or document expiry. MyVello app keeps your personal and family records organized in one secure place.",
    og_title: "MyVello app — Your Life. Your Records. One Place.",
    og_description:
      "Track loan EMIs, vehicle RC & insurance renewals, recurring subscriptions, and important family documents with timely reminders.",
    og_image_url: "https://myvello.app/images/og.png",
  },
  pricing: {
    label: "Pricing & Plans",
    path: "/pricing",
    meta_title: "Pricing & Plans | MyVello app",
    meta_description:
      "Explore MyVello app plans for personal and family EMI, vehicle, subscription, and document tracking. Start free with no credit card required.",
    og_title: "MyVello app Pricing & Plans",
    og_description:
      "Simple, transparent plans to track EMIs, vehicle renewals, recurring subscriptions, and family document expiries.",
    og_image_url: "https://myvello.app/images/og.png",
  },
  install: {
    label: "Install App",
    path: "/install",
    meta_title: "Install MyVello app | Android & iOS",
    meta_description:
      "Install MyVello app as a fast, lightweight Progressive Web App on your Android or iPhone home screen.",
    og_title: "Install MyVello app",
    og_description:
      "Quick one-tap access to your EMIs, vehicle documents, subscriptions, and reminders from your phone home screen.",
    og_image_url: "https://myvello.app/images/og.png",
  },
  privacy: {
    label: "Privacy Policy",
    path: "/privacy",
    meta_title: "Privacy Policy | MyVello app",
    meta_description:
      "Learn how MyVello app protects your personal records, uploaded documents, and account privacy.",
    og_title: "Privacy Policy — MyVello app",
    og_description: "Your records stay private to your account. Read our privacy commitments.",
    og_image_url: "https://myvello.app/images/og.png",
  },
  terms: {
    label: "Terms & Conditions",
    path: "/terms",
    meta_title: "Terms & Conditions | MyVello app",
    meta_description: "Read the terms and conditions for using MyVello app.",
    og_title: "Terms & Conditions — MyVello app",
    og_description: "Terms of service governing use of the MyVello app platform.",
    og_image_url: "https://myvello.app/images/og.png",
  },
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  billing_notice: "MyVello app is currently free while we roll out Pro plans for larger families.",
  currency: "INR",
  plans: [
    {
      id: "free",
      name: "Free Starter",
      badge: "Current Plan",
      tagline: "Everything you need to track your essential personal records.",
      price_monthly: 0,
      price_yearly: 0,
      highlighted: false,
      cta_label: "Get Started Free",
      cta_href: "/register",
      status: "active",
      limits: {
        emis: 5,
        vehicles: 5,
        subscriptions: 5,
        documents: 5,
        family_members: 1,
        ai_scans_per_month: 3,
        storage_mb: 25,
      },
      entitlements: {
        ai_ocr_scan: false,
        email_push_reminders: true,
        social_auth: true,
        family_sharing: false,
        shared_calendar: false,
        family_outflow: false,
        priority_support: false,
      },
      features: [
        "Up to 5 EMI & loan records",
        "Up to 5 vehicles with RC/Insurance/PUC reminders",
        "Up to 5 recurring subscriptions",
        "Up to 5 document vault items",
        "Email, Google & WhatsApp sign-in",
        "Browser & mobile push reminders",
      ],
    },
    {
      id: "pro",
      name: "MyVello Pro",
      badge: "Coming Soon",
      tagline: "Unlimited tracking, AI document scans & priority family sharing.",
      price_monthly: 99,
      price_yearly: 899,
      highlighted: true,
      cta_label: "Join Free for Now",
      cta_href: "/register",
      status: "coming_soon",
      limits: {
        emis: -1,
        vehicles: -1,
        subscriptions: -1,
        documents: -1,
        family_members: 3,
        ai_scans_per_month: -1,
        storage_mb: 500,
      },
      entitlements: {
        ai_ocr_scan: true,
        email_push_reminders: true,
        social_auth: true,
        family_sharing: true,
        shared_calendar: true,
        family_outflow: false,
        priority_support: true,
      },
      features: [
        "Unlimited EMIs, vehicles, subscriptions & documents",
        "AI OCR smart scan auto-fill for documents & RC",
        "Unlimited family groups & shared vaults",
        "Higher encrypted document storage limit",
        "Scheduled email & push due-date alerts",
        "Priority support",
      ],
    },
    {
      id: "family",
      name: "Family Plus",
      badge: "Planned",
      tagline: "Designed for households managing multiple vehicles, loans & members.",
      price_monthly: 199,
      price_yearly: 1799,
      highlighted: false,
      cta_label: "Get Early Access",
      cta_href: "/register",
      status: "coming_soon",
      limits: {
        emis: -1,
        vehicles: -1,
        subscriptions: -1,
        documents: -1,
        family_members: 6,
        ai_scans_per_month: -1,
        storage_mb: 2048,
      },
      entitlements: {
        ai_ocr_scan: true,
        email_push_reminders: true,
        social_auth: true,
        family_sharing: true,
        shared_calendar: true,
        family_outflow: true,
        priority_support: true,
      },
      features: [
        "Everything in MyVello Pro",
        "Up to 6 family member accounts included",
        "Shared household due-date calendar",
        "Consolidated family monthly outflow overview",
        "Extended document vault storage",
      ],
    },
  ],
};

export const siteConfigService = {
  async getPublic(): Promise<SiteConfigData> {
    const res = await apiClient.get<ApiResponse<SiteConfigData>>("/public/site-config");
    return res.data.data;
  },

  async adminGet(): Promise<SiteConfigData> {
    const res = await apiClient.get<ApiResponse<SiteConfigData>>("/admin/site-config");
    return res.data.data;
  },

  async adminUpdate(payload: Partial<SiteConfigData>): Promise<SiteConfigData> {
    const res = await apiClient.put<ApiResponse<SiteConfigData>>("/admin/site-config", payload);
    return res.data.data;
  },
};
