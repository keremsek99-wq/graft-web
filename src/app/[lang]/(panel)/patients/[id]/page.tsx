import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SYMPTOMS } from "@/content/phases";
import { AlertLog } from "@/components/panel/AlertLog";
import { JourneyStrip } from "@/components/panel/JourneyStrip";
import { PhotoBrowser, type SessionView } from "@/components/panel/PhotoBrowser";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { getRepository } from "@/lib/data/repository";
import { resolveAlert } from "../../actions";
import { attentionReasons, hasMarketingConsent } from "@/lib/domain/attention";
import { formatDate } from "@/lib/domain/dates";
import { languageName, regionName } from "@/lib/domain/patient-view";
import { dayNumber, phaseForDay } from "@/lib/domain/phase-engine";
import { shotStatus, summarizeShots } from "@/lib/domain/schedule";
import { fmt } from "@/lib/i18n";
import { getDictionary } from "../../../i18n";

export async function generateStaticParams() {
  const repo = getRepository();
  // Live data is per clinic and read at request time; one placeholder lets the build validate the route.
  if (repo.mode === "live") return [{ id: "00000000-0000-0000-0000-000000000000" }];
  const patients = await repo.listPatients();
  return patients.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/patients/[id]">): Promise<Metadata> {
  const repo = getRepository();
  // Live: keep patient names out of the static title, and the metadata off the request.
  if (repo.mode === "live") return { title: (await getDictionary()).t.patients.title };
  const { id } = await params;
  const patient = await repo.getPatient(id);
  return { title: patient ? `${patient.firstName} ${patient.lastName}` : undefined };
}

export default async function PatientPage({ params }: PageProps<"/[lang]/patients/[id]">) {
  const { id } = await params;
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const patient = await repo.getPatient(id);
  if (!patient) notFound();

  const today = await repo.today();
  const photoUrls = await repo.getPhotoUrls(patient.id);
  const day = dayNumber(patient.opDate, today);
  const phase = phaseForDay(day);
  const shots = summarizeShots(patient.sessions, today);
  const reasons = attentionReasons(patient, today);
  const photosShared = patient.consents.some((c) => c.kind === "a" && !c.revokedAt);
  const marketing = hasMarketingConsent(patient);
  const revokedMarketing = patient.consents.find((c) => c.kind.startsWith("b") && c.revokedAt);

  const sessions: SessionView[] = patient.sessions.map((s) => ({ ...s, status: shotStatus(s, today) }));
  const symptomLabel = (key: string) => SYMPTOMS.find((s) => s.key === key)?.label[locale] ?? key;
  const stamp = (iso: string) => `${formatDate(iso, locale)} ${iso.slice(11, 16)}`;

  const facts: [string, string][] = [
    [t.patient.opDate, formatDate(patient.opDate, locale)],
    [t.patient.technique, patient.technique],
    [t.patient.grafts, patient.grafts ? patient.grafts.toLocaleString(locale) : "—"],
    [t.patient.zones, patient.zones.map((z) => t.zones[z]).join(", ")],
    [t.patient.language, languageName(patient.language, locale)],
    [t.patient.lastActive, formatDate(patient.lastActiveAt, locale)],
    [t.patient.adherence, shots.adherence === null ? "—" : `%${Math.round(shots.adherence * 100)}`],
    [t.patient.nextShot, shots.next ? formatDate(shots.next.dueDate, locale) : "—"],
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <Link href={`/${locale}/patients`} className="flex w-fit items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <Icon name="chevron-left" size={16} />
        {t.patient.back}
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <h1 className="font-serif text-4xl font-medium sm:text-5xl">
            {patient.firstName} {patient.lastName}
          </h1>
          <p className="pb-1.5 text-ink-2">{regionName(patient.country, locale)}</p>
        </div>
        <p className="text-lg">
          <span className="font-serif text-2xl font-medium tabular">{fmt(t.common.dayOf, { day })}</span>
          <span className="text-ink-2"> · {phase.name[locale]}</span>
        </p>
        {reasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {reasons.map((r) => (
              <Badge key={r} tone={r === "red_flag" ? "flag" : "ink"}>
                {t.attention[r]}
              </Badge>
            ))}
          </div>
        )}
      </header>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <JourneyStrip
              day={day}
              sessions={patient.sessions}
              today={today}
              ariaLabel={t.patient.journey}
              labels={{ start: `${t.common.week} 0`, m3: `${t.common.month} 3`, m6: `${t.common.month} 6`, m12: `${t.common.month} 12` }}
            />
          </section>

          {patient.alerts.length > 0 && (
            <AlertLog
              alerts={patient.alerts.map((a) => ({
                id: a.id,
                label: symptomLabel(a.symptom),
                at: fmt(t.patient.alertVia, { time: stamp(a.at) }),
                resolved: Boolean(a.resolvedAt),
              }))}
              labels={{ title: t.patient.alerts, open: t.patient.alertOpen, resolved: t.patient.alertResolved, markResolved: t.patient.markResolved }}
              resolve={repo.mode === "live" ? resolveAlert : undefined}
            />
          )}

          {revokedMarketing && (
            <p className="flex items-start gap-3 rounded-2xl border border-ink bg-surface p-4 text-sm font-semibold">
              <Icon name="info" size={18} className="mt-0.5 flex-none" />
              {t.patient.takedown}
            </p>
          )}

          <section className="flex flex-col gap-4">
            <h2 className="font-serif text-2xl font-medium">{t.patient.photos}</h2>
            <PhotoBrowser
              sessions={sessions}
              zones={patient.zones}
              photosShared={photosShared}
              locale={locale}
              labels={{ ...t.patient, angles: t.angles, day: t.common.day, month: t.common.month }}
              photoUrls={photoUrls}
            />
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface p-5 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-2">{k}</dt>
                <dd className="font-semibold tabular">{v}</dd>
              </div>
            ))}
          </dl>

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold">{t.patient.timelapse}</h2>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{t.patient.followupVersion}</span>
                <span className="text-xs text-ink-2">{t.patient.followupDesc}</span>
              </span>
              <button disabled title={t.common.phaseB} className="flex flex-none items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink-2">
                <Icon name="download" size={14} />
                {t.common.download}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{t.patient.marketingVersion}</span>
                <span className="text-xs text-ink-2">{t.patient.marketingDesc}</span>
              </span>
              {marketing ? (
                <button disabled title={t.common.phaseB} className="flex flex-none items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink-2">
                  <Icon name="download" size={14} />
                  {t.common.download}
                </button>
              ) : (
                <span className="flex flex-none items-center gap-1.5 text-xs font-semibold text-ink-2">
                  <Icon name="lock" size={14} />
                  {t.patient.marketingLocked}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-2">{t.common.phaseB}</p>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold">{t.patient.consents}</h2>
            <ul className="flex flex-col gap-2.5">
              {(["a", "b_blur", "b_face", "c"] as const).map((kind) => {
                const c = [...patient.consents].reverse().find((x) => x.kind === kind);
                return (
                  <li key={kind} className="flex flex-col gap-0.5 text-sm">
                    <span className="flex items-center justify-between gap-2">
                      <span className={c && !c.revokedAt ? "font-semibold" : "text-ink-2"}>{t.consentKinds[kind]}</span>
                      {c ? (
                        c.revokedAt ? (
                          <Badge tone="flag">{t.patient.withdrawn}</Badge>
                        ) : (
                          <Icon name="check" size={16} className="text-normal" label="✓" />
                        )
                      ) : (
                        <span className="text-xs text-ink-2">{t.common.none}</span>
                      )}
                    </span>
                    {c && (
                      <span className="text-xs text-ink-2 tabular">
                        {c.revokedAt ? fmt(t.patient.revoked, { date: stamp(c.revokedAt) }) : fmt(t.patient.granted, { date: stamp(c.grantedAt) })} ·{" "}
                        {fmt(t.patient.version, { version: c.version, lang: c.language.toUpperCase() })}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-ink-2">{t.common.legalDraft}</p>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold">{t.patient.ratings}</h2>
            {patient.ratings.length ? (
              <ul className="flex flex-col gap-2">
                {patient.ratings.map((r) => (
                  <li key={r.month} className="flex flex-col gap-0.5 text-sm">
                    <span className="flex items-center justify-between">
                      <span>{fmt(t.patient.ratingMonth, { month: r.month })}</span>
                      <span className={`font-semibold tabular ${r.score <= 2 ? "text-flag" : ""}`}>{r.score} / 5</span>
                    </span>
                    {r.note && <span className="text-xs text-ink-2">“{r.note}”</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-2">{t.common.none}</p>
            )}
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5 text-sm">
            <h2 className="font-semibold">{t.patient.referral}</h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col">
                <span className="text-xs text-ink-2">{t.patient.referralCode}</span>
                <span className="font-semibold">{patient.referral.code}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-ink-2">{t.patient.clicks}</span>
                <span className="font-semibold tabular">{patient.referral.clicks}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-ink-2">{t.patient.signups}</span>
                <span className="font-semibold tabular">{patient.referral.signups}</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
