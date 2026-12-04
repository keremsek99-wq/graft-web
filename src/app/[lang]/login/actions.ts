"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { IS_LIVE } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

export type LoginState = { step: "email" | "code"; email: string; error?: "invalidEmail" | "sendFailed" | "wrongCode" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Emails a 6-digit code. Only existing staff accounts get one: the panel has no open sign-up. */
export async function sendCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { step: "email", email, error: "invalidEmail" };
  if (!IS_LIVE) return { step: "email", email, error: "sendFailed" };
  const lang = String(form.get("lang") ?? "");
  const supabase = await supabaseServer();
  // The email carries a link (Supabase's default template) and, with a custom template, a 6-digit code.
  const emailRedirectTo = `${await siteOrigin()}/auth/callback?lang=${hasLocale(lang) ? lang : "tr"}`;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo } });
  if (error) return { step: "email", email, error: "sendFailed" };
  return { step: "code", email };
}

/** The public address of this deployment, for links inside emails. */
async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_ORIGIN;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function verifyCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const token = String(form.get("code") ?? "").replace(/\D/g, "");
  const lang = String(form.get("lang") ?? "");
  if (!EMAIL.test(email) || token.length !== 6 || !IS_LIVE) return { step: "code", email, error: "wrongCode" };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, error: "wrongCode" };
  redirect(`/${hasLocale(lang) ? lang : "tr"}/patients`);
}

export async function signOut(form: FormData) {
  const lang = String(form.get("lang") ?? "");
  if (IS_LIVE) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut();
  }
  redirect(`/${hasLocale(lang) ? lang : "tr"}/login`);
}
