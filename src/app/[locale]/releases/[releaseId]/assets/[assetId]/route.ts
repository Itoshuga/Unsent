import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { member, publicationAdmin } from "@/domains/publication/server/access";
import { loadRelease } from "@/domains/publication/server/repository";
export async function GET(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ locale: string; releaseId: string; assetId: string }>;
  },
) {
  try {
    const { locale, releaseId, assetId } = await params,
      variant = new URL(request.url).searchParams.get("variant");
    if (
      !isLocale(locale) ||
      !z.uuid().safeParse(releaseId).success ||
      !z.uuid().safeParse(assetId).success ||
      ![null, "image", "thumbnail"].includes(variant)
    )
      return new Response(null, { status: 404 });
    const { client } = await member(),
      release = await loadRelease(client, releaseId);
    if (!release.source.assets.some((a) => a.id === assetId))
      return new Response(null, { status: 404 });
    const admin = publicationAdmin(),
      { data, error } = await admin
        .from("media_objects")
        .select("storage_path,thumbnail_path")
        .eq("id", assetId)
        .eq("state", "ready")
        .maybeSingle();
    if (error || !data || !data.storage_path || !data.thumbnail_path)
      return new Response(null, { status: 404 });
    const file = await admin.storage
      .from("story-images")
      .download(variant === "image" ? data.storage_path : data.thumbnail_path);
    if (file.error) return new Response(null, { status: 503 });
    return new Response(file.data, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        Vary: "Cookie",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
