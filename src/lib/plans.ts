import { siteConfig } from "@/config/site";
import { appMode } from "@/config/app-mode";
import {
  PLAN_DEFINITIONS,
  PLAN_RANKS,
  type PlanId,
  type PaidPlanId,
  type BillingInterval,
  type QuotaKey,
  type FeatureKey,
  type PlanDefinition,
} from "@/config/plans.config";

export { PLAN_DEFINITIONS, PLAN_RANKS };
export type {
  PlanId,
  PaidPlanId,
  BillingInterval,
  QuotaKey,
  FeatureKey,
  PlanDefinition,
};

export const UNLIMITED_QUOTAS: Record<QuotaKey, number> = {
  monthly_messages: -1,
  max_documents: -1,
  max_widgets: -1,
  team_seats: -1,
};

export const ALL_FEATURES_ENABLED: Record<FeatureKey, boolean> = {
  human_handoff: true,
  remove_branding: true,
  website_crawler: true,
  analytics_export: true,
};

export const FASTSPRING_STOREFRONT_URL = siteConfig.billing.fastspring.storefrontUrl;

export function getFastSpringProductId(planId: PaidPlanId, interval: BillingInterval): string {
  return `${siteConfig.billing.fastspring.productPrefix}-${planId}-${interval}`;
}

export const FASTSPRING_PRODUCT_MAP: Record<string, { planId: PlanId; interval: BillingInterval }> = {
  [getFastSpringProductId('starter', 'monthly')]: { planId: 'starter', interval: 'monthly' },
  [getFastSpringProductId('starter', 'yearly')]: { planId: 'starter', interval: 'yearly' },
  [getFastSpringProductId('pro', 'monthly')]: { planId: 'pro', interval: 'monthly' },
  [getFastSpringProductId('pro', 'yearly')]: { planId: 'pro', interval: 'yearly' },
  [getFastSpringProductId('business', 'monthly')]: { planId: 'business', interval: 'monthly' },
  [getFastSpringProductId('business', 'yearly')]: { planId: 'business', interval: 'yearly' },
};

/**
 * Gets the standard PlanDefinition for a given plan ID, defaulting to 'free'.
 */
export function getPlanDefinition(planId?: string | null): PlanDefinition {
  const normalizedId = (planId?.toLowerCase() || 'free') as PlanId;
  return PLAN_DEFINITIONS[normalizedId] || PLAN_DEFINITIONS.free;
}

/**
 * Resolves effective quotas and features by merging custom_entitlements over plan defaults.
 * When quota enforcement is disabled (self-hosted default), returns unlimited quotas
 * and unlocks every feature automatically.
 */
export function getOrgEntitlements(
  planId?: string | null,
  customEntitlements?: Record<string, unknown> | null
) {
  const basePlan = getPlanDefinition(planId);

  if (!appMode.features.quotas) {
    return {
      plan: {
        ...basePlan,
        name: "Self-Hosted",
        quotas: { ...UNLIMITED_QUOTAS },
        features: { ...ALL_FEATURES_ENABLED },
      },
      quotas: { ...UNLIMITED_QUOTAS },
      features: { ...ALL_FEATURES_ENABLED },
    };
  }

  const customQuotas = (customEntitlements?.quotas as Record<string, number>) || {};
  const customFeatures = (customEntitlements?.features as Record<string, boolean>) || {};

  return {
    plan: basePlan,
    quotas: { ...basePlan.quotas, ...customQuotas } as Record<QuotaKey, number>,
    features: { ...basePlan.features, ...customFeatures } as Record<FeatureKey, boolean>,
  };
}

/**
 * Checks if a specific feature boolean is enabled for an organization.
 */
export function isFeatureEnabled(
  planId: string | undefined | null,
  feature: FeatureKey,
  customEntitlements?: Record<string, unknown> | null
): boolean {
  const entitlements = getOrgEntitlements(planId, customEntitlements);
  return !!entitlements.features[feature];
}

/**
 * Checks if a usage limit is exceeded. Returns true if exceeded.
 */
export function isQuotaExceeded(
  planId: string | undefined | null,
  quota: QuotaKey,
  currentUsage: number,
  customEntitlements?: Record<string, unknown> | null
): boolean {
  const entitlements = getOrgEntitlements(planId, customEntitlements);
  const limit = entitlements.quotas[quota];

  // -1 means unlimited
  if (limit === -1) return false;
  return currentUsage >= limit;
}

/**
 * Returns numerical rank of a plan to determine upgrade vs downgrade.
 */
export function getPlanRank(planId?: string | null): number {
  const normalizedId = (planId?.toLowerCase() || 'free') as PlanId;
  return PLAN_RANKS[normalizedId] ?? 0;
}

/**
 * Checks if target plan is a downgrade from current plan.
 */
export function isPlanDowngrade(currentPlanId: string | undefined | null, targetPlanId: PlanId): boolean {
  return getPlanRank(targetPlanId) < getPlanRank(currentPlanId);
}

