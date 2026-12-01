import { z } from "zod";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { isLocale } from "@/i18n/locales";

export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ locale: string; storyId: string; assetId: string }> },
) {
  const { locale, storyId, assetId } = await params;
  const variant = new URL(request.url).searchParams.get("variant");
  if (
    !isLocale(locale) ||
    !z.uuid().safeParse(storyId).success ||
    !z.uuid().safeParse(assetId).success ||
    !["image", "thumbnail", null].includes(variant)
  )
    return new Response(null, { status: 404 });
  const client = await createServerSupabase();
  if (!client) return new Response(null, { status: 503 });
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return new Response(null, { status: 401 });
  const link = await client
    .from("story_assets")
    .select("asset_id")
    .eq("story_id", storyId)
    .eq("asset_id", assetId)
    .eq("state", "ready")
    .maybeSingle();
  const story = await client
    .from("stories")
    .select("id")
    .eq("id", storyId)
    .eq("state", "active")
    .maybeSingle();
  if (!link.data || !story.data) return new Response(null, { status: 404 });
  const object = await client
    .from("media_objects")
    .select("storage_path,thumbnail_path")
    .eq("id", assetId)
    .eq("state", "ready")
    .maybeSingle();
  if (!object.data) return new Response(null, { status: 404 });
  if (!object.data.storage_path || !object.data.thumbnail_path)
    return new Response(null, { status: 503 });
  const file = await client.storage
    .from("story-images")
    .download(
      variant === "image"
        ? object.data.storage_path
        : object.data.thumbnail_path,
    );
  if (file.error) return new Response(null, { status: 503 });
  return new Response(file.data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
