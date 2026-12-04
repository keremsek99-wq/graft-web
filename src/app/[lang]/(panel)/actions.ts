"use server";

import { MAX_LOGO_BYTES, sniffLogo } from "@/lib/branding/logo";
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

export type BrandInput = {
  name: string;
  primaryColor: string;
  whatsapp: string;
  googleUrl: string;
  trustpilotUrl: string;
  defaultLanguage: PatientLanguage;
};

export type SaveResult = { ok: true } | { ok: false; error: "invalid" | "owner_only" | "failed" | "demo" };

/** "+90 555 000 00 00", "0090…" → "+90555…"; empty → null; anything else → undefined (invalid). */
function normalizeWhatsapp(raw: string): string | null | undefined {
  const s = raw.replace(/[\s\-().]/g, "").replace(/^00/, "+");
  if (s === "") return null;
  return /^\+[0-9]{8,15}$/.test(s) ? s : undefined;
}

function httpsUrl(raw: string): string | null | undefined {
  const s = raw.trim();
  if (s === "") return null;
  try {
    return new URL(s).protocol === "https:" ? s : undefined;
  } catch {
    return undefined;
  }
}

/** Clinic branding. Only the owner may change it; RLS and column grants enforce that again. */
export async function saveBrand(input: BrandInput): Promise<SaveResult> {
  if (!IS_LIVE) return { ok: false, error: "demo" };
  const name = input.name.trim();
  const whatsapp = normalizeWhatsapp(input.whatsapp);
  const google = httpsUrl(input.googleUrl);
  const trustpilot = httpsUrl(input.trustpilotUrl);
  if (name.length < 2 || name.length > 120 || !/^#[0-9a-f]{6}$/i.test(input.primaryColor) || whatsapp === undefined || google === undefined || trustpilot === undefined || !LANGUAGES.includes(input.defaultLanguage)) {
    return { ok: false, error: "invalid" };
  }
  const clinic = await getRepository().getClinic();
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("clinics")
    .update({
      name,
      primary_color: input.primaryColor.toUpperCase(),
      whatsapp,
      review_google_url: google,
      review_trustpilot_url: trustpilot,
      default_language: input.defaultLanguage,
    })
    .eq("id", clinic.id)
    .select("id");
  if (error) return { ok: false, error: "failed" };
  return data && data.length > 0 ? { ok: true } : { ok: false, error: "owner_only" };
}

/**
 * Replaces the clinic logo (owner only; storage policies and column grants check again).
 * Each upload gets a new file name so caches never serve the old logo; the old file is removed after the switch.
 */
export async function uploadLogo(form: FormData): Promise<SaveResult> {
  if (!IS_LIVE) return { ok: false, error: "demo" };
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_LOGO_BYTES) return { ok: false, error: "invalid" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffLogo(bytes);
  if (!type) return { ok: false, error: "invalid" };

  const clinic = await getRepository().getClinic();
  const supabase = await supabaseServer();
  const { data: before } = await supabase.from("clinics").select("logo_path").eq("id", clinic.id).maybeSingle<{ logo_path: string | null }>();
  const path = `${clinic.id}/logo-${Date.now().toString(36)}.${type.ext}`;
  const bucket = supabase.storage.from("clinic-assets");
  const { error: uploadError } = await bucket.upload(path, bytes, { contentType: type.contentType, cacheControl: "31536000", upsert: false });
  if (uploadError) return { ok: false, error: /row-level security|unauthori[sz]ed|403/i.test(uploadError.message) ? "owner_only" : "failed" };

  const { data, error } = await supabase.from("clinics").update({ logo_path: path }).eq("id", clinic.id).select("id");
  if (error || !data || data.length === 0) {
    await bucket.remove([path]);
    return { ok: false, error: error ? "failed" : "owner_only" };
  }
  if (before?.logo_path && before.logo_path !== path) await bucket.remove([before.logo_path]);
  return { ok: true };
}

/** Goes back to initials; the file is removed after the clinic row no longer points to it. */
export async function removeLogo(): Promise<SaveResult> {
  if (!IS_LIVE) return { ok: false, error: "demo" };
  const clinic = await getRepository().getClinic();
  const supabase = await supabaseServer();
  const { data: before } = await supabase.from("clinics").select("logo_path").eq("id", clinic.id).maybeSingle<{ logo_path: string | null }>();
  const { data, error } = await supabase.from("clinics").update({ logo_path: null }).eq("id", clinic.id).select("id");
  if (error) return { ok: false, error: "failed" };
  if (!data || data.length === 0) return { ok: false, error: "owner_only" };
  if (before?.logo_path) await supabase.storage.from("clinic-assets").remove([before.logo_path]);
  return { ok: true };
}

/** A clinic's wording for one phase card in one language; `body: null` restores the default text. */
export async function saveContent(input: { phase: string; card: "do" | "dont" | "normal"; language: PatientLanguage; body: string | null }): Promise<SaveResult> {
  if (!IS_LIVE) return { ok: false, error: "demo" };
  if (!/^[a-z_]{2,40}$/.test(input.phase) || !["do", "dont", "normal"].includes(input.card) || !LANGUAGES.includes(input.language)) {
    return { ok: false, error: "invalid" };
  }
  const contentKey = `phase.${input.phase}.${input.card}`;
  const clinic = await getRepository().getClinic();
  const supabase = await supabaseServer();
  const body = input.body?.trim() ?? "";
  if (body === "") {
    const { error } = await supabase.from("content_overrides").delete().eq("clinic_id", clinic.id).eq("content_key", contentKey).eq("language", input.language);
    return error ? { ok: false, error: "failed" } : { ok: true };
  }
  if (body.length > 600) return { ok: false, error: "invalid" };
  const { error } = await supabase
    .from("content_overrides")
    .upsert({ clinic_id: clinic.id, content_key: contentKey, language: input.language, body }, { onConflict: "clinic_id,content_key,language" });
  return error ? { ok: false, error: "failed" } : { ok: true };
}

/** Marks a red-flag alert as handled; the database records who and when. */
export async function resolveAlert(id: string): Promise<SaveResult> {
  if (!IS_LIVE) return { ok: false, error: "demo" };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "invalid" };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("alerts").update({ resolved_at: new Date().toISOString() }).eq("id", id).is("resolved_at", null).select("id");
  if (error) return { ok: false, error: "failed" };
  return data && data.length > 0 ? { ok: true } : { ok: false, error: "failed" };
}
