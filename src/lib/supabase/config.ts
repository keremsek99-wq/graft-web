/**
 * The panel runs in one of two modes:
 * - demo: fictional fixtures, no sign-in (Vercel previews and the sales demo)
 * - live: Supabase data behind staff sign-in (set both variables below)
 *
 * The public key is the project's publishable (anon) key; it is safe in the browser
 * because row level security decides what each signed-in user can read.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const IS_LIVE = SUPABASE_URL !== "" && SUPABASE_PUBLISHABLE_KEY !== "";

/** Public URL of a file in the clinic-assets bucket (logos). */
export function clinicAssetUrl(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/clinic-assets/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Paths that need a signed-in clinic staff member in live mode. */
export const PANEL_PATH = /^\/(tr|en)\/(patients|invite|brand|content|reports)(\/|$)/;
