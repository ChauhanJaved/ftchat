"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, ArrowUpRight } from "lucide-react";
import type { DailySeriesPoint } from "@/lib/dashboard-analytics";
import { cn } from "@/lib/utils";

type ChartMetric = "conversations" | "messages";

interface ConversationChartProps {
  data: DailySeriesPoint[];
  bucketUnit: "day" | "week";
  rangeLabel: string;
  totalConversations: number;
  totalMessages: number;
  totalTokens: number;
  hasActiveWidget: boolean;
}

function getNiceMax(maxValue: number): number {
  if (maxValue <= 4) return 4;
  if (maxValue <= 10) return Math.ceil(maxValue / 2) * 2;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toLocaleString();
}

export function ConversationChart({
  data,
  bucketUnit,
  rangeLabel,
  totalConversations,
  totalMessages,
  totalTokens,
  hasActiveWidget,
}: ConversationChartProps) {
  const [metric, setMetric] = useState<ChartMetric>("conversations");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const values = useMemo(
    () => data.map((d) => (metric === "conversations" ? d.conversations : d.messages)),
    [data, metric]
  );

  const rawMax = useMemo(() => Math.max(0, ...values), [values]);
  const hasAnyActivity = totalConversations > 0 || totalMessages > 0;
  const niceMax = useMemo(() => getNiceMax(rawMax), [rawMax]);
  const midTick = Math.round(niceMax / 2);

  // Pick clean, non-overlapping x-axis tick indices
  const xTickIndices = useMemo(() => {
    const count = data.length;
    if (count === 0) return new Set<number>();
    if (count <= 7) return new Set(data.map((_, i) => i));
    const step = Math.ceil((count - 1) / 4);
    const ticks = new Set<number>([0, count - 1]);
    for (let i = step; i < count - 1; i += step) {
      if (count - 1 - i >= Math.floor(step * 0.6)) {
        ticks.add(i);
      }
    }
    return ticks;
  }, [data]);

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] ?? null : null;
  const tooltipLeftPct =
    hoveredIdx !== null && data.length > 1
      ? Math.min(82, Math.max(18, ((hoveredIdx + 0.5) / data.length) * 100))
      : 50;

  return (
    <section className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs p-5 sm:p-6 flex flex-col">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold font-display text-neutral-900 dark:text-white">
            Activity Trend
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {bucketUnit === "week" ? "Weekly" : "Daily"} {metric} · {rangeLabel}
            {totalTokens > 0 ? ` · ~${formatCompactNumber(totalTokens)} tokens` : ""}
          </p>
        </div>

        {/* Metric Toggle */}
        <div
          role="group"
          aria-label="Chart metric"
          className="inline-flex self-start items-center p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-950/70"
        >
          <button
            type="button"
            onClick={() => setMetric("conversations")}
            aria-pressed={metric === "conversations"}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer",
              metric === "conversations"
                ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
            )}
          >
            Chats ({formatCompactNumber(totalConversations)})
          </button>
          <button
            type="button"
            onClick={() => setMetric("messages")}
            aria-pressed={metric === "messages"}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer",
              metric === "messages"
                ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
            )}
          >
            Messages ({formatCompactNumber(totalMessages)})
          </button>
        </div>
      </div>

      {/* Chart Body */}
      {!hasAnyActivity ? (
        <div className="relative flex-1 min-h-[220px] rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-950/40 flex flex-col items-center justify-center text-center px-6 py-8">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800/60 flex items-center justify-center mb-3">
            <BarChart3 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            No chat activity in this period yet
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm">
            {hasActiveWidget
              ? "Once visitors start chatting with your embedded widget, daily trends will appear here automatically."
              : "Activate your chatbot widget and embed the script on your site to start tracking daily volume."}
          </p>
          <Link
            href="/dashboard/settings/widget"
            className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors"
          >
            {hasActiveWidget ? "Get embed snippet" : "Configure widget"}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-[220px]">
          <div className="relative flex flex-1 min-h-[190px] pt-2">
            {/* Y-axis labels */}
            <div className="w-8 shrink-0 flex flex-col justify-between items-end pr-2 pb-1 text-[10px] font-medium text-neutral-400 dark:text-neutral-500 tabular-nums select-none">
              <span>{formatCompactNumber(niceMax)}</span>
              <span>{formatCompactNumber(midTick)}</span>
              <span>0</span>
            </div>

            {/* Plot area */}
            <div
              className="relative flex-1 flex items-end border-b border-neutral-200 dark:border-neutral-800"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Horizontal gridlines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                <div className="border-t border-dashed border-neutral-200/80 dark:border-neutral-800/80 w-full" />
                <div className="border-t border-dashed border-neutral-200/80 dark:border-neutral-800/80 w-full" />
                <div className="w-full" />
              </div>

              {/* Hover Tooltip */}
              {activePoint && (
                <div
                  className="pointer-events-none absolute -top-1 z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg px-3 py-2 text-[11px] whitespace-nowrap"
                  style={{ left: `${tooltipLeftPct}%` }}
                >
                  <p className="font-semibold text-neutral-900 dark:text-white mb-1">
                    {activePoint.fullLabel}
                  </p>
                  <div className="space-y-0.5 text-neutral-600 dark:text-neutral-300 tabular-nums">
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-brand-500" />
                        Chats
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {activePoint.conversations.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-ai-500" />
                        Messages
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {activePoint.messages.toLocaleString()}
                      </span>
                    </div>
                    {activePoint.tokens > 0 && (
                      <div className="flex items-center justify-between gap-4 text-[10px] text-neutral-400 dark:text-neutral-500 pt-0.5 border-t border-neutral-100 dark:border-neutral-800">
                        <span>Tokens</span>
                        <span>{activePoint.tokens.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bars */}
              <div className="relative z-10 w-full h-full flex items-end gap-[2px] sm:gap-1 px-0.5">
                {data.map((point, idx) => {
                  const value = values[idx];
                  const heightPct = niceMax > 0 ? (value / niceMax) * 100 : 0;
                  const isHovered = hoveredIdx === idx;
                  const barColor =
                    metric === "conversations"
                      ? isHovered
                        ? "from-brand-500 to-brand-400"
                        : "from-brand-600 to-brand-400/90 dark:from-brand-500 dark:to-brand-400"
                      : isHovered
                        ? "from-ai-500 to-ai-400"
                        : "from-ai-600 to-ai-400/90 dark:from-ai-500 dark:to-ai-400";

                  return (
                    <button
                      key={point.dateKey}
                      type="button"
                      aria-label={`${point.fullLabel}: ${point.conversations} chats, ${point.messages} messages`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx(null)}
                      className={cn(
                        "group relative flex-1 h-full flex items-end justify-center focus:outline-none cursor-default rounded-t-sm transition-colors",
                        isHovered && "bg-neutral-100/70 dark:bg-neutral-800/40"
                      )}
                    >
                      <span
                        className={cn(
                          "w-full max-w-[28px] rounded-t-md bg-gradient-to-t transition-all duration-200",
                          value > 0
                            ? barColor
                            : "bg-neutral-200/70 dark:bg-neutral-800/70",
                          hoveredIdx !== null && !isHovered && "opacity-60"
                        )}
                        style={{
                          height: value > 0 ? `${Math.max(4, heightPct)}%` : "2px",
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* X-axis Labels */}
          <div className="flex pl-8 pt-2">
            {data.map((point, idx) => (
              <div key={point.dateKey} className="flex-1 min-w-0 text-center">
                {xTickIndices.has(idx) ? (
                  <span
                    className={cn(
                      "text-[10px] text-neutral-400 dark:text-neutral-500 whitespace-nowrap block",
                      idx === 0 && "text-left",
                      idx === data.length - 1 && data.length > 1 && "text-right"
                    )}
                  >
                    {point.label}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
