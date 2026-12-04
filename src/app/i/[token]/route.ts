import { NextResponse, type NextRequest } from "next/server";
import { languageFromAcceptLanguage } from "@/lib/i18n/negotiate";

/**
 * Invite link a clinic sends: /i/<token>. With GRAFT installed, iOS opens the app
 * through universal links before this runs; otherwise the visitor lands on a page
 * that explains how to install it.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/i/[token]">) {
  const { token } = await ctx.params;
  const lang = languageFromAcceptLanguage(request.headers.get("accept-language"));
  const safe = /^[a-f0-9]{64}$/.test(token) ? token : "invalid";
  return NextResponse.redirect(new URL(`/${lang}/i/${safe}`, request.url), 302);
}
