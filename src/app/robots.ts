import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms", "/install"],
        disallow: [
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
        ],
      },
    ],
    sitemap: "https://myvello.app/sitemap.xml",
  };
}
