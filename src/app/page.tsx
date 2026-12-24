import type { Metadata } from "next";
import { HomePageClient } from "@/components/landing/HomePageClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchServerSeoConfig } from "@/lib/seoServer";

export async function generateMetadata(): Promise<Metadata> {
  const { meta, pages } = await fetchServerSeoConfig();
  const page = pages.home;
  const canonical = meta.canonical_url || "https://myvello.app";
  const ogImage = page?.og_image_url || meta.og_image_url || "/images/og.png";

  return {
    title: page?.meta_title || meta.meta_title || meta.site_title,
    description: page?.meta_description || meta.meta_description,
    alternates: { canonical },
    openGraph: {
      title: page?.og_title || meta.og_title,
      description: page?.og_description || meta.og_description,
      url: canonical,
      siteName: meta.organization_name || "MyVello app",
      images: [{ url: ogImage, width: 1200, height: 630, alt: meta.site_tagline }],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: page?.og_title || meta.og_title,
      description: page?.og_description || meta.og_description,
      images: [ogImage],
    },
  };
}

export default async function HomePage() {
  const { meta } = await fetchServerSeoConfig();
  const baseUrl = meta.canonical_url || "https://myvello.app";

  const orgSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: meta.organization_name || "MyVello app",
    url: baseUrl,
    logo: `${baseUrl.replace(/\/$/, "")}/images/logo.png`,
    email: meta.contact_email || "myvelloapp@gmail.com",
    description: meta.meta_description,
  };
  if (meta.contact_phone) {
    orgSchema.telephone = meta.contact_phone;
  }

  const structuredData = [
    orgSchema,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: meta.organization_name || "MyVello app",
      url: baseUrl,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: meta.organization_name || "MyVello app",
      operatingSystem: "Web, Android, iOS",
      applicationCategory: "FinanceApplication",
      url: baseUrl,
      description: meta.meta_description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What can I track with MyVello?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "MyVello helps you track loan EMIs, Indian vehicle RC/Insurance/PUC renewals, recurring OTT & utility subscriptions, important document expiries, and shared family records in one secure place.",
          },
        },
        {
          "@type": "Question",
          name: "Is MyVello free to use?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, MyVello offers a free plan to manage your essential personal and family records, with optional plans for larger households and power users.",
          },
        },
        {
          "@type": "Question",
          name: "Is my personal and financial data private?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Your records and uploaded documents are private to your account unless you explicitly choose to share selected items with a family group.",
          },
        },
      ],
    },
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <HomePageClient />
    </>
  );
}
