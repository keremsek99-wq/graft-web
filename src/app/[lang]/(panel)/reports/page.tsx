import type { Metadata } from "next";
import { PHASES } from "@/content/phases";
import { getRepository } from "@/lib/data/repository";
import { dayNumber, phaseForDay } from "@/lib/domain/phase-engine";
import { summarizeShots } from "@/lib/domain/schedule";
import { getDictionary } from "../../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.reports.title };
}

export default async function ReportsPage() {
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const patients = await repo.listPatients();
  const today = await repo.today();

  let taken = 0;
  let closed = 0;
  const byPhase = new Map(PHASES.map((p) => [p.key, 0]));
  const scores = [0, 0, 0, 0, 0];
  for (const p of patients) {
    const s = summarizeShots(p.sessions, today);
    taken += s.taken;
    closed += s.taken + s.missed;
    const key = phaseForDay(dayNumber(p.opDate, today)).key;
    byPhase.set(key, (byPhase.get(key) ?? 0) + 1);
    for (const r of p.ratings) scores[r.score - 1]++;
  }
  const sum = (f: (p: (typeof patients)[number]) => number) => patients.reduce((acc, p) => acc + f(p), 0);
  const pct = (v: number) => (locale === "tr" ? `%${v}` : `${v}%`);

  const kpis: [string, string, string?][] = [
    [t.reports.activePatients, String(patients.length)],
    [t.reports.adherence, pct(Math.round((taken / Math.max(1, closed)) * 100)), t.reports.adherenceHint],
    [t.reports.openFlags, String(sum((p) => p.alerts.filter((a) => !a.resolvedAt).length))],
    [t.reports.reviewClicks, String(sum((p) => p.reviewLinkClicks))],
    [t.reports.referralClicks, String(sum((p) => p.referral.clicks))],
    [t.reports.referralSignups, String(sum((p) => p.referral.signups))],
  ];
  const maxPhase = Math.max(...byPhase.values());
  const maxScore = Math.max(...scores, 1);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header className="flex max-w-2xl flex-col gap-1">
        <h1 className="font-serif text-4xl font-medium">{t.reports.title}</h1>
        <p className="text-ink-2">{t.reports.lead}</p>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value, hint]) => (
          <div key={label} className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-4">
            <dt className="text-xs text-ink-2">{label}</dt>
            <dd className="font-serif text-4xl font-medium tabular">{value}</dd>
            {hint && <dd className="text-[11px] leading-snug text-ink-2">{hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold">{t.reports.byPhase}</h2>
          <ul className="flex flex-col gap-2.5">
            {PHASES.map((p) => {
              const n = byPhase.get(p.key) ?? 0;
              return (
                <li key={p.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_2rem] items-center gap-3 text-sm">
                  <span className="truncate text-ink-2">{p.name[locale]}</span>
                  <span className="h-2.5 rounded-full bg-line">
                    <span className="block h-full rounded-full bg-ink" style={{ width: `${(n / maxPhase) * 100}%` }} />
                  </span>
                  <span className="text-right font-semibold tabular">{n}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold">{t.reports.ratings}</h2>
          <div className="flex h-40 items-end gap-4" role="img" aria-label={scores.map((c, i) => `${i + 1}: ${c}`).join(", ")}>
            {scores.map((count, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-sm font-semibold tabular">{count}</span>
                <span className={`w-full rounded-t-lg ${i <= 1 ? "bg-flag" : "bg-ink"}`} style={{ height: `${Math.max(4, (count / maxScore) * 110)}px` }} />
                <span className="text-xs text-ink-2">{i + 1}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-2">{t.reports.ratingsHint}</p>
        </section>
      </div>
      <p className="text-sm text-ink-2">{t.reports.questionsNote}</p>
    </div>
  );
}
