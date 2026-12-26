import { siteConfig } from "@/config/site";

export type PlanId = "free" | "starter" | "pro" | "business";
export type PaidPlanId = Exclude<PlanId, "free">;
export type BillingInterval = "monthly" | "yearly";

export type QuotaKey = "monthly_messages" | "max_documents" | "max_widgets" | "team_seats";
export type FeatureKey =
  | "human_handoff"
  | "remove_branding"
  | "website_crawler"
  | "analytics_export";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  badge?: string;
  description: string;
  priceMonthly: number;
  priceYearly: number; // Discounted total annual price
  quotas: Record<QuotaKey, number>; // -1 indicates unlimited
  features: Record<FeatureKey, boolean>;
  featureHighlights: string[];
}

/**
 * SaaS plan catalog. Only enforced when quota/billing flags are enabled
 * (NEXT_PUBLIC_APP_MODE=saas or NEXT_PUBLIC_ENABLE_QUOTAS=true / NEXT_PUBLIC_ENABLE_BILLING=true).
 *
 * Edit this file to customize pricing tiers, quotas, and feature gates for your own SaaS.
 */
export const PLAN_DEFINITIONS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free Trial",
    description: "Perfect for testing and setting up your AI assistant.",
    priceMonthly: 0,
    priceYearly: 0,
    quotas: {
      monthly_messages: 100,
      max_documents: 2,
      max_widgets: 1,
      team_seats: 1,
    },
    features: {
      human_handoff: false,
      remove_branding: false,
      website_crawler: false,
      analytics_export: false,
    },
    featureHighlights: [
      "100 AI Messages / month",
      "2 Uploaded Documents (PDF, DOCX, MD, TXT)",
      "1 Widget & 1 Team Seat",
      `Powered by ${siteConfig.name} badge`,
    ],
  },
  starter: {
    id: "starter",
    name: "Starter",
    description: "For small websites needing automated AI support.",
    priceMonthly: 29,
    priceYearly: 290, // $24.16/mo (save $58/yr)
    quotas: {
      monthly_messages: 2000,
      max_documents: 10,
      max_widgets: 1,
      team_seats: 2,
    },
    features: {
      human_handoff: false,
      remove_branding: false,
      website_crawler: false,
      analytics_export: true,
    },
    featureHighlights: [
      "2,000 AI Messages / month",
      "10 Uploaded Documents",
      "1 Widget & 2 Team Seats",
      "Chat History & Source Citations",
      "Usage Analytics Dashboard",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    badge: "Most Popular",
    description: "For growing businesses needing URL ingestion, multiple widgets, and white-labeling.",
    priceMonthly: 79,
    priceYearly: 790, // $65.83/mo (save $158/yr)
    quotas: {
      monthly_messages: 10000,
      max_documents: 50,
      max_widgets: 3,
      team_seats: 5,
    },
    features: {
      human_handoff: true,
      remove_branding: true,
      website_crawler: true,
      analytics_export: true,
    },
    featureHighlights: [
      "10,000 AI Messages / month",
      "50 Documents & URL Web Ingestion",
      "3 Widgets & 5 Team Seats",
      "Allowed Domains Security",
      `Remove "Powered by ${siteConfig.name}"`,
      "Usage & Citation Analytics",
    ],
  },
  business: {
    id: "business",
    name: "Business",
    description: "For high-volume operations and large teams.",
    priceMonthly: 249,
    priceYearly: 2490, // $207.50/mo (save $498/yr)
    quotas: {
      monthly_messages: 40000,
      max_documents: -1, // Unlimited
      max_widgets: -1, // Unlimited
      team_seats: 15,
    },
    features: {
      human_handoff: true,
      remove_branding: true,
      website_crawler: true,
      analytics_export: true,
    },
    featureHighlights: [
      "40,000 AI Messages / month",
      "Unlimited Documents & URL Web Ingestion",
      "Unlimited Widgets & 15 Team Seats",
      "Allowed Domains Security",
      "White-label Widget Branding",
      "Role-Based Team Access & Priority Support",
    ],
  },
};

export const PLAN_RANKS: Record<PlanId, number> = {
  free: 0,
  starter: 1,
  pro: 2,
  business: 3,
};
