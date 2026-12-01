import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { localeFromPath } from "@/i18n/locales";
import { getAppOrigins, resolveRequestOrigin } from "@/config/app-origins";

export async function proxy(request: NextRequest) {
  let origin: string;
  try {
    origin = resolveRequestOrigin(
      getAppOrigins(process.env),
      request.headers,
      request.url,
    );
  } catch {
    return NextResponse.json(
      { error: "untrusted_origin" },
      {
        status: 403,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
  const locale = localeFromPath(request.nextUrl.pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-unsent-locale", locale);
  requestHeaders.set(
    "x-unsent-studio",
    /^\/(fr|en)\/stories\/[^/]+\/studio\/[^/]+\/?$/.test(
      request.nextUrl.pathname,
    )
      ? "1"
      : "0",
  );
  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const config = getPublicSupabaseConfig();
  // The callback must exchange its one-time code before refreshing any previous
  // session. SDK cleanup of an invalid old session also deletes PKCE verifiers.
  const isAuthCallback = /^\/(fr|en)\/auth\/confirm\/?$/.test(
    request.nextUrl.pathname,
  );
  if (
    config &&
    !isAuthCallback &&
    request.cookies.getAll().some(({ name }) => name.startsWith("sb-"))
  ) {
    const client = createServerClient(config.url, config.key, {
      cookieOptions: {
        httpOnly: true,
        secure: new URL(origin).protocol === "https:",
        sameSite: "lax",
        path: "/",
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, cacheHeaders) {
          cookies.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookies.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(cacheHeaders).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    });
    await client.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  if (/^\/(fr|en)(\/|$)/.test(request.nextUrl.pathname)) {
    response.cookies.set("unsent-locale", locale, {
      path: "/",
      sameSite: "lax",
      maxAge: 31_536_000,
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
