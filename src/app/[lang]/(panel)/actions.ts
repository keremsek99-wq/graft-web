"use server";

import { getRepository } from "@/lib/data/repository";
import type { PatientLanguage } from "@/lib/domain/types";
import { IS_LIVE } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

const LANGUAGES: PatientLanguage[] = ["en", "de", "es", "fr", "ar", "tr"];

/**
 * Stores a patient invite for the signed-in staff member's clinic and returns its token.
 * Row level security re-checks that the caller is staff of that clinic.
 */
export async function createInvite(input: { firstName: string; language: PatientLanguage }): Promise<{ token: string } | { error: string }> {
  if (!IS_LIVE) return { error: "demo" };
  const firstName = input.firstName.trim().slice(0, 60);
  const language = LANGUAGES.includes(input.language) ? input.language : "en";
  const clinic = await getRepository().getClinic();
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("invites")
    .insert({ clinic_id: clinic.id, first_name: firstName || null, language })
    .select("token")
    .single<{ token: string }>();
  if (error || !data) return { error: "insert_failed" };
  return { token: data.token };
}
