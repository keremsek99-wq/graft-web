import { NextResponse, type NextRequest } from "next/server";
import { languageFromAcceptLanguage } from "@/lib/i18n/negotiate";

/** Short referral link a patient shares: /r/<code> → the landing page in the visitor's language. */
export async function GET(request: NextRequest, ctx: RouteContext<"/r/[code]">) {
  const { code } = await ctx.params;
  const lang = languageFromAcceptLanguage(request.headers.get("accept-language"));
  const safe = /^[a-z0-9]{8}$/i.test(code) ? code.toLowerCase() : "invalid";
  return NextResponse.redirect(new URL(`/${lang}/r/${safe}`, request.url), 302);
}
