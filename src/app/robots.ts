import type { MetadataRoute } from "next";

const PRIVATE_DISALLOW = [
  "/admin",
  "/admin/",
  "/dashboard",
  "/emis",
  "/subscriptions",
  "/documents",
  "/vehicles",
  "/family",
  "/reminders",
  "/notifications",
  "/account",
  "/settings",
  "/payment-history",
  "/shared-document",
  "/shared-vehicle",
  "/auth/",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/api/",
];

const PUBLIC_ALLOW = ["/", "/pricing", "/privacy", "/terms", "/install", "/llms.txt"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      // Explicitly welcome AI search & GEO crawlers on public pages only
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended"],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: "https://myvello.app/sitemap.xml",
    host: "https://myvello.app",
  };
}
