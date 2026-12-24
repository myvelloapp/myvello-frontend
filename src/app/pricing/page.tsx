import type { Metadata } from "next";
import { PricingClient } from "@/components/pricing/PricingClient";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Pricing & Plans",
  description:
    "Explore MyVello plans for personal and family EMI, vehicle, subscription, and document tracking. Start free with no credit card required.",
  alternates: {
    canonical: "https://myvello.app/pricing",
  },
  openGraph: {
    title: "MyVello Pricing & Plans",
    description:
      "Simple, transparent plans to track EMIs, vehicle renewals, recurring subscriptions, and family document expiries.",
    url: "https://myvello.app/pricing",
    siteName: "MyVello",
    images: [{ url: "/images/og.png", width: 1200, height: 630, alt: "MyVello Pricing" }],
    locale: "en_IN",
    type: "website",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://myvello.app",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Pricing & Plans",
      item: "https://myvello.app/pricing",
    },
  ],
};

export default function PricingPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <PricingClient />
    </>
  );
}
