import "server-only";
import { createClient } from "@supabase/supabase-js";
import { IS_LIVE, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * Service client: bypasses row level security. Only for work a user's own session
 * cannot do (removing their storage files and their auth account). Never import it
 * into anything that renders for the browser.
 */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!IS_LIVE || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Anonymous client for public pages (referral landing). RLS and grants apply as `anon`. */
export function supabaseAnon() {
  if (!IS_LIVE) return null;
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
