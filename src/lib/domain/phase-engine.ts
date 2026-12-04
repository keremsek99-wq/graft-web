import { PHASES, SYMPTOMS, type Phase, type Symptom } from "@/content/phases";
import { diffDays } from "./dates";

export const JOURNEY_DAYS = 365;

/** Day 0 is the procedure day. Clamped to the 365-day journey. */
export function dayNumber(opDate: string, today: string): number {
  return Math.min(JOURNEY_DAYS, Math.max(0, diffDays(today, opDate)));
}

export function phaseForDay(day: number): Phase {
  const d = Math.min(JOURNEY_DAYS, Math.max(0, day));
  return PHASES.find((p) => d >= p.fromDay && d <= p.toDay) ?? PHASES[PHASES.length - 1];
}

export function symptomsForDay(day: number): { normal: Symptom[]; flags: Symptom[] } {
  const inRange = SYMPTOMS.filter((s) => day >= s.fromDay && day <= s.toDay);
  return {
    normal: inRange.filter((s) => s.type === "normal"),
    flags: inRange.filter((s) => s.type === "flag"),
  };
}

/**
 * Representative growth curve (share of final visible density) used only for
 * visuals: the journey strip and demo illustrations. Not a measurement.
 */
const CURVE: [number, number][] = [
  [0, 0.32],
  [1, 0.3],
  [2, 0.2],
  [3, 0.12],
  [5, 0.08],
  [8, 0.1],
  [12, 0.22],
  [17, 0.38],
  [26, 0.6],
  [39, 0.84],
  [51, 1],
];

export function growthAtWeek(week: number): number {
  const w = Math.max(0, Math.min(51, week));
  for (let i = 1; i < CURVE.length; i++) {
    const [w0, v0] = CURVE[i - 1];
    const [w1, v1] = CURVE[i];
    if (w <= w1) return v0 + ((v1 - v0) * (w - w0)) / (w1 - w0);
  }
  return 1;
}

export function growthAtDay(day: number): number {
  return growthAtWeek(day / 7);
}
