export type AppMode = "self_hosted" | "saas";

function parseBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  const raw = value?.trim().toLowerCase();
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  return fallback;
}

const rawMode = process.env.NEXT_PUBLIC_APP_MODE?.trim().toLowerCase();
const mode: AppMode = rawMode === "saas" ? "saas" : "self_hosted";
const isSaas = mode === "saas";

/**
 * Deployment mode and feature flags for running the same codebase as either:
 * - "self_hosted" (default): neutral app entry, no marketing site, no billing, unlimited quotas.
 * - "saas": marketing site, billing/plans UI, and quota enforcement enabled.
 *
 * Each feature can also be overridden individually via NEXT_PUBLIC_ENABLE_* env vars.
 */
export const appMode = {
  mode,
  isSaas,
  isSelfHosted: !isSaas,
  features: {
    marketing: parseBooleanEnv(process.env.NEXT_PUBLIC_ENABLE_MARKETING, isSaas),
    billing: parseBooleanEnv(process.env.NEXT_PUBLIC_ENABLE_BILLING, isSaas),
    quotas: parseBooleanEnv(process.env.NEXT_PUBLIC_ENABLE_QUOTAS, isSaas),
  },
} as const;

export type AppModeConfig = typeof appMode;
