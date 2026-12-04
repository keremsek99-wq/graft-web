"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { SaveResult } from "@/app/[lang]/(panel)/actions";

export type AlertView = { id: string; label: string; at: string; resolved: boolean };

/** Demo: closing an alert lives in component state. Live: `resolve` writes alerts.resolved_at (resolver stamped by the database). */
export function AlertLog({
  alerts,
  labels,
  resolve,
}: {
  alerts: AlertView[];
  labels: { title: string; open: string; resolved: string; markResolved: string };
  resolve?: (id: string) => Promise<SaveResult>;
}) {
  const [closed, setClosed] = useState<Set<string>>(new Set(alerts.filter((a) => a.resolved).map((a) => a.id)));
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-flag/30 bg-flag-tint p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-flag">
        <Icon name="flag" size={16} />
        {labels.title}
      </h2>
      <ul className="flex flex-col gap-2">
        {alerts.map((a) => {
          const isClosed = closed.has(a.id);
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
              <span className="flex flex-col">
                <span className={`font-semibold ${isClosed ? "text-ink-2 line-through" : ""}`}>{a.label}</span>
                <span className="text-xs text-ink-2 tabular">{a.at}</span>
              </span>
              {isClosed ? (
                <span className="text-xs font-semibold text-ink-2">{labels.resolved}</span>
              ) : (
                <button
                  onClick={async () => {
                    if (resolve && !(await resolve(a.id)).ok) return;
                    setClosed((prev) => new Set(prev).add(a.id));
                  }}
                  className="rounded-lg border border-ink px-3 py-1.5 text-xs font-semibold hover:bg-ink hover:text-paper"
                >
                  {labels.markResolved}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
