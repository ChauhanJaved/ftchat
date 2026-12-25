"use client";

import { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Calendar, ChevronDown, Loader2 } from "lucide-react";
import { appMode } from "@/config/app-mode";
import type { DashboardRange, WidgetSummary } from "@/lib/dashboard-analytics";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS: { value: DashboardRange; label: string; shortLabel: string }[] = [
  { value: "7d", label: "7 Days", shortLabel: "7D" },
  { value: "30d", label: "30 Days", shortLabel: "30D" },
  {
    value: "cycle",
    label: appMode.features.billing ? "Billing Cycle" : "This Month",
    shortLabel: appMode.features.billing ? "Cycle" : "Month",
  },
];

interface OverviewControlsProps {
  range: DashboardRange;
  selectedWidgetId: string;
  widgets: WidgetSummary[];
}

export function OverviewControls({
  range,
  selectedWidgetId,
  widgets,
}: OverviewControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const updateParams = (updates: { range?: DashboardRange; widget?: string }) => {
    const params = new URLSearchParams(searchParams.toString());

    if (updates.range) {
      if (updates.range === "30d") {
        params.delete("range");
      } else {
        params.set("range", updates.range);
      }
    }

    if (updates.widget !== undefined) {
      if (updates.widget === "all") {
        params.delete("widget");
      } else {
        params.set("widget", updates.widget);
      }
    }

    const query = params.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Widget Filter (only when workspace has 2+ widgets) */}
      {widgets.length > 1 && (
        <div className="relative">
          <select
            aria-label="Filter dashboard by widget"
            value={selectedWidgetId}
            disabled={isPending}
            onChange={(e) => updateParams({ widget: e.target.value })}
            className="appearance-none h-9 pl-3 pr-8 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500 transition-colors cursor-pointer disabled:opacity-60"
          >
            <option value="all">All widgets</option>
            {widgets.map((widget) => (
              <option key={widget.id} value={widget.id}>
                {widget.name}
                {!widget.isActive ? " (paused)" : ""}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Segmented Date Range Picker */}
      <div
        role="group"
        aria-label="Select time range"
        className="inline-flex items-center p-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/90"
      >
        <span className="hidden sm:inline-flex items-center justify-center pl-1.5 pr-1 text-neutral-400 dark:text-neutral-500">
          {isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600 dark:text-brand-400" />
          ) : (
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </span>
        {RANGE_OPTIONS.map((option) => {
          const active = range === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={isPending}
              onClick={() => updateParams({ range: option.value })}
              aria-pressed={active}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer disabled:cursor-wait",
                active
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs ring-1 ring-neutral-200/80 dark:ring-neutral-700"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <span className="hidden sm:inline">{option.label}</span>
              <span className="sm:hidden">{option.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
