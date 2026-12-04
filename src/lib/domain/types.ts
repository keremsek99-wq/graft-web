export type Angle = "front" | "crown" | "donor";
export const ANGLES: Angle[] = ["front", "crown", "donor"];

export type Technique = "FUE" | "DHI" | "FUT";
export type Zone = "hairline" | "mid" | "crown";
export type Locale = "tr" | "en";
export type PatientLanguage = "en" | "de" | "es" | "fr" | "ar" | "tr";

/** a: photos to clinic for follow-up · b_blur / b_face: marketing use per version · c: marketing messages */
export type ConsentKind = "a" | "b_blur" | "b_face" | "c";

export interface Consent {
  kind: ConsentKind;
  version: string;
  language: PatientLanguage;
  grantedAt: string;
  revokedAt?: string;
}

export interface PhotoSession {
  id: string;
  /** Days after the procedure; 0 = pre-op baseline taken at the clinic. */
  plannedDay: number;
  dueDate: string;
  takenAt?: string;
}

export interface Rating {
  month: 3 | 6 | 9 | 12;
  score: 1 | 2 | 3 | 4 | 5;
  note?: string;
  at: string;
}

export type SymptomKey =
  | "swelling"
  | "scabs"
  | "itching"
  | "numbness"
  | "pimples"
  | "shedding"
  | "mild_redness"
  | "donor_tightness"
  | "fever"
  | "spreading_redness"
  | "discharge"
  | "severe_pain"
  | "bleeding"
  | "painful_lump";

export interface Alert {
  id: string;
  symptom: SymptomKey;
  at: string;
  resolvedAt?: string;
}

export interface Patient {
  id: string;
  clinicId: string;
  firstName: string;
  lastName: string;
  country: string;
  language: PatientLanguage;
  opDate: string;
  technique: Technique;
  grafts?: number;
  zones: Zone[];
  consents: Consent[];
  sessions: PhotoSession[];
  ratings: Rating[];
  alerts: Alert[];
  referral: { code: string; clicks: number; signups: number };
  reviewLinkClicks: number;
  lastActiveAt: string;
}

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  /** Six characters a patient can type in the app if the invite link fails. */
  joinCode: string;
  initials: string;
  primaryColor: string;
  whatsapp: string;
  reviewLinks: { google?: string; trustpilot?: string };
  defaultLanguage: PatientLanguage;
  inviteDomain: string;
  /** Public URL of the uploaded logo; without one the app shows the initials. */
  logoUrl?: string;
}
