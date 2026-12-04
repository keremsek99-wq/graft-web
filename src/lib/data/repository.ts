/**
 * Data access for the panel. Demo mode reads fictional fixtures; live mode reads
 * Supabase through the signed-in staff member's session (RLS on clinic_id).
 * The landing page and the /demo patient mockup always use the demo data.
 */
import { DEMO_TODAY } from "@/lib/domain/dates";
import type { Angle, Clinic, Patient } from "@/lib/domain/types";
import { IS_LIVE } from "@/lib/supabase/config";
import { buildDemoPatients, DEMO_CLINIC } from "./fixtures";
import { SupabaseRepository } from "./supabase-repository";

export interface Repository {
  readonly mode: "demo" | "live";
  today(): Promise<string>;
  getClinic(): Promise<Clinic>;
  listPatients(): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
  /** Clinic wording for phase cards, keyed "<phase>.<card>.<language>" as the content editor uses. */
  listContentOverrides(): Promise<Record<string, string>>;
  /** Live only: signed URLs of the patient's uploaded photos by session and view. Demo returns undefined. */
  getPhotoUrls(patientId: string): Promise<Record<string, Partial<Record<Angle, string>>> | undefined>;
}

class FixtureRepository implements Repository {
  readonly mode = "demo" as const;
  private readonly patients = buildDemoPatients(DEMO_TODAY);

  async today() {
    return DEMO_TODAY;
  }

  async getClinic() {
    return DEMO_CLINIC;
  }

  async listPatients() {
    return this.patients;
  }

  async getPatient(id: string) {
    return this.patients.find((p) => p.id === id);
  }

  async listContentOverrides() {
    return {};
  }

  async getPhotoUrls() {
    return undefined;
  }
}

let demo: Repository | undefined;
let live: Repository | undefined;

/** Fictional data: landing page and the patient app demo. */
export function getDemoRepository(): Repository {
  demo ??= new FixtureRepository();
  return demo;
}

/** The clinic panel: live data when Supabase is configured, otherwise the demo. */
export function getRepository(): Repository {
  if (!IS_LIVE) return getDemoRepository();
  live ??= new SupabaseRepository();
  return live;
}
