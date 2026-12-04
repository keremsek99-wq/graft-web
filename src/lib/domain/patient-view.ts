import { attentionReasons, latestRating, type AttentionReason } from "./attention";
import { dayNumber, phaseForDay } from "./phase-engine";
import { summarizeShots } from "./schedule";
import type { ConsentKind, Locale, Patient } from "./types";

export interface PatientRow {
  id: string;
  name: string;
  countryCode: string;
  country: string;
  day: number;
  phase: string;
  lastShotDate?: string;
  consecutiveMissed: number;
  adherence: number | null;
  lastRating?: number;
  consents: { kind: ConsentKind; revoked: boolean }[];
  reasons: AttentionReason[];
  photosOnDevice: boolean;
}

export function regionName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function languageName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function toRow(patient: Patient, today: string, locale: Locale): PatientRow {
  const day = dayNumber(patient.opDate, today);
  const shots = summarizeShots(patient.sessions, today);
  const order: ConsentKind[] = ["a", "b_blur", "b_face", "c"];
  return {
    id: patient.id,
    name: `${patient.firstName} ${patient.lastName}`,
    countryCode: patient.country,
    country: regionName(patient.country, locale),
    day,
    phase: phaseForDay(day).name[locale],
    lastShotDate: shots.lastTaken?.takenAt?.slice(0, 10),
    consecutiveMissed: shots.consecutiveMissed,
    adherence: shots.adherence,
    lastRating: latestRating(patient)?.score,
    consents: order
      .map((kind) => {
        const matches = patient.consents.filter((c) => c.kind === kind);
        if (!matches.length) return null;
        return { kind, revoked: matches.every((c) => Boolean(c.revokedAt)) };
      })
      .filter((c): c is { kind: ConsentKind; revoked: boolean } => c !== null),
    reasons: attentionReasons(patient, today),
    photosOnDevice: !patient.consents.some((c) => c.kind === "a" && !c.revokedAt),
  };
}
