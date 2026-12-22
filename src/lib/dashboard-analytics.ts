import { createServerSupabaseClient } from "@/utils/supabase/server";
import { getOrgEntitlements, PlanId } from "@/lib/plans";
import {
  canManageBilling,
  canManageBotSettings,
  canManageDocuments,
  canManageTeam,
  UserRole,
} from "@/lib/permissions";

export type DashboardRange = "7d" | "30d" | "cycle";

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  fullLabel: string;
  conversations: number;
  messages: number;
  tokens: number;
}

export interface RecentConversationItem {
  id: string;
  topic: string;
  sentiment: string;
  widgetId: string | null;
  widgetName: string | null;
  widgetColor: string | null;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TopDocumentItem {
  id: string;
  name: string;
  sourceType: "file" | "url" | null;
  citations: number;
  sharePct: number;
  isDeleted: boolean;
}

export interface AttentionAlertItem {
  id: string;
  severity: "warning" | "error" | "info";
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
}

export interface SetupStepItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  href: string;
  ctaLabel: string;
  optional?: boolean;
}

export interface WidgetSummary {
  id: string;
  name: string;
  isActive: boolean;
  primaryColor: string;
}

export interface DashboardOverviewData {
  organizationId: string;
  organizationName: string;
  userFirstName: string;
  range: DashboardRange;
  rangeLabel: string;
  comparisonLabel: string;
  selectedWidgetId: string; // "all" or widget UUID
  plan: {
    id: PlanId;
    name: string;
    status: string;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: string | null;
  };
  permissions: {
    role: UserRole;
    canManageBilling: boolean;
    canManageTeam: boolean;
    canManageBotSettings: boolean;
    canManageDocuments: boolean;
  };
  kpis: {
    totalConversations: number;
    prevConversations: number;
    conversationsDeltaPct: number | null;
    allTimeConversations: number;
    periodMessages: number;
    periodTokens: number;
    billingMessagesUsed: number;
    billingTokensUsed: number;
    monthlyMessageLimit: number;
    nextResetDate: string;
    totalDocuments: number;
    readyDocuments: number;
    processingDocuments: number;
    failedDocuments: number;
    maxDocuments: number;
    activeWidgets: number;
    totalWidgets: number;
    maxWidgets: number;
    teamSeatsUsed: number;
    activeMembers: number;
    pendingInvites: number;
    maxTeamSeats: number;
  };
  dailySeries: DailySeriesPoint[];
  bucketUnit: "day" | "week";
  recentConversations: RecentConversationItem[];
  topDocuments: TopDocumentItem[];
  totalCitations: number;
  alerts: AttentionAlertItem[];
  setupSteps: SetupStepItem[];
  showSetupChecklist: boolean;
  widgets: WidgetSummary[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseDashboardRange(raw?: string | string[] | null): DashboardRange {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "7d" || value === "30d" || value === "cycle") return value;
  return "30d";
}

function getCurrentUtcMonthStart(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
}

function getCurrentBillingPeriodStartString(): string {
  const d = getCurrentUtcMonthStart();
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}

function getNextUtcMonthStartIso(): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0)
  ).toISOString();
}

function toUtcDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0)
  );
}

function formatShortUtcDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatFullUtcDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) {
    return current > 0 ? null : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
}

interface RawSource {
  document_id?: string;
  documentId?: string;
  document_name?: string;
  documentName?: string;
}

function parseSources(raw: unknown): RawSource[] {
  if (Array.isArray(raw)) return raw as RawSource[];
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as RawSource[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function extractFirstName(fullName?: string | null, email?: string | null): string {
  const trimmed = fullName?.trim();
  if (trimmed) return trimmed.split(/\s+/)[0];
  if (email) return email.split("@")[0];
  return "there";
}

function resolvePeriodWindow(
  range: DashboardRange,
  subscriptionPeriodStart?: string | null
): {
  periodStart: Date;
  periodEnd: Date;
  prevPeriodStart: Date;
  rangeLabel: string;
  comparisonLabel: string;
  bucketUnit: "day" | "week";
} {
  const now = new Date();
  const todayStart = startOfUtcDay(now);

  if (range === "7d") {
    const periodStart = new Date(todayStart.getTime() - 6 * DAY_MS);
    const prevPeriodStart = new Date(periodStart.getTime() - 7 * DAY_MS);
    return {
      periodStart,
      periodEnd: now,
      prevPeriodStart,
      rangeLabel: "Last 7 days",
      comparisonLabel: "vs. prior 7 days",
      bucketUnit: "day",
    };
  }

  if (range === "cycle") {
    const fallbackStart = getCurrentUtcMonthStart();
    let cycleStart = fallbackStart;

    if (subscriptionPeriodStart) {
      const parsed = new Date(subscriptionPeriodStart);
      if (
        !Number.isNaN(parsed.getTime()) &&
        parsed.getTime() <= now.getTime() &&
        now.getTime() - parsed.getTime() <= 400 * DAY_MS
      ) {
        cycleStart = startOfUtcDay(parsed);
      }
    }

    const durationMs = Math.max(DAY_MS, now.getTime() - cycleStart.getTime());
    const daysCount = Math.ceil(durationMs / DAY_MS);
    const prevPeriodStart = new Date(cycleStart.getTime() - daysCount * DAY_MS);

    return {
      periodStart: cycleStart,
      periodEnd: now,
      prevPeriodStart,
      rangeLabel: "Current billing cycle",
      comparisonLabel: "vs. previous cycle",
      bucketUnit: daysCount > 62 ? "week" : "day",
    };
  }

  // Default: 30d
  const periodStart = new Date(todayStart.getTime() - 29 * DAY_MS);
  const prevPeriodStart = new Date(periodStart.getTime() - 30 * DAY_MS);
  return {
    periodStart,
    periodEnd: now,
    prevPeriodStart,
    rangeLabel: "Last 30 days",
    comparisonLabel: "vs. prior 30 days",
    bucketUnit: "day",
  };
}

function buildBuckets(
  periodStart: Date,
  periodEnd: Date,
  bucketUnit: "day" | "week"
): { points: DailySeriesPoint[]; bucketIndexForDate: (date: Date) => number } {
  const start = startOfUtcDay(periodStart);
  const end = startOfUtcDay(periodEnd);
  const points: DailySeriesPoint[] = [];

  if (bucketUnit === "week") {
    let cursor = new Date(start.getTime());
    while (cursor.getTime() <= end.getTime()) {
      const weekEnd = new Date(
        Math.min(end.getTime(), cursor.getTime() + 6 * DAY_MS)
      );
      points.push({
        dateKey: toUtcDateKey(cursor),
        label: formatShortUtcDate(cursor),
        fullLabel: `${formatShortUtcDate(cursor)} – ${formatShortUtcDate(weekEnd)}`,
        conversations: 0,
        messages: 0,
        tokens: 0,
      });
      cursor = new Date(cursor.getTime() + 7 * DAY_MS);
    }

    return {
      points,
      bucketIndexForDate: (date: Date) => {
        const day = startOfUtcDay(date);
        const diffDays = Math.floor((day.getTime() - start.getTime()) / DAY_MS);
        const idx = Math.floor(diffDays / 7);
        return idx >= 0 && idx < points.length ? idx : -1;
      },
    };
  }

  let cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    points.push({
      dateKey: toUtcDateKey(cursor),
      label: formatShortUtcDate(cursor),
      fullLabel: formatFullUtcDate(cursor),
      conversations: 0,
      messages: 0,
      tokens: 0,
    });
    cursor = new Date(cursor.getTime() + DAY_MS);
  }

  const indexMap = new Map(points.map((p, i) => [p.dateKey, i]));
  return {
    points,
    bucketIndexForDate: (date: Date) => indexMap.get(toUtcDateKey(date)) ?? -1,
  };
}

export async function getDashboardOverviewData(options: {
  range?: string | string[];
  widget?: string | string[];
}): Promise<DashboardOverviewData | null> {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id, role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.organization_id) return null;

  const organizationId = profile.organization_id;
  const role = ((profile.role || "member").toLowerCase() as UserRole) || "member";
  const userCanManageBilling = canManageBilling(role);
  const userCanManageTeam = canManageTeam(role);
  const userCanManageBotSettings = canManageBotSettings(role);
  const userCanManageDocuments = canManageDocuments(role);

  const range = parseDashboardRange(options.range);
  const billingPeriodStartStr = getCurrentBillingPeriodStartString();

  // Fetch org metadata, subscription, documents, widgets, usage, and team counts in parallel
  const [
    { data: org },
    { data: subscription },
    { data: usageRecord },
    { data: documentsRows },
    { data: widgetsRows },
    { count: activeMembersCount },
    pendingInvitesRes,
    { count: allTimeConversationsCount },
  ] = await Promise.all([
    supabase
      .from("organizations")
      .select("name")
      .eq("id", organizationId)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("plan, status, current_period_start, current_period_end, cancel_at_period_end, custom_entitlements")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("usage_records")
      .select("messages_count, total_tokens")
      .eq("organization_id", organizationId)
      .eq("period_start", billingPeriodStartStr)
      .maybeSingle(),
    supabase
      .from("documents")
      .select("id, name, source_type, status, error_message, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("widgets")
      .select("id, name, is_active, allowed_domains, primary_color, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId),
    userCanManageTeam
      ? supabase
          .from("invitations")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", organizationId)
          .eq("status", "pending")
      : Promise.resolve({ count: 0 }),
    supabase
      .from("chat_sessions")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId),
  ]);

  const widgets = (widgetsRows || []).map((w) => ({
    id: w.id as string,
    name: (w.name || "Website Chatbot") as string,
    isActive: Boolean(w.is_active),
    allowedDomains: Array.isArray(w.allowed_domains) ? (w.allowed_domains as string[]) : [],
    primaryColor: (w.primary_color || "#6366f1") as string,
  }));

  const rawWidget = Array.isArray(options.widget) ? options.widget[0] : options.widget;
  const selectedWidgetId =
    rawWidget &&
    UUID_REGEX.test(rawWidget) &&
    widgets.some((w) => w.id === rawWidget)
      ? rawWidget
      : "all";

  const widgetMap = new Map(widgets.map((w) => [w.id, w]));

  const entitlements = getOrgEntitlements(
    subscription?.plan,
    subscription?.custom_entitlements as Record<string, unknown> | null | undefined
  );

  const {
    periodStart,
    periodEnd,
    prevPeriodStart,
    rangeLabel,
    comparisonLabel,
    bucketUnit,
  } = resolvePeriodWindow(range, subscription?.current_period_start);

  // Build queries for chat sessions & messages (scoped by widget when selected)
  let sessionsQuery = supabase
    .from("chat_sessions")
    .select("id, widget_id, created_at")
    .eq("organization_id", organizationId)
    .gte("created_at", prevPeriodStart.toISOString())
    .order("created_at", { ascending: false })
    .limit(5000);

  let recentQuery = supabase
    .from("chat_sessions")
    .select(
      `
        id,
        topic,
        sentiment,
        widget_id,
        created_at,
        updated_at,
        chat_messages ( id )
      `
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(6);

  if (selectedWidgetId !== "all") {
    sessionsQuery = sessionsQuery.eq("widget_id", selectedWidgetId);
    recentQuery = recentQuery.eq("widget_id", selectedWidgetId);
  }

  const [{ data: sessionsInWindow }, { data: recentSessionsRaw }, { data: messagesInRange }] =
    await Promise.all([
      sessionsQuery,
      recentQuery,
      supabase
        .from("chat_messages")
        .select("chat_session_id, sender_type, tokens_used, sources, created_at")
        .eq("organization_id", organizationId)
        .gte("created_at", periodStart.toISOString())
        .order("created_at", { ascending: false })
        .limit(10000),
    ]);

  const { points: dailySeries, bucketIndexForDate } = buildBuckets(
    periodStart,
    periodEnd,
    bucketUnit
  );

  const periodStartMs = periodStart.getTime();
  const prevStartMs = prevPeriodStart.getTime();
  const validSessionIds = new Set<string>();

  let totalConversations = 0;
  let prevConversations = 0;

  for (const s of sessionsInWindow || []) {
    const createdAt = new Date(s.created_at);
    const ts = createdAt.getTime();
    if (Number.isNaN(ts)) continue;

    if (ts >= periodStartMs) {
      totalConversations += 1;
      validSessionIds.add(s.id);
      const bucketIdx = bucketIndexForDate(createdAt);
      if (bucketIdx >= 0) {
        dailySeries[bucketIdx].conversations += 1;
      }
    } else if (ts >= prevStartMs) {
      prevConversations += 1;
    }
  }

  // If filtering by widget, ensure messages only belong to sessions of that widget
  let allowedSessionIdsForMessages: Set<string> | null = null;
  if (selectedWidgetId !== "all") {
    allowedSessionIdsForMessages = new Set(validSessionIds);
    // Include older sessions that may still have received messages inside periodStart..now
    const extraSessionIds = Array.from(
      new Set(
        (messagesInRange || [])
          .map((m) => m.chat_session_id)
          .filter((id) => !allowedSessionIdsForMessages!.has(id))
      )
    );
    if (extraSessionIds.length > 0) {
      const { data: extraSessions } = await supabase
        .from("chat_sessions")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("widget_id", selectedWidgetId)
        .in("id", extraSessionIds.slice(0, 500));
      for (const es of extraSessions || []) {
        allowedSessionIdsForMessages.add(es.id);
      }
    }
  }

  const documents = documentsRows || [];
  const docMap = new Map(
    documents.map((d) => [
      d.id as string,
      {
        name: (d.name || "Untitled Document") as string,
        sourceType: (d.source_type === "url" ? "url" : "file") as "file" | "url",
      },
    ])
  );

  let periodMessages = 0;
  let periodTokens = 0;
  let totalCitations = 0;
  const citationCounts = new Map<
    string,
    { count: number; fallbackName: string }
  >();

  for (const m of messagesInRange || []) {
    if (
      allowedSessionIdsForMessages &&
      !allowedSessionIdsForMessages.has(m.chat_session_id)
    ) {
      continue;
    }

    const createdAt = new Date(m.created_at);
    const tokens = Number(m.tokens_used) || 0;
    periodMessages += 1;
    periodTokens += tokens;

    const bucketIdx = bucketIndexForDate(createdAt);
    if (bucketIdx >= 0) {
      dailySeries[bucketIdx].messages += 1;
      dailySeries[bucketIdx].tokens += tokens;
    }

    if (m.sender_type === "assistant") {
      const sources = parseSources(m.sources);
      // Count each unique document cited per assistant reply once so one doc with 3 chunks doesn't inflate skew
      const seenDocIds = new Set<string>();
      for (const src of sources) {
        const docId = (src.document_id || src.documentId || "").trim();
        if (!docId || seenDocIds.has(docId)) continue;
        seenDocIds.add(docId);
        totalCitations += 1;
        const existing = citationCounts.get(docId);
        const fallbackName = (src.document_name || src.documentName || "").trim();
        if (existing) {
          existing.count += 1;
          if (!existing.fallbackName && fallbackName) {
            existing.fallbackName = fallbackName;
          }
        } else {
          citationCounts.set(docId, {
            count: 1,
            fallbackName,
          });
        }
      }
    }
  }

  const topDocuments: TopDocumentItem[] = Array.from(citationCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([id, info]) => {
      const liveDoc = docMap.get(id);
      return {
        id,
        name: liveDoc?.name || info.fallbackName || "Removed Document",
        sourceType: liveDoc?.sourceType ?? null,
        citations: info.count,
        sharePct:
          totalCitations > 0 ? Math.round((info.count / totalCitations) * 100) : 0,
        isDeleted: !liveDoc,
      };
    });

  const recentConversations: RecentConversationItem[] = (recentSessionsRaw || []).map(
    (session) => {
      const widget = session.widget_id ? widgetMap.get(session.widget_id) : undefined;
      const messagesArr = Array.isArray(session.chat_messages)
        ? session.chat_messages
        : [];
      return {
        id: session.id as string,
        topic: (session.topic || "Untitled conversation") as string,
        sentiment: (session.sentiment || "neutral").toLowerCase(),
        widgetId: (session.widget_id as string | null) ?? null,
        widgetName: widget?.name ?? null,
        widgetColor: widget?.primaryColor ?? null,
        messageCount: messagesArr.length,
        createdAt: session.created_at as string,
        updatedAt: (session.updated_at || session.created_at) as string,
      };
    }
  );

  // Document & widget health counts
  const readyDocuments = documents.filter((d) => d.status === "ready").length;
  const processingDocuments = documents.filter((d) => d.status === "processing").length;
  const failedDocumentsList = documents.filter((d) => d.status === "failed");
  const failedDocuments = failedDocumentsList.length;
  const totalDocuments = documents.length;

  const activeWidgets = widgets.filter((w) => w.isActive).length;
  const totalWidgets = widgets.length;

  const billingMessagesUsed = usageRecord?.messages_count ?? 0;
  const billingTokensUsed = usageRecord?.total_tokens ?? 0;
  const monthlyMessageLimit = entitlements.quotas.monthly_messages;
  const maxDocuments = entitlements.quotas.max_documents;
  const maxWidgets = entitlements.quotas.max_widgets;
  const maxTeamSeats = entitlements.quotas.team_seats;

  const activeMembers = activeMembersCount ?? 0;
  const pendingInvites = pendingInvitesRes?.count ?? 0;
  const teamSeatsUsed = activeMembers + pendingInvites;

  const allTimeConversations = allTimeConversationsCount ?? 0;

  // Build actionable attention alerts
  const alerts: AttentionAlertItem[] = [];

  if (failedDocuments > 0) {
    const firstFailed = failedDocumentsList[0];
    alerts.push({
      id: "failed-docs",
      severity: "error",
      title: `${failedDocuments} document${failedDocuments === 1 ? "" : "s"} failed to process`,
      description: firstFailed?.error_message
        ? `${firstFailed.name}: ${firstFailed.error_message}`
        : `Check "${firstFailed?.name || "your knowledge base"}" and re-upload or retry syncing.`,
      href: "/dashboard/documents",
      ctaLabel: "Review Documents",
    });
  }

  if (monthlyMessageLimit !== -1 && monthlyMessageLimit > 0) {
    const usagePct = (billingMessagesUsed / monthlyMessageLimit) * 100;
    if (usagePct >= 100) {
      alerts.push({
        id: "quota-msgs-hit",
        severity: "error",
        title: "Monthly message limit reached",
        description: userCanManageBilling
          ? `Your widgets have used ${billingMessagesUsed.toLocaleString()} of ${monthlyMessageLimit.toLocaleString()} messages this cycle. Upgrade to keep responding to visitors.`
          : `Your workspace has used ${billingMessagesUsed.toLocaleString()} of ${monthlyMessageLimit.toLocaleString()} messages. Ask a workspace owner to upgrade.`,
        href: userCanManageBilling ? "/dashboard/settings/billing" : "/dashboard/chats",
        ctaLabel: userCanManageBilling ? "Upgrade Plan" : "View Logs",
      });
    } else if (usagePct >= 80) {
      alerts.push({
        id: "quota-msgs-warn",
        severity: "warning",
        title: `Approaching message quota (${Math.round(usagePct)}% used)`,
        description: `${billingMessagesUsed.toLocaleString()} of ${monthlyMessageLimit.toLocaleString()} monthly messages used.`,
        href: userCanManageBilling ? "/dashboard/settings/billing" : "/dashboard/chats",
        ctaLabel: userCanManageBilling ? "Manage Plan" : "View Logs",
      });
    }
  }

  if (totalWidgets > 0 && activeWidgets === 0) {
    alerts.push({
      id: "widgets-paused",
      severity: "warning",
      title: "All chatbot widgets are paused",
      description:
        "Visitors won't receive replies until at least one widget is enabled.",
      href: "/dashboard/settings/widget",
      ctaLabel: "Enable Widget",
    });
  }

  // Setup checklist (auto-shown until core activation completes)
  const hasDomainConfigured = widgets.some(
    (w) => w.isActive && w.allowedDomains.length > 0
  );
  const setupSteps: SetupStepItem[] = [
    {
      id: "upload-doc",
      title: "Upload your first knowledge document",
      description: "Add a PDF, DOCX, TXT, or Markdown file so your bot can cite accurate answers.",
      completed: readyDocuments >= 1,
      href: "/dashboard/documents",
      ctaLabel: readyDocuments >= 1 ? "Manage docs" : "Upload doc",
    },
    {
      id: "activate-widget",
      title: "Configure & activate a chatbot widget",
      description: "Customize greeting, colors, and scoped documents, then toggle it live.",
      completed: activeWidgets >= 1,
      href: "/dashboard/settings/widget",
      ctaLabel: activeWidgets >= 1 ? "Edit widget" : "Setup widget",
    },
    {
      id: "allowed-domains",
      title: "Restrict allowed embed domains",
      description: "Optional security step to authorize only your website domains.",
      completed: hasDomainConfigured,
      href: "/dashboard/settings/widget",
      ctaLabel: "Configure domains",
      optional: true,
    },
    {
      id: "first-chat",
      title: "Receive your first visitor conversation",
      description: "Embed the script snippet on your site or test your live preview.",
      completed: allTimeConversations >= 1,
      href: allTimeConversations >= 1 ? "/dashboard/chats" : "/dashboard/settings/widget",
      ctaLabel: allTimeConversations >= 1 ? "View chats" : "Get embed code",
    },
  ];

  const showSetupChecklist =
    readyDocuments < 1 || activeWidgets < 1 || allTimeConversations < 1;

  return {
    organizationId,
    organizationName: org?.name || "Workspace",
    userFirstName: extractFirstName(profile.full_name, user.email),
    range,
    rangeLabel,
    comparisonLabel,
    selectedWidgetId,
    plan: {
      id: entitlements.plan.id,
      name: entitlements.plan.name,
      status: subscription?.status || "active",
      cancelAtPeriodEnd: Boolean(subscription?.cancel_at_period_end),
      currentPeriodEnd: subscription?.current_period_end ?? null,
    },
    permissions: {
      role,
      canManageBilling: userCanManageBilling,
      canManageTeam: userCanManageTeam,
      canManageBotSettings: userCanManageBotSettings,
      canManageDocuments: userCanManageDocuments,
    },
    kpis: {
      totalConversations,
      prevConversations,
      conversationsDeltaPct: computeDeltaPct(totalConversations, prevConversations),
      allTimeConversations,
      periodMessages,
      periodTokens,
      billingMessagesUsed,
      billingTokensUsed,
      monthlyMessageLimit,
      nextResetDate: getNextUtcMonthStartIso(),
      totalDocuments,
      readyDocuments,
      processingDocuments,
      failedDocuments,
      maxDocuments,
      activeWidgets,
      totalWidgets,
      maxWidgets,
      teamSeatsUsed,
      activeMembers,
      pendingInvites,
      maxTeamSeats,
    },
    dailySeries,
    bucketUnit,
    recentConversations,
    topDocuments,
    totalCitations,
    alerts,
    setupSteps,
    showSetupChecklist,
    widgets: widgets.map((w) => ({
      id: w.id,
      name: w.name,
      isActive: w.isActive,
      primaryColor: w.primaryColor,
    })),
  };
}
