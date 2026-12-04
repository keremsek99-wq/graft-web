import "server-only";
import { connection } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import type { Angle, Clinic, Patient } from "@/lib/domain/types";
import type { Repository } from "./repository";
import { PATIENT_SELECT, toClinic, toPatient, type ClinicRow, type PatientRow } from "./supabase-mappers";

/** Today in the clinic's time zone (Istanbul for the pilot), as YYYY-MM-DD. */
function istanbulToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/** Reads through the signed-in staff member's session; row level security limits every query to their clinic. */
export class SupabaseRepository implements Repository {
  readonly mode = "live" as const;

  async today() {
    await connection();
    return istanbulToday();
  }

  async getClinic(): Promise<Clinic> {
    const supabase = await supabaseServer();
    const { data, error } = await supabase
      .from("clinics")
      .select("id, name, slug, join_code, primary_color, whatsapp, review_google_url, review_trustpilot_url, default_language, logo_path")
      .order("created_at")
      .limit(1)
      .maybeSingle<ClinicRow>();
    if (error) throw new Error(`clinic: ${error.message}`);
    if (!data) throw new NoClinicAccessError();
    return toClinic(data);
  }

  async listPatients(): Promise<Patient[]> {
    const supabase = await supabaseServer();
    const { data, error } = await supabase.from("patients").select(PATIENT_SELECT).returns<PatientRow[]>();
    if (error) throw new Error(`patients: ${error.message}`);
    return (data ?? []).map(toPatient).filter((p): p is Patient => p !== null);
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
    const supabase = await supabaseServer();
    const { data, error } = await supabase.from("patients").select(PATIENT_SELECT).eq("id", id).maybeSingle<PatientRow>();
    if (error) throw new Error(`patient: ${error.message}`);
    return data ? (toPatient(data) ?? undefined) : undefined;
  }

  /**
   * Signed URLs (10 minutes) for the patient's uploaded photos. Row level security returns photos
   * only while the patient's consent (a) is active, and storage signs only those files.
   */
  async getPhotoUrls(patientId: string): Promise<Record<string, Partial<Record<Angle, string>>>> {
    if (!/^[0-9a-f-]{36}$/i.test(patientId)) return {};
    const supabase = await supabaseServer();
    const { data: rows, error } = await supabase
      .from("photos")
      .select("session_id, angle, storage_path")
      .eq("patient_id", patientId)
      .returns<{ session_id: string; angle: Angle; storage_path: string }[]>();
    if (error) throw new Error(`photos: ${error.message}`);
    if (!rows || rows.length === 0) return {};
    const { data: signed, error: signError } = await supabase.storage.from("patient-photos").createSignedUrls(rows.map((r) => r.storage_path), 600);
    if (signError) throw new Error(`photo urls: ${signError.message}`);
    const byPath = new Map((signed ?? []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl]));
    const out: Record<string, Partial<Record<Angle, string>>> = {};
    for (const r of rows) {
      const url = byPath.get(r.storage_path);
      if (!url) continue;
      (out[r.session_id] ??= {})[r.angle] = url;
    }
    return out;
  }

  async listContentOverrides(): Promise<Record<string, string>> {
    const supabase = await supabaseServer();
    const { data, error } = await supabase
      .from("content_overrides")
      .select("content_key, language, body")
      .like("content_key", "phase.%")
      .returns<{ content_key: string; language: string; body: string }[]>();
    if (error) throw new Error(`content: ${error.message}`);
    return Object.fromEntries((data ?? []).map((r) => [`${r.content_key.slice("phase.".length)}.${r.language}`, r.body]));
  }
}

/** The signed-in user is not on any clinic's staff list. */
export class NoClinicAccessError extends Error {
  constructor() {
    super("no_clinic_access");
  }
}
