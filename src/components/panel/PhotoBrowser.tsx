"use client";

import { useMemo, useState } from "react";
import { HeadIllustration } from "@/components/demo/HeadIllustration";
import { formatDate } from "@/lib/domain/dates";
import type { ShotStatus } from "@/lib/domain/schedule";
import { ANGLES, type Angle, type Locale, type Zone } from "@/lib/domain/types";
import type { Dictionary } from "@/lib/i18n";

export type SessionView = { id: string; plannedDay: number; dueDate: string; takenAt?: string; status: ShotStatus };

type Labels = Dictionary["patient"] & { angles: Dictionary["angles"]; day: string; month: string };

export function sessionLabel(plannedDay: number, labels: { baseline: string; day: string; month: string }) {
  if (plannedDay === 0) return labels.baseline;
  if (plannedDay <= 28) return `${labels.day} ${plannedDay}`;
  return `${labels.month} ${Math.round(plannedDay / 30.4375)}`;
}

export function PhotoBrowser({
  sessions,
  zones,
  photosShared,
  locale,
  labels,
}: {
  sessions: SessionView[];
  zones: Zone[];
  photosShared: boolean;
  locale: Locale;
  labels: Labels;
}) {
  const [angle, setAngle] = useState<Angle>("front");
  const taken = useMemo(() => sessions.filter((s) => s.status === "taken"), [sessions]);
  const [beforeId, setBeforeId] = useState(taken[0]?.id);
  const [afterId, setAfterId] = useState(taken.at(-1)?.id);
  const [pos, setPos] = useState(50);

  const before = taken.find((s) => s.id === beforeId) ?? taken[0];
  const after = taken.find((s) => s.id === afterId) ?? taken.at(-1);
  const closed = sessions.filter((s) => s.status !== "upcoming");
  const statusLabel: Record<ShotStatus, string> = {
    taken: labels.shotTaken,
    missed: labels.shotMissed,
    due: labels.shotDue,
    upcoming: labels.shotUpcoming,
  };

  if (!photosShared) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl border border-line bg-paper-2 p-4 text-sm leading-relaxed text-ink-2">{labels.noConsentA}</p>
        <ul className="flex flex-wrap gap-2">
          {closed.map((s) => (
            <li key={s.id} className={`rounded-lg border px-2.5 py-1 text-xs ${s.status === "missed" ? "border-flag/40 text-flag" : "border-line text-ink-2"}`}>
              {sessionLabel(s.plannedDay, labels)} · {statusLabel[s.status]}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label={labels.photos} className="flex w-fit gap-1 rounded-xl bg-line/60 p-1">
        {ANGLES.map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={angle === a}
            onClick={() => setAngle(a)}
            className={`rounded-lg px-3.5 py-1.5 text-sm ${angle === a ? "bg-surface font-semibold" : "text-ink-2 hover:text-ink"}`}
          >
            {labels.angles[a]}
          </button>
        ))}
      </div>

      {before && after && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="relative aspect-[5/6] w-full max-w-[320px] overflow-hidden rounded-2xl border border-line select-none">
            <HeadIllustration angle={angle} day={after.plannedDay} preOp={after.plannedDay === 0} zones={zones} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              <HeadIllustration angle={angle} day={before.plannedDay} preOp={before.plannedDay === 0} zones={zones} className="h-full w-full" />
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-surface" style={{ left: `${pos}%` }} />
            <span className="absolute top-2 left-2 rounded-md bg-ink/85 px-2 py-0.5 text-[11px] font-semibold text-paper">{labels.before}</span>
            <span className="absolute top-2 right-2 rounded-md bg-ink/85 px-2 py-0.5 text-[11px] font-semibold text-paper">{labels.after}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={pos}
              onChange={(e) => setPos(Number(e.target.value))}
              aria-label={labels.compare}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
          <div className="flex flex-col gap-4">
            <h3 className="font-serif text-2xl font-medium">{labels.compare}</h3>
            <p className="text-sm text-ink-2">{labels.compareHint}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  [labels.before, before.id, setBeforeId],
                  [labels.after, after.id, setAfterId],
                ] as const
              ).map(([label, value, set]) => (
                <label key={label} className="flex flex-col gap-1 text-sm">
                  <span className="text-xs font-semibold text-ink-2">{label}</span>
                  <select value={value} onChange={(e) => set(e.target.value)} className="rounded-xl border border-line bg-surface px-3 py-2">
                    {taken.map((s) => (
                      <option key={s.id} value={s.id}>
                        {sessionLabel(s.plannedDay, labels)} · {formatDate(s.takenAt ?? s.dueDate, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p className="text-xs text-ink-2">{labels.demoImages}</p>
          </div>
        </div>
      )}

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
        {closed.map((s) => (
          <li key={s.id} className="flex flex-col gap-1.5">
            {s.status === "taken" ? (
              <HeadIllustration angle={angle} day={s.plannedDay} preOp={s.plannedDay === 0} zones={zones} watermark={false} className="aspect-[5/6] w-full rounded-xl border border-line" />
            ) : (
              <div className={`flex aspect-[5/6] w-full items-center justify-center rounded-xl border-2 border-dashed text-xs ${s.status === "missed" ? "border-flag/40 text-flag" : "border-line text-ink-2"}`}>
                {statusLabel[s.status]}
              </div>
            )}
            <span className="text-xs font-semibold">{sessionLabel(s.plannedDay, labels)}</span>
            <span className="-mt-1 text-[11px] text-ink-2 tabular">{formatDate(s.takenAt ?? s.dueDate, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
