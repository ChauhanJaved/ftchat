import React from "react";
import { siteConfig } from "@/config/site";
import { PLAN_DEFINITIONS } from "@/config/plans.config";

interface JsonLdProps {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}

/**
 * Renders a type-safe JSON-LD structured data script element into the document head/body for SEO crawlers.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/**
 * Returns Organization Schema.org structure for the configured brand entity
 */
export function getOrganizationJsonLd() {
  const baseUrl = siteConfig.url;
  const sameAs = [siteConfig.links.twitter, siteConfig.links.github].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.company.name || siteConfig.name,
    url: siteConfig.company.url || baseUrl,
    logo: `${baseUrl}/icon-192.png`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
    description: siteConfig.description,
  };
}

/**
 * Returns SoftwareApplication / WebApplication Schema.org structure
 */
export function getSoftwareAppJsonLd() {
  const baseUrl = siteConfig.url;
  const planList = Object.values(PLAN_DEFINITIONS);
  const prices = planList.map((p) => p.priceMonthly);

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    operatingSystem: "All",
    applicationCategory: "BusinessApplication",
    ...(siteConfig.links.github ? { codeRepository: siteConfig.links.github } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: String(Math.min(...prices)),
      highPrice: String(Math.max(...prices)),
      offerCount: String(planList.length),
      offers: planList.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: String(plan.priceMonthly),
        priceCurrency: "USD",
        description: plan.description,
      })),
    },
    description: siteConfig.description,
    url: baseUrl,
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Returns FAQPage Schema.org structure for Search Engine Rich Snippets
 */
export function getFaqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export interface BreadcrumbItem {
  name: string;
  item: string;
}

/**
 * Returns BreadcrumbList Schema.org structure for navigational context
 */
export function getBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const baseUrl = siteConfig.url;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.item.startsWith("http") ? crumb.item : `${baseUrl}${crumb.item}`,
    })),
  };
}
