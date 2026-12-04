import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { hasLocale } from "@/lib/i18n";
import { IS_LIVE } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Where the sign-in email's link lands. Supabase sends either a one-time `code`
 * (PKCE, opened in the same browser that asked for it) or a `token_hash` (custom
 * email templates). Either way the session cookie is set here, then the panel opens.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const langParam = url.searchParams.get("lang") ?? "";
  const lang = hasLocale(langParam) ? langParam : "tr";
  const fail = NextResponse.redirect(new URL(`/${lang}/login?error=link`, request.url));
  if (!IS_LIVE) return fail;

  const supabase = await supabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing_code") };
  if (error) return fail;
  return NextResponse.redirect(new URL(`/${lang}/patients`, request.url));
}
