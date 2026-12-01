import { NextResponse, type NextRequest } from "next/server";
import { getAppOrigin } from "@/config/server-env";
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
  const type = request.nextUrl.searchParams.get("type");
  const origin = getAppOrigin();
  const failure = () =>
    NextResponse.redirect(new URL(`/${locale}/sign-in?notice=expired`, origin));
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
  // The destination is derived from the verified flow, never a user-supplied URL.
  return NextResponse.redirect(new URL(authDestination(locale, type), origin));
}
