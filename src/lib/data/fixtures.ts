/**
 * Fictional demo data: one clinic, 24 patients spread over the whole 12-month
 * journey. Names are invented; no real patient data or photos are used.
 * Deterministic (seeded) so every build renders the same demo.
 */
import { addDays, DEMO_TODAY } from "@/lib/domain/dates";
import { dayNumber } from "@/lib/domain/phase-engine";
import { buildSessions, shotStatus } from "@/lib/domain/schedule";
import type { Clinic, Consent, Patient, PatientLanguage, Rating, Technique, Zone } from "@/lib/domain/types";

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_CLINIC: Clinic = {
  id: "clinic-demo",
  name: "Demo Klinik",
  slug: "demo",
  initials: "DK",
  primaryColor: "#1F4E79",
  whatsapp: "+90 555 000 00 00",
  reviewLinks: { google: "https://example.com/google-review", trustpilot: "https://example.com/trustpilot-review" },
  defaultLanguage: "en",
  inviteDomain: "graft.example",
};

const PEOPLE: [string, string, string, PatientLanguage][] = [
  ["James", "Whitfield", "GB", "en"],
  ["Lukas", "Brenner", "DE", "de"],
  ["Omar", "Al-Mansouri", "AE", "ar"],
  ["Javier", "Molina", "ES", "es"],
  ["Thomas", "Renaud", "FR", "fr"],
  ["Ryan", "Mitchell", "US", "en"],
  ["Khalid", "Al-Harbi", "SA", "ar"],
  ["Marco", "Bellini", "IT", "en"],
  ["Sebastian", "Vogt", "DE", "de"],
  ["Oliver", "Hughes", "GB", "en"],
  ["Faisal", "Rahman", "QA", "ar"],
  ["Pablo", "Serrano", "ES", "es"],
  ["Nicolas", "Lefèvre", "FR", "fr"],
  ["Ethan", "Brooks", "US", "en"],
  ["Yusuf", "Kaya", "DE", "tr"],
  ["Jonas", "Weber", "DE", "de"],
  ["Ahmed", "Saleh", "KW", "ar"],
  ["Adrián", "Castillo", "ES", "es"],
  ["Liam", "O'Connor", "IE", "en"],
  ["Matthias", "Roth", "AT", "de"],
  ["Hugo", "Martin", "FR", "fr"],
  ["Michael", "Grant", "GB", "en"],
  ["Tariq", "Hassan", "BH", "ar"],
  ["Andrew", "Collins", "US", "en"],
];

/** Day of the journey each patient is on, chosen to cover every phase. */
const DAYS = [1, 3, 6, 9, 14, 21, 23, 30, 41, 52, 66, 80, 95, 120, 150, 182, 210, 240, 270, 300, 330, 350, 364, 365];

const TECHNIQUES: Technique[] = ["FUE", "DHI", "FUE", "FUT", "DHI", "FUE"];
const NOTES: Record<number, string> = {
  3: "Feels slow, but the guide helps.",
  6: "Happy so far, the photos keep me going.",
  9: "Better than I expected.",
  12: "Very happy with the result.",
};

function buildPatient(index: number, today: string): Patient {
  const rand = mulberry32(1000 + index * 97);
  const [firstName, lastName, country, language] = PEOPLE[index];
  const day = DAYS[index];
  const opDate = addDays(today, -day);
  const id = `p${String(index + 1).padStart(2, "0")}`;

  const zones: Zone[] = ["hairline"];
  if (rand() > 0.4) zones.push("mid");
  if (rand() > 0.6) zones.push("crown");

  const noPhotoConsent = index === 7;
  const consents: Consent[] = [];
  if (!noPhotoConsent) consents.push({ kind: "a", version: "1.0", language, grantedAt: opDate + "T09:30:00Z" });
  if (rand() > 0.45) consents.push({ kind: "c", version: "1.0", language, grantedAt: addDays(opDate, 1) + "T10:00:00Z" });
  if (day >= 150 && index % 2 === 0) consents.push({ kind: "b_blur", version: "1.0", language, grantedAt: addDays(opDate, 150) + "T18:12:00Z" });
  if (day >= 240 && index % 3 === 0 && index !== 21) consents.push({ kind: "b_face", version: "1.0", language, grantedAt: addDays(opDate, 240) + "T20:41:00Z" });
  if (index === 21) {
    consents.push({ kind: "b_face", version: "1.0", language, grantedAt: addDays(opDate, 300) + "T19:05:00Z", revokedAt: addDays(opDate, 340) + "T08:15:00Z" });
  }

  const forcedMisses: Record<number, number[]> = { 10: [28, 61], 18: [213, 244] };
  const sessions = buildSessions(opDate).map((s) => {
    const status = shotStatus(s, today);
    if (status === "upcoming") return s;
    if (forcedMisses[index]?.includes(s.plannedDay)) return s;
    if (status === "due") return rand() > 0.5 ? { ...s, takenAt: s.dueDate + "T19:20:00Z" } : s;
    const missedByChance = s.plannedDay > 0 && rand() > 0.92 && !forcedMisses[index];
    return missedByChance ? s : { ...s, takenAt: s.dueDate + "T19:20:00Z" };
  });

  const ratings: Rating[] = [];
  for (const month of [3, 6, 9, 12] as const) {
    const ratingDay = Math.round(month * 30.4375);
    if (day < ratingDay) continue;
    let score = (rand() > 0.35 ? 5 : 4) as Rating["score"];
    let note: string | undefined = rand() > 0.5 ? NOTES[month] : undefined;
    if (index === 13 && month === 3) {
      score = 2;
      note = "Feels like nothing is growing.";
    }
    ratings.push({ month, score, note, at: addDays(opDate, ratingDay) + "T20:00:00Z" });
  }

  const alerts: Patient["alerts"] = [];
  if (index === 3) alerts.push({ id: "a1", symptom: "discharge", at: addDays(today, -1) + "T07:42:00Z" });
  if (index === 6) alerts.push({ id: "a2", symptom: "spreading_redness", at: today + "T06:58:00Z" });
  if (index === 4) alerts.push({ id: "a3", symptom: "fever", at: addDays(opDate, 5) + "T21:10:00Z", resolvedAt: addDays(opDate, 6) + "T09:00:00Z" });

  const inactiveDays = index === 18 ? 21 : Math.floor(rand() * 4);

  return {
    id,
    clinicId: DEMO_CLINIC.id,
    firstName,
    lastName,
    country,
    language,
    opDate,
    technique: TECHNIQUES[index % TECHNIQUES.length],
    grafts: rand() > 0.15 ? Math.round((2200 + rand() * 2400) / 100) * 100 : undefined,
    zones,
    consents,
    sessions,
    ratings,
    alerts,
    referral: {
      code: `${firstName.slice(0, 3).toUpperCase()}${String(index + 11)}`,
      clicks: day > 60 ? Math.floor(rand() * 14) : 0,
      signups: day > 90 && rand() > 0.6 ? 1 + Math.floor(rand() * 2) : 0,
    },
    reviewLinkClicks: day >= 275 && rand() > 0.3 ? 1 : 0,
    lastActiveAt: addDays(today, -Math.min(inactiveDays, Math.max(0, day))) + "T08:00:00Z",
  };
}

export function buildDemoPatients(today: string = DEMO_TODAY): Patient[] {
  return PEOPLE.map((_, i) => buildPatient(i, today));
}

export function demoDayOf(patient: Patient, today: string = DEMO_TODAY): number {
  return dayNumber(patient.opDate, today);
}
