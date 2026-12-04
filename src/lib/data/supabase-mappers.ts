/**
 * Maps Supabase rows to the panel's domain model. Pure functions, unit-tested
 * without a database.
 */
import { clinicAssetUrl } from "@/lib/supabase/config";
import type { Clinic, ConsentKind, Patient, PatientLanguage, SymptomKey, Technique, Zone } from "@/lib/domain/types";

export type ClinicRow = {
  id: string;
  name: string;
  slug: string;
  join_code: string;
  primary_color: string;
  whatsapp: string | null;
  review_google_url: string | null;
  review_trustpilot_url: string | null;
  default_language: PatientLanguage;
  logo_path?: string | null;
};

export type PatientRow = {
  id: string;
  clinic_id: string;
  first_name: string;
  last_name: string | null;
  country: string | null;
  language: PatientLanguage;
  created_at: string;
  last_active_at: string;
  procedures: { op_date: string; technique: Technique; grafts: number | null; zones: string[] }[];
  photo_sessions: { id: string; planned_day: number; due_date: string; taken_at: string | null }[];
  consents: { kind: ConsentKind; version: string; language: PatientLanguage; granted_at: string; revoked_at: string | null }[];
  ratings: { month: 3 | 6 | 9 | 12; score: 1 | 2 | 3 | 4 | 5; note: string | null; created_at: string }[];
  alerts: { id: string; symptom: string; created_at: string; resolved_at: string | null }[];
  referrals: { code: string; referral_events: { kind: "click" | "signup" }[] }[];
  engagement_events: { kind: string }[];
};

export const PATIENT_SELECT = `id, clinic_id, first_name, last_name, country, language, created_at, last_active_at,
  procedures (op_date, technique, grafts, zones),
  photo_sessions (id, planned_day, due_date, taken_at),
  consents (kind, version, language, granted_at, revoked_at),
  ratings (month, score, note, created_at),
  alerts (id, symptom, created_at, resolved_at),
  referrals (code, referral_events (kind)),
  engagement_events (kind)`;

const ZONES: Zone[] = ["hairline", "mid", "crown"];

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toLocaleUpperCase("tr");
}

export function toClinic(row: ClinicRow): Clinic {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    joinCode: row.join_code,
    initials: initialsOf(row.name),
    primaryColor: row.primary_color,
    whatsapp: row.whatsapp ?? "",
    reviewLinks: { google: row.review_google_url ?? undefined, trustpilot: row.review_trustpilot_url ?? undefined },
    defaultLanguage: row.default_language,
    inviteDomain: (process.env.NEXT_PUBLIC_APP_ORIGIN ?? "https://graft.example").replace(/^https?:\/\//, ""),
    logoUrl: row.logo_path ? clinicAssetUrl(row.logo_path) : undefined,
  };
}

/** Maps one patient with its related rows to the panel's domain model. Patients who have not finished setup (no procedure yet) map to null. */
export function toPatient(row: PatientRow): Patient | null {
  const procedure = [...row.procedures].sort((a, b) => b.op_date.localeCompare(a.op_date))[0];
  if (!procedure) return null;
  const referral = row.referrals[0];
  const events = referral?.referral_events ?? [];
  return {
    id: row.id,
    clinicId: row.clinic_id,
    firstName: row.first_name,
    lastName: row.last_name ?? "",
    country: row.country ?? "",
    language: row.language,
    opDate: procedure.op_date,
    technique: procedure.technique,
    grafts: procedure.grafts ?? undefined,
    zones: procedure.zones.filter((z): z is Zone => (ZONES as string[]).includes(z)),
    consents: row.consents.map((c) => ({
      kind: c.kind,
      version: c.version,
      language: c.language,
      grantedAt: c.granted_at,
      revokedAt: c.revoked_at ?? undefined,
    })),
    sessions: [...row.photo_sessions]
      .sort((a, b) => a.planned_day - b.planned_day)
      .map((s) => ({ id: s.id, plannedDay: s.planned_day, dueDate: s.due_date, takenAt: s.taken_at ?? undefined })),
    ratings: row.ratings.map((r) => ({ month: r.month, score: r.score, note: r.note ?? undefined, at: r.created_at })),
    alerts: row.alerts.map((a) => ({ id: a.id, symptom: a.symptom as SymptomKey, at: a.created_at, resolvedAt: a.resolved_at ?? undefined })),
    referral: {
      code: referral?.code ?? "",
      clicks: events.filter((e) => e.kind === "click").length,
      signups: events.filter((e) => e.kind === "signup").length,
    },
    reviewLinkClicks: row.engagement_events.filter((e) => e.kind === "review_link_click").length,
    lastActiveAt: row.last_active_at,
  };
}
