/**
 * Data access for the panel. Faz A reads fictional fixtures; Faz B adds a
 * Supabase implementation of the same interface (RLS-scoped by clinic_id).
 */
import { DEMO_TODAY } from "@/lib/domain/dates";
import type { Clinic, Patient } from "@/lib/domain/types";
import { buildDemoPatients, DEMO_CLINIC } from "./fixtures";

export interface Repository {
  today(): string;
  getClinic(): Promise<Clinic>;
  listPatients(): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
}

class FixtureRepository implements Repository {
  private readonly patients = buildDemoPatients(DEMO_TODAY);

  today() {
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
}

let instance: Repository | undefined;

export function getRepository(): Repository {
  instance ??= new FixtureRepository();
  return instance;
}
