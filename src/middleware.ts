import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { IS_LIVE, PANEL_PATH, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Edge middleware rather than Next 16's Node.js proxy.ts: the Cloudflare Workers adapter
 * (OpenNext) supports edge middleware, while its Node.js middleware support is experimental.
 *
 * Live mode only: keeps the staff session fresh and sends signed-out visitors of
 * panel pages to the sign-in page. Real authorization stays in the database (RLS)
 * and in each server action; this is the first gate, not the only one.
 */
export async function middleware(request: NextRequest) {
  if (!IS_LIVE) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const panel = PANEL_PATH.exec(request.nextUrl.pathname);
  if (panel && !data?.claims) {
    const login = request.nextUrl.clone();
    login.pathname = `/${panel[1]}/login`;
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/|icon.svg|favicon.ico).*)"],
};
