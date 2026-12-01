import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { getRequestOrigin } from "@/config/server-env";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { createStoryRepository } from "@/infrastructure/supabase/story-repository";
import {
  imageDetailsSchema,
  uploadStoryImage,
} from "@/domains/media/application/private-images";
import { StoryFault } from "@/domains/stories/model/faults";
import { ImageProcessingError } from "@/domains/media/processing/images";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ locale: string; storyId: string }> },
) {
  const { locale, storyId } = await params;
  if (!isLocale(locale) || !z.uuid().safeParse(storyId).success)
    return Response.json({ error: "invalid" }, { status: 400 });
  try {
    if (
      request.headers.get("origin") !==
      (await getRequestOrigin(request.headers, request.url))
    )
      return Response.json({ error: "invalid" }, { status: 403 });
  } catch {
    return Response.json({ error: "invalid" }, { status: 403 });
  }
  const client = await createServerSupabase();
  if (!client) return Response.json({ error: "unavailable" }, { status: 503 });
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error)
    return Response.json({ error: "not_found" }, { status: 401 });
  try {
    if (!(await createStoryRepository(client).load(storyId)))
      throw new StoryFault("not_found");
    const reader = request.body?.getReader();
    if (!reader) throw new StoryFault("invalid");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 10 * 1024 * 1024 + 64 * 1024) {
        await reader.cancel();
        throw new StoryFault("limit");
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const form = await new Response(bytes, {
      headers: { "Content-Type": request.headers.get("content-type") || "" },
    }).formData();
    const details = imageDetailsSchema.parse({
      label: form.get("label"),
      altText: form.get("altText"),
      rightsBasis: form.get("rightsBasis"),
      source: form.get("source") || "",
    });
    const commandId = z.uuid().parse(form.get("commandId"));
    const revision = z.coerce
      .number()
      .int()
      .nonnegative()
      .parse(form.get("revision"));
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024)
      throw new StoryFault("invalid");
    await uploadStoryImage(
      user.id,
      storyId,
      commandId,
      revision,
      details,
      file,
    );
    return Response.json({ ok: true });
  } catch (error) {
    const code =
      error instanceof StoryFault
        ? error.code
        : error instanceof ImageProcessingError
          ? "invalid"
          : "invalid";
    return Response.json(
      { error: code },
      {
        status: code === "conflict" ? 409 : code === "unavailable" ? 503 : 400,
      },
    );
  }
}
