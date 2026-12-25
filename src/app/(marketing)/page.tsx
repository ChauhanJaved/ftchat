import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingPageClient } from "./LandingPageClient";
import { siteConfig } from "@/config/site";
import { appMode } from "@/config/app-mode";
import { marketingConfig } from "@/config/marketing";
import {
  JsonLd,
  getOrganizationJsonLd,
  getSoftwareAppJsonLd,
  getFaqJsonLd,
} from "@/components/seo/JsonLd";

// Enforce Static Site Generation (SSG) for instant edge loading & optimal SEO
export const dynamic = "force-static";

export const metadata: Metadata = appMode.features.marketing
  ? {
      title: "Turn Your Docs into an Instant AI Support Agent",
      description:
        "Upload PDFs, Markdown, TXT files or crawl documentation URLs to generate an embeddable, customizable RAG AI customer support chat widget in minutes.",
      alternates: {
        canonical: "/",
      },
      openGraph: {
        title: `${siteConfig.name} — Instant AI Support Chatbot for Your Website`,
        description:
          "Upload docs or crawl website URLs. Deliver accurate, cited RAG AI customer support with seamless human handoff.",
        url: "/",
        siteName: siteConfig.name,
        images: [
          {
            url: "/og-image.png",
            width: 1200,
            height: 630,
            alt: `${siteConfig.name} — Instant AI Support Chatbot from Your Knowledge Base`,
            type: "image/png",
          },
        ],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        ...(siteConfig.social.twitterHandle
          ? {
              site: siteConfig.social.twitterHandle,
              creator: siteConfig.social.twitterHandle,
            }
          : {}),
        title: `${siteConfig.name} — Instant AI Support Chatbot from Your Docs`,
        description:
          "Upload docs or crawl website URLs. Deliver accurate, cited RAG AI customer support.",
        images: ["/twitter-image.png"],
      },
    }
  : {
      title: siteConfig.name,
      description: siteConfig.description,
    };

export default function HomePage() {
  if (!appMode.features.marketing) {
    redirect("/login");
  }

  return (
    <>
      {/* Schema.org Structured Data Injection for Search Engine Crawlers */}
      <JsonLd data={getOrganizationJsonLd()} />
      <JsonLd data={getSoftwareAppJsonLd()} />
      <JsonLd data={getFaqJsonLd(marketingConfig.faqs)} />

      {/* Interactive SSG Landing Page Client Shell */}
      <LandingPageClient />
    </>
  );
}
