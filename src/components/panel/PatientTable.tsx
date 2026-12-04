"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/domain/dates";
import type { PatientRow } from "@/lib/domain/patient-view";
import type { Locale } from "@/lib/domain/types";
import type { Dictionary } from "@/lib/i18n";

type Labels = Dictionary["patients"] & {
  attention: Dictionary["attention"];
  consentShort: Dictionary["consentShort"];
  consentKinds: Dictionary["consentKinds"];
  day: string;
};

export function PatientTable({ rows, locale, labels }: { rows: PatientRow[]; locale: Locale; labels: Labels }) {
  const [tab, setTab] = useState<"all" | "attention">("all");
  const [query, setQuery] = useState("");

  const attentionCount = rows.filter((r) => r.reasons.length > 0).length;
  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(locale);
    return rows.filter(
      (r) =>
        (tab === "all" || r.reasons.length > 0) &&
        (!q || r.name.toLocaleLowerCase(locale).includes(q) || r.country.toLocaleLowerCase(locale).includes(q)),
    );
  }, [rows, tab, query, locale]);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={labels.title} className="flex gap-1 rounded-xl bg-line/60 p-1">
          {(["all", "attention"] as const).map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm ${tab === key ? "bg-surface font-semibold text-ink shadow-[0_1px_0_var(--line)]" : "text-ink-2 hover:text-ink"}`}
            >
              {key === "all" ? labels.tabAll : labels.tabAttention}
              <span className={`rounded-full px-1.5 text-xs tabular ${key === "attention" && attentionCount > 0 ? "bg-flag text-white" : "bg-line text-ink-2"}`}>
                {key === "all" ? rows.length : attentionCount}
              </span>
            </button>
          ))}
        </div>
        <label className="relative flex min-w-56 flex-1 items-center sm:max-w-72">
          <span className="sr-only">{labels.search}</span>
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 text-ink-2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search}
            className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm placeholder:text-ink-2"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-ink-2">
              <th scope="col" className="px-4 py-3 font-medium">{labels.colPatient}</th>
              <th scope="col" className="px-4 py-3 font-medium">{labels.colDay}</th>
              <th scope="col" className="px-4 py-3 font-medium">{labels.colPhase}</th>
              <th scope="col" className="px-4 py-3 font-medium">{labels.colLastShot}</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">{labels.colMissed}</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">{labels.colRating}</th>
              <th scope="col" className="px-4 py-3 font-medium">{labels.colConsents}</th>
              <th scope="col" className="px-4 py-3 font-medium">{labels.colStatus}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-b-0 hover:bg-paper-2">
                <td className="px-4 py-3">
                  <Link href={`/${locale}/patients/${r.id}`} className="flex flex-col">
                    <span className="font-semibold underline-offset-2 hover:underline">{r.name}</span>
                    <span className="text-xs text-ink-2">{r.country}</span>
                  </Link>
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular">
                  <span className="font-serif text-lg font-medium">{r.day}</span>
                  <span className="text-xs text-ink-2"> / 365</span>
                </td>
                <td className="max-w-56 px-4 py-3 text-ink-2">{r.phase}</td>
                <td className="px-4 py-3 tabular">
                  {r.lastShotDate ? formatDate(r.lastShotDate, locale) : "—"}
                  {r.photosOnDevice && <span className="block text-xs text-ink-2">{labels.onDevice}</span>}
                </td>
                <td className={`px-4 py-3 text-right tabular ${r.consecutiveMissed >= 2 ? "font-semibold text-flag" : ""}`}>{r.consecutiveMissed}</td>
                <td className={`px-4 py-3 text-right tabular ${r.lastRating !== undefined && r.lastRating <= 2 ? "font-semibold text-flag" : ""}`}>
                  {r.lastRating ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {r.consents.map((c) => (
                      <span
                        key={c.kind}
                        title={labels.consentKinds[c.kind]}
                        className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${c.revoked ? "border-flag/40 text-flag line-through" : "border-line text-ink"}`}
                      >
                        {labels.consentShort[c.kind]}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {r.reasons.length ? (
                    <div className="flex flex-wrap gap-1">
                      {r.reasons.map((reason) => (
                        <Badge key={reason} tone={reason === "red_flag" ? "flag" : "ink"}>
                          {reason === "red_flag" && <Icon name="flag" size={12} />}
                          {labels.attention[reason]}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <Badge tone="muted">{labels.ok}</Badge>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-ink-2">
                  {labels.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
