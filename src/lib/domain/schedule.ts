import { addDays, diffDays } from "./dates";
import type { PhotoSession } from "./types";

/** Days 1–10 daily, weekly to day 28, then monthly to month 12. 0 = pre-op baseline. */
export function plannedShotDays(): number[] {
  const days = [0];
  for (let d = 1; d <= 10; d++) days.push(d);
  days.push(14, 21, 28);
  for (let m = 2; m <= 12; m++) days.push(Math.round(m * 30.4375));
  return days;
}

export function buildSessions(opDate: string): PhotoSession[] {
  return plannedShotDays().map((day) => ({
    id: `d${day}`,
    plannedDay: day,
    dueDate: addDays(opDate, day),
  }));
}

/** A shot counts as missed once this many days have passed after its due date. */
export const MISSED_GRACE_DAYS = 2;

export type ShotStatus = "taken" | "missed" | "due" | "upcoming";

export function shotStatus(session: PhotoSession, today: string): ShotStatus {
  if (session.takenAt) return "taken";
  const late = diffDays(today, session.dueDate);
  if (late > MISSED_GRACE_DAYS) return "missed";
  if (late >= 0) return "due";
  return "upcoming";
}

export interface ShotSummary {
  taken: number;
  missed: number;
  /** Missed shots since the last one taken. */
  consecutiveMissed: number;
  lastTaken?: PhotoSession;
  next?: PhotoSession;
  /** Share of shots taken among those already past their grace window, 0–1. */
  adherence: number | null;
}

export function summarizeShots(sessions: PhotoSession[], today: string): ShotSummary {
  const ordered = [...sessions].sort((a, b) => a.plannedDay - b.plannedDay);
  let taken = 0;
  let missed = 0;
  let consecutiveMissed = 0;
  let lastTaken: PhotoSession | undefined;
  let next: PhotoSession | undefined;
  for (const s of ordered) {
    const status = shotStatus(s, today);
    if (status === "taken") {
      taken++;
      consecutiveMissed = 0;
      lastTaken = s;
    } else if (status === "missed") {
      missed++;
      consecutiveMissed++;
    } else if (!next) {
      next = s;
    }
  }
  const closed = taken + missed;
  return { taken, missed, consecutiveMissed, lastTaken, next, adherence: closed ? taken / closed : null };
}
