"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ArrowRight, X, Sparkles } from "lucide-react";
import type { SetupStepItem } from "@/lib/dashboard-analytics";
import { cn } from "@/lib/utils";

interface SetupChecklistProps {
  organizationId: string;
  steps: SetupStepItem[];
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function SetupChecklist({ organizationId, steps }: SetupChecklistProps) {
  const storageKey = `ftchat_setup_dismissed_${organizationId}`;
  const [locallyDismissed, setLocallyDismissed] = useState(false);

  const storedDismissed = useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return localStorage.getItem(storageKey) === "true";
      } catch {
        return false;
      }
    },
    () => false
  );

  const handleDismiss = () => {
    setLocallyDismissed(true);
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // Ignore storage restrictions
    }
  };

  if (locallyDismissed || storedDismissed) return null;

  const requiredSteps = steps.filter((s) => !s.optional);
  const completedRequired = requiredSteps.filter((s) => s.completed).length;
  const completedTotal = steps.filter((s) => s.completed).length;
  const progressPct = Math.round((completedTotal / Math.max(1, steps.length)) * 100);

  return (
    <section className="rounded-xl border border-brand-200/80 dark:border-brand-800/60 bg-gradient-to-br from-brand-50/70 via-white to-ai-50/50 dark:from-brand-950/40 dark:via-neutral-900 dark:to-ai-950/30 p-5 sm:p-6 shadow-xs">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold font-display text-neutral-900 dark:text-white">
                Finish setting up your AI assistant
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300">
                {completedRequired}/{requiredSteps.length} core steps done
              </span>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
              Complete these steps to go live. This checklist hides automatically once you receive your first chat.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss setup checklist"
          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-brand-100 dark:bg-neutral-800 overflow-hidden mb-4">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-ai-500 transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Step Cards */}
      <div className="grid sm:grid-cols-2 gap-2.5">
        {steps.map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className={cn(
              "group flex items-start gap-3 p-3 rounded-lg border transition-all",
              step.completed
                ? "bg-white/60 dark:bg-neutral-900/50 border-emerald-200/70 dark:border-emerald-900/50"
                : "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-xs"
            )}
          >
            {step.completed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-neutral-300 dark:text-neutral-600 group-hover:text-brand-500 mt-0.5 shrink-0 transition-colors" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p
                  className={cn(
                    "text-xs font-semibold truncate",
                    step.completed
                      ? "text-neutral-500 dark:text-neutral-400 line-through decoration-neutral-400/60"
                      : "text-neutral-900 dark:text-white"
                  )}
                >
                  {step.title}
                </p>
                {step.optional && !step.completed && (
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 shrink-0">
                    Optional
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                {step.description}
              </p>
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium mt-1.5",
                  step.completed
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-brand-600 dark:text-brand-400 group-hover:underline"
                )}
              >
                {step.completed ? "Done" : step.ctaLabel}
                {!step.completed && <ArrowRight className="w-3 h-3" />}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
