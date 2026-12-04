import { growthAtWeek } from "@/lib/domain/phase-engine";
import { shotStatus } from "@/lib/domain/schedule";
import type { PhotoSession } from "@/lib/domain/types";

type Props = {
  day: number;
  sessions?: PhotoSession[];
  today?: string;
  labels: { start: string; m3: string; m6: string; m12: string };
  ariaLabel: string;
};

/** 52 strands, one per week. Past = ink, this week = accent, future = faint. Dots mark photo weeks. */
export function JourneyStrip({ day, sessions = [], today, labels, ariaLabel }: Props) {
  const week = Math.min(51, Math.floor(day / 7));
  const dotByWeek = new Map<number, "taken" | "missed" | "planned">();
  for (const s of sessions) {
    const w = Math.min(51, Math.floor(s.plannedDay / 7));
    const status = today ? shotStatus(s, today) : "upcoming";
    const value = status === "taken" ? "taken" : status === "missed" ? "missed" : "planned";
    const prev = dotByWeek.get(w);
    if (prev === "missed" || (prev === "taken" && value === "planned")) continue;
    dotByWeek.set(w, value);
  }

  return (
    <figure className="flex flex-col gap-2" aria-label={ariaLabel}>
      <div className="flex h-16 items-end justify-between" aria-hidden>
        {Array.from({ length: 52 }, (_, w) => {
          const h = Math.round(6 + growthAtWeek(w) * 46);
          const color = w < week ? "bg-ink" : w === week ? "bg-accent" : "bg-line-2";
          const dot = dotByWeek.get(w);
          return (
            <div key={w} className="flex flex-col items-center gap-1">
              <div className={`w-[3px] rounded-full ${color}`} style={{ height: h }} />
              <div
                className={`size-1.5 rounded-full ${
                  dot === "taken" ? "bg-ink" : dot === "missed" ? "border border-flag bg-transparent" : dot === "planned" ? "bg-line-2" : "bg-transparent"
                }`}
              />
            </div>
          );
        })}
      </div>
      <figcaption className="flex justify-between text-[11px] text-ink-2">
        <span>{labels.start}</span>
        <span>{labels.m3}</span>
        <span>{labels.m6}</span>
        <span>{labels.m12}</span>
      </figcaption>
    </figure>
  );
}
