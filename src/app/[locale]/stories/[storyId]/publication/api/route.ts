import { z } from "zod";
import { isLocale } from "@/i18n/locales";
import { publish } from "@/domains/publication/server/publish";
import {
  failure,
  readBody,
  reply,
  member,
  publicationAdmin,
} from "@/domains/publication/server/access";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ locale: string; storyId: string }> },
) {
  try {
    const { locale, storyId } = await params;
    if (!isLocale(locale) || !z.uuid().safeParse(storyId).success)
      throw Error("invalid");
    return reply(await publish(storyId, await readBody(request)));
  } catch (error) {
    if (error instanceof z.ZodError) return reply({ error: "invalid" }, 400);
    return failure(error);
  }
}
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ locale: string; storyId: string }> },
) {
  try {
    const { locale, storyId } = await params;
    if (!isLocale(locale)) throw Error("invalid");
    const body = z
      .strictObject({
        id: z.uuid(),
        visibility: z.enum(["private", "unlisted", "withdrawn"]),
      })
      .parse(await readBody(request));
    const { user } = await member();
    const { data, error } = await publicationAdmin()
      .from("story_releases")
      .update({ visibility: body.visibility })
      .eq("id", body.id)
      .eq("story_id", storyId)
      .eq("owner_id", user.id)
      .neq("visibility", "blocked")
      .select("id")
      .maybeSingle();
    if (error || !data) throw Error("not_found");
    return reply({ id: data.id });
  } catch (error) {
    return failure(error);
  }
}
