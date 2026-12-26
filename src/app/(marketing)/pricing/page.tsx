import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { appMode } from "@/config/app-mode";
import {
  JsonLd,
  getSoftwareAppJsonLd,
  getBreadcrumbJsonLd,
} from "@/components/seo/JsonLd";
import { PLAN_DEFINITIONS } from "@/lib/plans";
import { GitHubIcon } from "@/components/icons/github-icon";

export const dynamic = "force-static";

const pricingEnabled = appMode.features.marketing && appMode.features.billing;

const pricingDescription = `Simple, transparent pricing for ${siteConfig.name} Cloud SaaS. Start free with ${PLAN_DEFINITIONS.free.quotas.monthly_messages} messages/month, or scale up with Starter ($${PLAN_DEFINITIONS.starter.priceMonthly}/mo), Pro ($${PLAN_DEFINITIONS.pro.priceMonthly}/mo), and Business ($${PLAN_DEFINITIONS.business.priceMonthly}/mo).`;

export const metadata: Metadata = pricingEnabled
  ? {
      title: "Pricing Plans & Tiers",
      description: pricingDescription,
      alternates: {
        canonical: "/pricing",
      },
      openGraph: {
        title: `Pricing Plans & Tiers — ${siteConfig.name} AI Support Assistant`,
        description: pricingDescription,
        url: "/pricing",
        siteName: siteConfig.name,
        images: [
          {
            url: "/og-image.png",
            width: 1200,
            height: 630,
            alt: `${siteConfig.name} Pricing Plans`,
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
        title: `Pricing Plans & Tiers — ${siteConfig.name}`,
        description: `Start free or scale with Cloud SaaS plans, or self-host ${siteConfig.name} for free from GitHub.`,
        images: ["/twitter-image.png"],
      },
    }
  : {
      title: siteConfig.name,
      robots: { index: false, follow: false },
    };

export default function PricingPage() {
  if (!pricingEnabled) {
    notFound();
  }

  const breadcrumbs = [
    { name: "Home", item: "/" },
    { name: "Pricing", item: "/pricing" },
  ];

  return (
    <>
      <JsonLd data={getBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={getSoftwareAppJsonLd()} />

      <div className="py-16 px-6 container mx-auto flex-1">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-3xl md:text-5xl font-bold font-display text-neutral-950 dark:text-white">
            Simple, Transparent Pricing
          </h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            Sign up for instant Cloud SaaS hosting, or self-host the open-source codebase on your own infrastructure with unlimited quotas.
          </p>
        </div>

        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-6 max-w-6xl mx-auto">
          {/* Free Tier */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between transition-colors">
            <div>
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white font-display">
                {PLAN_DEFINITIONS.free.name}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 min-h-[32px]">
                {PLAN_DEFINITIONS.free.description}
              </p>
              <div className="mt-4 flex items-baseline">
                <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
                  $0
                </span>
                <span className="ml-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  /month
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-xs text-neutral-600 dark:text-neutral-300">
                {PLAN_DEFINITIONS.free.featureHighlights.map((item, i) => (
                  <li key={i} className="flex items-center space-x-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/signup" className="mt-8">
              <Button variant="outline" className="w-full text-xs">
                Get Started Free
              </Button>
            </Link>
          </div>

          {/* Starter Tier */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between transition-colors">
            <div>
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white font-display">
                {PLAN_DEFINITIONS.starter.name}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 min-h-[32px]">
                {PLAN_DEFINITIONS.starter.description}
              </p>
              <div className="mt-4 flex items-baseline">
                <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
                  ${PLAN_DEFINITIONS.starter.priceMonthly}
                </span>
                <span className="ml-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  /month
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-xs text-neutral-600 dark:text-neutral-300">
                {PLAN_DEFINITIONS.starter.featureHighlights.map((item, i) => (
                  <li key={i} className="flex items-center space-x-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/signup" className="mt-8">
              <Button variant="outline" className="w-full text-xs">
                Start Starter Plan
              </Button>
            </Link>
          </div>

          {/* Pro Tier (Featured) */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border-2 border-brand-500 shadow-lg flex flex-col justify-between relative transition-colors">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-[10px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider">
              {PLAN_DEFINITIONS.pro.badge}
            </span>
            <div>
              <h2 className="text-lg font-bold text-brand-600 dark:text-brand-400 font-display">
                {PLAN_DEFINITIONS.pro.name}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 min-h-[32px]">
                {PLAN_DEFINITIONS.pro.description}
              </p>
              <div className="mt-4 flex items-baseline">
                <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
                  ${PLAN_DEFINITIONS.pro.priceMonthly}
                </span>
                <span className="ml-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  /month
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-xs text-neutral-600 dark:text-neutral-300">
                {PLAN_DEFINITIONS.pro.featureHighlights.map((item, i) => (
                  <li key={i} className="flex items-center space-x-2">
                    <span className="text-brand-500 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/signup" className="mt-8">
              <Button className="w-full bg-brand-600 hover:bg-brand-700 text-white text-xs shadow-md">
                Start Pro Plan
              </Button>
            </Link>
          </div>

          {/* Business Tier */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between transition-colors">
            <div>
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white font-display">
                {PLAN_DEFINITIONS.business.name}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 min-h-[32px]">
                {PLAN_DEFINITIONS.business.description}
              </p>
              <div className="mt-4 flex items-baseline">
                <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
                  ${PLAN_DEFINITIONS.business.priceMonthly}
                </span>
                <span className="ml-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  /month
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-xs text-neutral-600 dark:text-neutral-300">
                {PLAN_DEFINITIONS.business.featureHighlights.map((item, i) => (
                  <li key={i} className="flex items-center space-x-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/signup" className="mt-8">
              <Button variant="outline" className="w-full text-xs">
                Get Business Plan
              </Button>
            </Link>
          </div>
        </div>

        {/* Self-Hosted & Managed Setup Callout */}
        <div className="max-w-6xl mx-auto mt-12 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg font-bold font-display text-neutral-950 dark:text-white">
              Prefer Self-Hosting for Full Data Privacy?
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Run {siteConfig.name} in <code className="text-xs px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 font-mono">self_hosted</code> mode on your own servers with unlimited quotas and no subscription fees — or ask {siteConfig.company.name || siteConfig.name} to set it up for you.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            {siteConfig.links.github && (
              <a
                href={siteConfig.links.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" className="w-full sm:w-auto text-xs gap-2">
                  <GitHubIcon className="w-4 h-4" />
                  <span>View on GitHub</span>
                </Button>
              </a>
            )}
            {siteConfig.links.contact && (
              <a
                href={siteConfig.links.contact}
                target={siteConfig.links.contact.startsWith("mailto:") ? undefined : "_blank"}
                rel={siteConfig.links.contact.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              >
                <Button className="w-full sm:w-auto bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs">
                  Request Self-Hosting Service
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
