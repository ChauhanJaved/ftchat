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
      title: "Open-Source AI Support Chatbot for Your Docs",
      description:
        "Upload PDF, DOCX, Markdown, or TXT files and ingest documentation URLs to deploy an embeddable, cited RAG AI chat widget. Use our hosted cloud or self-host for full privacy.",
      alternates: {
        canonical: "/",
      },
      openGraph: {
        title: `${siteConfig.name} — Open-Source AI Support Chatbot for Your Website`,
        description:
          "Turn your docs into an embeddable, cited AI chat widget. Sign up for instant Cloud SaaS hosting or self-host on your own infrastructure.",
        url: "/",
        siteName: siteConfig.name,
        images: [
          {
            url: "/og-image.png",
            width: 1200,
            height: 630,
            alt: `${siteConfig.name} — Open-Source AI Support Chatbot`,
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
        title: `${siteConfig.name} — Open-Source AI Support Chatbot`,
        description:
          "Upload docs or ingest URLs to launch a cited RAG chat widget. Hosted cloud SaaS or self-hosted open source.",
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
