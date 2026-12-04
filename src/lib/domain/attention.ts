import { summarizeShots } from "./schedule";
import type { Consent, ConsentKind, Patient } from "./types";

export type AttentionReason = "red_flag" | "low_rating" | "missed_shots" | "consent_revoked";

/** Rules from the brief: open red flag, last rating ≤ 2, or 2+ shots missed in a row. */
export function attentionReasons(patient: Patient, today: string): AttentionReason[] {
  const reasons: AttentionReason[] = [];
  if (patient.alerts.some((a) => !a.resolvedAt)) reasons.push("red_flag");
  const last = latestRating(patient);
  if (last && last.score <= 2) reasons.push("low_rating");
  if (summarizeShots(patient.sessions, today).consecutiveMissed >= 2) reasons.push("missed_shots");
  if (patient.consents.some((c) => c.kind.startsWith("b") && c.revokedAt)) reasons.push("consent_revoked");
  return reasons;
}

export function latestRating(patient: Patient) {
  return [...patient.ratings].sort((a, b) => b.month - a.month)[0];
}

export function activeConsent(patient: Patient, kind: ConsentKind): Consent | undefined {
  return patient.consents.find((c) => c.kind === kind && !c.revokedAt);
}

export function hasMarketingConsent(patient: Patient): boolean {
  return Boolean(activeConsent(patient, "b_blur") || activeConsent(patient, "b_face"));
}
