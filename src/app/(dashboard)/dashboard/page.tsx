import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Globe,
  MessageSquare,
  Plus,
  Radio,
  Sliders,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDashboardOverviewData } from "@/lib/dashboard-analytics";
import { OverviewControls } from "@/components/dashboard/overview-controls";
import { ConversationChart } from "@/components/dashboard/conversation-chart";
import { SetupChecklist } from "@/components/dashboard/setup-checklist";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatResetDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "next month";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getQuotaBarColor(pct: number): string {
  if (pct >= 95) return "bg-rose-500";
  if (pct >= 80) return "bg-amber-500";
  return "bg-brand-500";
}

function getQuotaTextColor(pct: number): string {
  if (pct >= 95) return "text-rose-600 dark:text-rose-400";
  if (pct >= 80) return "text-amber-600 dark:text-amber-400";
  return "text-neutral-500 dark:text-neutral-400";
}

interface QuotaMeterProps {
  label: string;
  used: number;
  limit: number;
  unit?: string;
  helper?: string;
}

function QuotaMeter({ label, used, limit, unit, helper }: QuotaMeterProps) {
  const isUnlimited = limit === -1;
  const pct =
    !isUnlimited && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-neutral-700 dark:text-neutral-300">
          {label}
        </span>
        <span className="tabular-nums font-medium text-neutral-900 dark:text-white">
          {used.toLocaleString()}
          <span className="text-neutral-400 dark:text-neutral-500 font-normal">
            {" "}
            / {isUnlimited ? "Unlimited" : limit.toLocaleString()}
            {!isUnlimited && unit ? ` ${unit}` : ""}
          </span>
        </span>
      </div>
      {isUnlimited ? (
        <div className="h-1.5 w-full rounded-full bg-emerald-100/80 dark:bg-emerald-950/50 overflow-hidden">
          <div className="h-full w-full bg-emerald-500/50 rounded-full" />
        </div>
      ) : (
        <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              getQuotaBarColor(pct)
            )}
            style={{ width: `${used > 0 ? Math.max(3, pct) : 0}%` }}
          />
        </div>
      )}
      {helper && (
        <p className={cn("text-[11px]", isUnlimited ? "text-neutral-400 dark:text-neutral-500" : getQuotaTextColor(pct))}>
          {helper}
        </p>
      )}
    </div>
  );
}

const SENTIMENT_DOT: Record<string, string> = {
  positive: "bg-emerald-500",
  negative: "bg-rose-500",
  neutral: "bg-neutral-400 dark:bg-neutral-500",
};

export default async function DashboardOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[]; widget?: string | string[] }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getDashboardOverviewData({
    range: resolvedParams?.range,
    widget: resolvedParams?.widget,
  });

  if (!data) {
    return (
      <div className="w-full max-w-6xl mx-auto py-16 text-center space-y-3">
        <h1 className="text-xl font-bold font-display text-neutral-900 dark:text-white">
          Unable to load dashboard
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Please refresh the page or sign in again to view your workspace overview.
        </p>
        <Link href="/login">
          <Button size="sm">Go to Sign In</Button>
        </Link>
      </div>
    );
  }

  const { kpis, plan, permissions, alerts } = data;
  const msgUnlimited = kpis.monthlyMessageLimit === -1;
  const msgUsagePct =
    !msgUnlimited && kpis.monthlyMessageLimit > 0
      ? Math.min(
          100,
          Math.round((kpis.billingMessagesUsed / kpis.monthlyMessageLimit) * 100)
        )
      : 0;
  const docUsagePct =
    kpis.maxDocuments !== -1 && kpis.maxDocuments > 0
      ? Math.round((kpis.totalDocuments / kpis.maxDocuments) * 100)
      : 0;
  const widgetUsagePct =
    kpis.maxWidgets !== -1 && kpis.maxWidgets > 0
      ? Math.round((kpis.totalWidgets / kpis.maxWidgets) * 100)
      : 0;

  const isApproachingAnyLimit =
    msgUsagePct >= 75 || docUsagePct >= 75 || widgetUsagePct >= 100;
  const showUpgradeBanner =
    permissions.canManageBilling &&
    (plan.id === "free" || (isApproachingAnyLimit && plan.id !== "business"));

  const hasActiveWidget = kpis.activeWidgets > 0;
  const primaryCtaIsDocs = kpis.readyDocuments === 0 || !permissions.canManageBotSettings;

  const delta = kpis.conversationsDeltaPct;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-neutral-900 dark:text-white tracking-tight">
              Overview
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/60">
              {plan.name}
            </span>
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 truncate">
            Welcome back, {data.userFirstName} · {data.organizationName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Suspense fallback={null}>
            <OverviewControls
              range={data.range}
              selectedWidgetId={data.selectedWidgetId}
              widgets={data.widgets}
            />
          </Suspense>

          <Link
            href={primaryCtaIsDocs ? "/dashboard/documents" : "/dashboard/settings/widget"}
          >
            <Button
              size="sm"
              className="h-9 px-3.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium shadow-xs cursor-pointer"
            >
              {primaryCtaIsDocs ? (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Upload Document
                </>
              ) : (
                <>
                  <Sliders className="w-3.5 h-3.5" />
                  Configure Widget
                </>
              )}
            </Button>
          </Link>
        </div>
      </div>

      {/* Attention Alerts (only shown when action is needed) */}
      {alerts.length > 0 && (
        <div className="space-y-2.5">
          {alerts.map((alert) => {
            const isError = alert.severity === "error";
            return (
              <div
                key={alert.id}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border px-4 py-3",
                  isError
                    ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60"
                    : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60"
                )}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {isError ? (
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs font-semibold",
                        isError
                          ? "text-rose-900 dark:text-rose-200"
                          : "text-amber-900 dark:text-amber-200"
                      )}
                    >
                      {alert.title}
                    </p>
                    <p
                      className={cn(
                        "text-[11px] mt-0.5 line-clamp-1",
                        isError
                          ? "text-rose-700 dark:text-rose-300/90"
                          : "text-amber-700 dark:text-amber-300/90"
                      )}
                    >
                      {alert.description}
                    </p>
                  </div>
                </div>
                <Link
                  href={alert.href}
                  className={cn(
                    "inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold whitespace-nowrap shrink-0 hover:underline",
                    isError
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-amber-800 dark:text-amber-300"
                  )}
                >
                  {alert.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Setup Checklist (auto-hides once core activation completes) */}
      {data.showSetupChecklist && (
        <SetupChecklist
          organizationId={data.organizationId}
          steps={data.setupSteps}
        />
      )}

      {/* Top KPI Strip (4 real, actionable metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Total Conversations */}
        <Link
          href="/dashboard/chats"
          className="group bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand-300 dark:hover:border-brand-700 shadow-xs transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Conversations
            </p>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center shrink-0">
              <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-600 dark:text-brand-400" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <h3 className="text-2xl font-bold font-display text-neutral-900 dark:text-white tabular-nums">
              {kpis.totalConversations.toLocaleString()}
            </h3>
            {delta !== null && delta !== 0 && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums",
                  delta > 0
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                )}
              >
                {delta > 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {delta > 0 ? `+${delta}%` : `${delta}%`}
              </span>
            )}
            {delta === null && kpis.totalConversations > 0 && (
              <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                New
              </span>
            )}
          </div>
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1.5 truncate">
            {data.rangeLabel} · {data.comparisonLabel}
          </p>
        </Link>

        {/* 2. Monthly Messages (Billing Quota) */}
        <Link
          href={permissions.canManageBilling ? "/dashboard/settings/billing" : "/dashboard/chats"}
          className="group bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand-300 dark:hover:border-brand-700 shadow-xs transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              AI Messages
            </p>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-ai-50 dark:bg-ai-950/60 flex items-center justify-center shrink-0">
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ai-600 dark:text-ai-400" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
            <h3 className="text-2xl font-bold font-display text-neutral-900 dark:text-white">
              {kpis.billingMessagesUsed.toLocaleString()}
            </h3>
            <span className="text-xs font-medium text-neutral-400 dark:text-neutral-500 truncate">
              / {msgUnlimited ? "∞" : kpis.monthlyMessageLimit.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 space-y-1">
            {!msgUnlimited && (
              <div className="h-1 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    getQuotaBarColor(msgUsagePct)
                  )}
                  style={{
                    width: `${kpis.billingMessagesUsed > 0 ? Math.max(4, msgUsagePct) : 0}%`,
                  }}
                />
              </div>
            )}
            <p className="text-[11px] text-neutral-400 dark:text-neutral-500 truncate">
              {msgUnlimited
                ? "Unlimited monthly replies"
                : `Resets ${formatResetDate(kpis.nextResetDate)}`}
            </p>
          </div>
        </Link>

        {/* 3. Knowledge Base Health */}
        <Link
          href="/dashboard/documents"
          className="group bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand-300 dark:hover:border-brand-700 shadow-xs transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Knowledge Base
            </p>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
            <h3 className="text-2xl font-bold font-display text-neutral-900 dark:text-white">
              {kpis.readyDocuments}
            </h3>
            <span className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
              ready
            </span>
          </div>
          <p className="text-[11px] mt-1.5 truncate">
            {kpis.failedDocuments > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                {kpis.failedDocuments} failed · {kpis.totalDocuments} total
              </span>
            ) : kpis.processingDocuments > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                {kpis.processingDocuments} syncing · {kpis.totalDocuments} total
              </span>
            ) : kpis.totalDocuments === 0 ? (
              <span className="text-neutral-400 dark:text-neutral-500">
                No documents uploaded
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                All {kpis.totalDocuments} synced
              </span>
            )}
          </p>
        </Link>

        {/* 4. Active Widgets */}
        <Link
          href="/dashboard/settings/widget"
          className="group bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand-300 dark:hover:border-brand-700 shadow-xs transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Active Widgets
            </p>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center shrink-0">
              <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 dark:text-sky-400" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
            <h3 className="text-2xl font-bold font-display text-neutral-900 dark:text-white">
              {kpis.activeWidgets}
            </h3>
            <span className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
              / {kpis.maxWidgets === -1 ? "∞" : kpis.maxWidgets}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1.5 truncate">
            {kpis.totalWidgets === 0
              ? "No widgets created yet"
              : kpis.activeWidgets === kpis.totalWidgets
                ? `${kpis.totalWidgets} configured & live`
                : `${kpis.totalWidgets - kpis.activeWidgets} paused of ${kpis.totalWidgets}`}
          </p>
        </Link>
      </div>

      {/* Main Insights Row: Activity Chart (8 cols) + Plan Resource Usage (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 flex flex-col">
          <ConversationChart
            data={data.dailySeries}
            bucketUnit={data.bucketUnit}
            rangeLabel={data.rangeLabel}
            totalConversations={kpis.totalConversations}
            totalMessages={kpis.periodMessages}
            totalTokens={kpis.periodTokens}
            hasActiveWidget={hasActiveWidget}
          />
        </div>

        {/* Plan Resource Usage */}
        <section className="lg:col-span-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold font-display text-neutral-900 dark:text-white">
                  {msgUnlimited && kpis.maxDocuments === -1 && kpis.maxWidgets === -1
                    ? "Workspace Usage"
                    : "Plan Usage"}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {msgUnlimited && kpis.maxDocuments === -1 && kpis.maxWidgets === -1
                    ? "Unlimited self-hosted limits"
                    : `${plan.name} plan limits`}
                </p>
              </div>
              {permissions.canManageBilling && (
                <Link
                  href="/dashboard/settings/billing"
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                >
                  Billing
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            <div className="space-y-4 pt-1">
              <QuotaMeter
                label="Monthly Messages"
                used={kpis.billingMessagesUsed}
                limit={kpis.monthlyMessageLimit}
                helper={
                  msgUnlimited
                    ? "Unlimited monthly replies"
                    : `${Math.max(0, kpis.monthlyMessageLimit - kpis.billingMessagesUsed).toLocaleString()} remaining · resets ${formatResetDate(kpis.nextResetDate)}`
                }
              />
              <QuotaMeter
                label="Documents"
                used={kpis.totalDocuments}
                limit={kpis.maxDocuments}
                unit="files"
                helper={
                  kpis.maxDocuments === -1
                    ? `${kpis.readyDocuments} synced to vector index`
                    : `${docUsagePct}% of storage limit used`
                }
              />
              <QuotaMeter
                label="Widgets"
                used={kpis.totalWidgets}
                limit={kpis.maxWidgets}
              />
              <QuotaMeter
                label="Team Seats"
                used={kpis.teamSeatsUsed}
                limit={kpis.maxTeamSeats}
                helper={
                  kpis.pendingInvites > 0
                    ? `${kpis.activeMembers} active · ${kpis.pendingInvites} pending invite${kpis.pendingInvites === 1 ? "" : "s"}`
                    : undefined
                }
              />
            </div>
          </div>

          {showUpgradeBanner && (
            <div className="rounded-lg border border-brand-200/80 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/40 p-3.5 space-y-2.5">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-brand-950 dark:text-brand-100">
                  {isApproachingAnyLimit
                    ? "Running close to your plan limits"
                    : "Unlock more docs, widgets & seats"}
                </p>
                <p className="text-[11px] text-brand-700 dark:text-brand-300/90">
                  {plan.id === "free"
                    ? "Upgrade to Starter or Pro for higher message volume, more documents, and web crawling."
                    : "Upgrade to unlock higher quotas, white-label branding, and additional seats."}
                </p>
              </div>
              <Link href="/dashboard/settings/billing" className="block">
                <Button
                  size="sm"
                  className="w-full h-8 bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium cursor-pointer"
                >
                  Upgrade Plan
                </Button>
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* Activity & Insights Row: Recent Conversations (7 cols) + Top Cited Docs (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Conversations */}
        <section className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold font-display text-neutral-900 dark:text-white">
                Recent Conversations
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Latest threads{data.selectedWidgetId !== "all" ? " for selected widget" : " across all widgets"}
              </p>
            </div>
            <Link
              href="/dashboard/chats"
              className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data.recentConversations.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-3">
                <MessageSquare className="w-5 h-5 text-neutral-400 dark:text-neutral-500" />
              </div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                No conversations yet
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
                When visitors ask your widget a question, recent threads will show up here for quick review.
              </p>
              <Link
                href="/dashboard/settings/widget"
                className="mt-4 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
              >
                Open Widget Config
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200/80 dark:divide-neutral-800/80">
              {data.recentConversations.map((chat) => {
                const dotColor = SENTIMENT_DOT[chat.sentiment] ?? SENTIMENT_DOT.neutral;
                return (
                  <li key={chat.id}>
                    <Link
                      href={`/dashboard/chats?session=${chat.id}`}
                      className="group flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColor)}
                            title={`Sentiment: ${chat.sentiment}`}
                          />
                          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate group-hover:text-brand-700 dark:group-hover:text-brand-300 transition-colors">
                            {chat.topic}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pl-3.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {chat.widgetName && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-medium">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: chat.widgetColor || "#6366f1" }}
                              />
                              {chat.widgetName}
                            </span>
                          )}
                          <span className="tabular-nums">
                            {chat.messageCount} msg{chat.messageCount === 1 ? "" : "s"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-neutral-400 dark:text-neutral-500 whitespace-nowrap tabular-nums">
                          {formatRelativeTime(chat.updatedAt)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-300 dark:text-neutral-600 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Top Referenced Documents */}
        <section className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold font-display text-neutral-900 dark:text-white">
                Top Cited Documents
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Most-used sources · {data.rangeLabel}
              </p>
            </div>
            <Link
              href="/dashboard/documents"
              className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Docs
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data.topDocuments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-3">
                <FileText className="w-5 h-5 text-neutral-400 dark:text-neutral-500" />
              </div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                No citations recorded yet
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
                Once your assistant answers questions from your files, you&apos;ll see which documents drive the most responses.
              </p>
              <Link
                href="/dashboard/documents"
                className="mt-4 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
              >
                Upload Knowledge Docs
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="p-5 sm:p-6 space-y-4">
              {data.topDocuments.map((doc) => (
                <div key={doc.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                        {doc.sourceType === "url" ? (
                          <Globe className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                        )}
                      </div>
                      <span
                        className={cn(
                          "text-xs font-medium truncate",
                          doc.isDeleted
                            ? "text-neutral-400 dark:text-neutral-500 italic"
                            : "text-neutral-900 dark:text-neutral-100"
                        )}
                        title={doc.name}
                      >
                        {doc.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 tabular-nums shrink-0">
                      {doc.citations} <span className="font-normal text-neutral-400 dark:text-neutral-500">({doc.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-ai-500 transition-all duration-500"
                      style={{ width: `${Math.max(4, doc.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                {data.totalCitations.toLocaleString()} total source citation
                {data.totalCitations === 1 ? "" : "s"} across assistant replies in this period.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Compact Quick Actions Strip */}
      <section className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500 shrink-0">
            Quick Actions
          </p>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <Link
              href="/dashboard/documents"
              className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              Upload Docs
            </Link>
            <Link
              href="/dashboard/settings/widget"
              className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              Embed Widget
            </Link>
            <Link
              href="/dashboard/chats"
              className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              Chat Logs
            </Link>
            {permissions.canManageTeam && (
              <Link
                href="/dashboard/settings/team"
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                Invite Team
              </Link>
            )}
            {!permissions.canManageTeam && (
              <Link
                href="/dashboard/settings/team"
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                View Team
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
