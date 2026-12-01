import { NextResponse, type NextRequest } from "next/server";
import { getRequestOrigin } from "@/config/server-env";
import { isLocale } from "@/i18n/locales";
import { authDestination } from "@/domains/identity/model/auth";
import { createServerSupabase } from "@/infrastructure/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  if (!isLocale(locale)) return new NextResponse(null, { status: 404 });
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const code = request.nextUrl.searchParams.get("code");
  const type = request.nextUrl.searchParams.get("type");
  let origin: string;
  try {
    // Validate any supplied Origin, then keep GET navigation on the host that
    // receives the callback: its PKCE/session cookies belong to that host.
    await getRequestOrigin(request.headers, request.url);
    const navigationHeaders = new Headers(request.headers);
    navigationHeaders.delete("origin");
    origin = await getRequestOrigin(navigationHeaders, request.url);
  } catch {
    return NextResponse.json({ error: "untrusted_origin" }, { status: 403 });
  }
  const failure = () =>
    NextResponse.redirect(new URL(`/${locale}/sign-in?notice=expired`, origin));
  if (request.nextUrl.searchParams.has("error") || (code && tokenHash))
    return failure();
  if (code) {
    if (code.length > 2048) return failure();
    const client = await createServerSupabase();
    if (!client) return failure();
    // Standard Supabase emails return a PKCE code. The verifier is an HTTP-only
    // cookie from the initiating browser. Only two fixed internal destinations
    // are allowed; arbitrary `next` URLs (including external URLs) are ignored.
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    const flow =
      request.nextUrl.searchParams.get("next") ===
      authDestination(locale, "recovery")
        ? "recovery"
        : "signup";
    if (error || !data.session) {
      // Email verification happens at Supabase before this code exchange. A
      // missing browser verifier or an already-used code is not proof that the
      // email confirmation failed. Password sign-in still checks confirmation
      // and identity at Supabase; this fallback never establishes a session.
      const contextErrors = new Set([
        "pkce_code_verifier_not_found",
        "bad_code_verifier",
        "flow_state_expired",
        "flow_state_not_found",
      ]);
      if (error?.code && contextErrors.has(error.code)) {
        const path =
          flow === "signup"
            ? `/${locale}/sign-in?notice=confirmationSignIn`
            : `/${locale}/forgot-password?notice=recoveryContextMissing`;
        return NextResponse.redirect(new URL(path, origin));
      }
      return failure();
    }
    return NextResponse.redirect(
      new URL(authDestination(locale, flow), origin),
    );
  }
  if (
    !tokenHash ||
    tokenHash.length > 512 ||
    (type !== "signup" && type !== "recovery")
  )
    return failure();
  const client = await createServerSupabase();
  if (!client) return failure();
  const { error } = await client.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });
  if (error) return failure();
  // Custom token_hash emails remain supported for a future SMTP provider.
  return NextResponse.redirect(new URL(authDestination(locale, type), origin));
}
