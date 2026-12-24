import type { Metadata } from "next";
import { PricingClient } from "@/components/pricing/PricingClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchServerSeoConfig } from "@/lib/seoServer";

export async function generateMetadata(): Promise<Metadata> {
  const { meta, pages } = await fetchServerSeoConfig();
  const page = pages.pricing;
  const baseUrl = (meta.canonical_url || "https://myvello.app").replace(/\/$/, "");
  const ogImage = page?.og_image_url || meta.og_image_url || "/images/og.png";

  return {
    title: page?.meta_title || "Pricing & Plans | MyVello app",
    description: page?.meta_description || meta.meta_description,
    alternates: { canonical: `${baseUrl}/pricing` },
    openGraph: {
      title: page?.og_title || "MyVello app Pricing & Plans",
      description: page?.og_description || meta.og_description,
      url: `${baseUrl}/pricing`,
      siteName: meta.organization_name || "MyVello app",
      images: [{ url: ogImage, width: 1200, height: 630, alt: "MyVello app Pricing" }],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: page?.og_title || "MyVello app Pricing & Plans",
      description: page?.og_description || meta.og_description,
      images: [ogImage],
    },
  };
}

export default async function PricingPage() {
  const { meta } = await fetchServerSeoConfig();
  const baseUrl = (meta.canonical_url || "https://myvello.app").replace(/\/$/, "");

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Pricing & Plans", item: `${baseUrl}/pricing` },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <PricingClient />
    </>
  );
}
