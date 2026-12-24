import type { Metadata } from "next";
import { HomePageClient } from "@/components/landing/HomePageClient";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "MyVello — Track EMIs, Vehicles, Subscriptions & Documents in One Place",
  description:
    "Never miss a loan EMI, car insurance, PUC renewal, subscription bill, or document expiry. MyVello keeps your personal and family records organized in one secure place.",
  alternates: {
    canonical: "https://myvello.app",
  },
  openGraph: {
    title: "MyVello — Your Life. Your Records. One Place.",
    description:
      "Track loan EMIs, vehicle RC & insurance renewals, recurring subscriptions, and important family documents with timely reminders.",
    url: "https://myvello.app",
    siteName: "MyVello",
    images: [
      {
        url: "/images/og.png",
        width: 1200,
        height: 630,
        alt: "MyVello — Your Life. Your Records. One Place.",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "MyVello",
    url: "https://myvello.app",
    logo: "https://myvello.app/images/logo.png",
    email: "myvelloapp@gmail.com",
    description:
      "Private personal and family record management platform for EMIs, vehicles, subscriptions, and important documents.",
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MyVello",
    url: "https://myvello.app",
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "MyVello",
    operatingSystem: "Web, Android, iOS",
    applicationCategory: "FinanceApplication",
    url: "https://myvello.app",
    description:
      "Track bank & NBFC EMIs, vehicle RC/insurance/PUC expiries, recurring subscriptions, and important family documents with automated reminders.",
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

export default function HomePage() {
  return (
    <>
      <JsonLd data={structuredData} />
      <HomePageClient />
    </>
  );
}
