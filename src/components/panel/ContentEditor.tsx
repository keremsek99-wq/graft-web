"use client";

import { useEffect, useState } from "react";
import type { SaveResult } from "@/app/[lang]/(panel)/actions";
import { PHASES, SYMPTOMS, type PhaseKey } from "@/content/phases";
import { Badge } from "@/components/ui/Badge";
import { INVITE_LANGUAGES } from "@/content/invite-messages";
import type { Locale, PatientLanguage } from "@/lib/domain/types";
import { fmt, type Dictionary } from "@/lib/i18n";

type CardKey = "do" | "dont" | "normal";
type Overrides = Record<string, string>;
const STORAGE_KEY = "graft-demo-content-overrides";

export function ContentEditor({
  locale,
  labels,
  initialOverrides,
  save,
}: {
  locale: Locale;
  labels: Dictionary["content"] & { reviewDraft: string };
  /** Live mode: the clinic's saved wording, keyed "<phase>.<card>.<language>". */
  initialOverrides?: Overrides;
  /** Live mode: saves one card when its field loses focus; `body: null` restores the default. */
  save?: (input: { phase: string; card: CardKey; language: PatientLanguage; body: string | null }) => Promise<SaveResult>;
}) {
  const [phaseKey, setPhaseKey] = useState<PhaseKey>("shedding");
  const [textLang, setTextLang] = useState<PatientLanguage>("en");
  const [overrides, setOverrides] = useState<Overrides>(initialOverrides ?? {});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (save) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from browser storage after mount
      if (raw) setOverrides(JSON.parse(raw));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }, [save]);

  const store = async (key: string, body: string | null) => {
    if (!save) return;
    const [phase, card, language] = key.split(".") as [string, CardKey, PatientLanguage];
    const result = await save({ phase, card, language, body });
    setFailed(!result.ok);
  };

  const persist = (next: Overrides) => {
    setOverrides(next);
    if (save) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const phase = PHASES.find((p) => p.key === phaseKey)!;
  const symptoms = SYMPTOMS.filter((s) => s.fromDay <= phase.toDay && s.toDay >= phase.fromDay);
  const cardTitles: Record<CardKey, string> = { do: labels.cardDo, dont: labels.cardDont, normal: labels.cardNormal };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <nav aria-label={labels.phases} className="flex flex-col self-start gap-1 rounded-2xl border border-line bg-surface p-2">
        {PHASES.map((p) => {
          const edited = Object.keys(overrides).some((k) => k.startsWith(`${p.key}.`));
          return (
            <button
              key={p.key}
              onClick={() => setPhaseKey(p.key)}
              aria-current={p.key === phaseKey ? "true" : undefined}
              className={`flex flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-left ${p.key === phaseKey ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
            >
              <span className="text-sm font-semibold">{p.name[locale]}</span>
              <span className={`text-xs ${p.key === phaseKey ? "text-paper/70" : "text-ink-2"}`}>
                {fmt(labels.days, { from: p.fromDay, to: p.toDay })}
                {edited ? ` · ${labels.overridden}` : ""}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium">{phase.name[locale]}</h2>
          <div role="tablist" className="flex gap-1 rounded-xl bg-line/60 p-1 text-sm">
            {INVITE_LANGUAGES.map(({ code, label }) => (
              <button key={code} role="tab" title={label} aria-selected={textLang === code} onClick={() => setTextLang(code)} className={`rounded-lg px-3 py-1.5 uppercase ${textLang === code ? "bg-surface font-semibold" : "text-ink-2"}`}>
                {code}
              </button>
            ))}
          </div>
        </div>

        {(["do", "dont", "normal"] as CardKey[]).map((card) => {
          const key = `${phase.key}.${card}.${textLang}`;
          const value = overrides[key] ?? phase.cards[card][textLang];
          const isOverride = key in overrides;
          return (
            <section key={card} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={key} className={`text-xs font-semibold tracking-[0.08em] uppercase ${card === "normal" ? "text-normal" : "text-ink-2"}`}>
                  {cardTitles[card]}
                </label>
                {isOverride ? (
                  <span className="flex items-center gap-2">
                    <Badge tone="ink">{labels.overridden}</Badge>
                    <button
                      type="button"
                      className="text-xs font-semibold underline"
                      onClick={() => {
                        const next = { ...overrides };
                        delete next[key];
                        persist(next);
                        void store(key, null);
                      }}
                    >
                      {labels.restore}
                    </button>
                  </span>
                ) : (
                  <Badge tone="muted">
                    {labels.default} · {labels.reviewDraft}
                  </Badge>
                )}
              </div>
              <textarea
                id={key}
                rows={2}
                value={value}
                onChange={(e) => persist({ ...overrides, [key]: e.target.value })}
                onBlur={() => {
                  if (isOverride) void store(key, overrides[key]);
                }}
                dir={textLang === "ar" ? "rtl" : "ltr"}
                className="resize-y rounded-xl border border-line px-3 py-2 text-[15px] leading-snug"
              />
            </section>
          );
        })}

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-paper-2 p-4">
          <h3 className="text-sm font-semibold">{labels.symptoms}</h3>
          <ul className="flex flex-wrap gap-1.5">
            {symptoms.map((s) => (
              <li key={s.key}>
                <Badge tone={s.type === "flag" ? "flag" : "normal"}>
                  {s.label[locale]} · {s.type === "flag" ? labels.flag : labels.normal}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
        <p className="text-xs text-ink-2">{labels.fixedLine}</p>
        <p className="text-xs text-ink-2">{labels.fallbackNote}</p>
        {failed ? <p role="alert" className="text-sm text-flag">{labels.saveFailed}</p> : null}
        <p className="text-xs text-ink-2">{save ? labels.liveNote : labels.demoNote}</p>
      </div>
    </div>
  );
}
