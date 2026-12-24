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
  features: string[];
}

export interface PricingConfig {
  billing_notice: string;
  currency: "INR" | "USD";
  plans: PricingPlanItem[];
}

export interface SiteConfigData {
  seo: SeoScriptsConfig;
  pricing: PricingConfig;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  billing_notice: "MyVello is currently free while we roll out Pro plans for larger families.",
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
