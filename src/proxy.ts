import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSafeNextPath } from "@/lib/navigation";
import { getSupabaseEnv } from "@/lib/supabase/env";

const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/api/wallet"];
const AUTH_PAGES = ["/login", "/signup"];

// Refreshes the Supabase session cookie and does optimistic redirects.
// Role checks live in the pages and in RLS, not here.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Supabase only passes these on the first cookie write, so keep them across response rebuilds.
  const cacheHeaders: Record<string, string> = {};
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Keeps shared caches from storing a response that carries refreshed session cookies.
        Object.assign(cacheHeaders, headers);
        for (const [name, value] of Object.entries(cacheHeaders)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const redirectTo = (path: string) => {
    const target = request.nextUrl.clone();
    target.pathname = path;
    target.search = "";
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    for (const [name, value] of Object.entries(cacheHeaders)) {
      redirect.headers.set(name, value);
    }
    return redirect;
  };

  if (!user && PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return redirectTo("/login");
  }
  if (user && AUTH_PAGES.includes(pathname)) {
    return redirectTo(getSafeNextPath(request.nextUrl.searchParams.get("next")));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
