"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale, type Locale } from "@/i18n/locales";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import {
  createStoryRepository,
  storyDatabaseError,
} from "@/infrastructure/supabase/story-repository";
import {
  commandIds,
  intentHash,
  draftContentHash,
} from "@/infrastructure/supabase/story-command-identity";
import { createDraft } from "./model/create";
import { initialPatch } from "./model/patch";
import { commandSchema, type DraftCommand } from "./model/schema";
import { editDraft } from "./application/edit-draft";
import { StoryFault } from "./model/faults";
import {
  deleteStory,
  deleteStoryImage,
  imageDetailsSchema,
} from "@/domains/media/application/private-images";
import type { MutationState } from "./ui/mutation-form";

const text = (form: FormData, key: string) =>
  typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
const separated = (value: string, separator: string) =>
  value
    .split(separator)
    .map((v) => v.trim())
    .filter(Boolean);
async function context(locale: Locale) {
  if (!isLocale(locale)) throw new StoryFault("invalid");
  const client = await createServerSupabase();
  if (!client) throw new StoryFault("unavailable");
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) throw new StoryFault("not_found");
  return { client, user, repository: createStoryRepository(client) };
}
function failure(error: unknown): MutationState {
  return {
    error:
      error instanceof StoryFault
        ? error.code
        : error instanceof z.ZodError
          ? "invalid"
          : "unavailable",
  };
}
export async function createStoryAction(
  locale: Locale,
  storyId: string,
  commandId: string,
  _previous: MutationState,
  form: FormData,
): Promise<MutationState> {
  try {
    const { repository } = await context(locale);
    z.uuid().parse(storyId);
    z.uuid().parse(commandId);
    const input = {
      storyId,
      title: text(form, "title"),
      language: text(form, "language"),
      playerName: text(form, "playerName"),
      chapterTitle: text(form, "chapterTitle"),
      sceneTitle: text(form, "sceneTitle"),
    };
    const hash = intentHash(input);
    if (!(await repository.receipt(commandId, storyId, hash))) {
      const draft = createDraft(input, commandIds(commandId));
      if (!draft.ok) throw new StoryFault("invalid");
      await repository.save({
        storyId,
        commandId,
        expectedRevision: 0,
        patch: initialPatch(draft.value),
        intentHash: hash,
        create: true,
      });
    }
  } catch (error) {
    return failure(error);
  }
  revalidatePath(`/${locale}/stories`);
  return { destination: `/${locale}/stories/${storyId}` };
}

function commandFromForm(
  kind: DraftCommand["type"],
  id: string,
  form: FormData,
): DraftCommand {
  const title = text(form, "title");
  let input: unknown;
  if (kind === "metadata.update")
    input = {
      type: kind,
      metadata: {
        title,
        synopsis: text(form, "synopsis"),
        description: text(form, "description"),
        language: text(form, "language"),
        genres: separated(text(form, "genres"), ","),
        tags: separated(text(form, "tags"), ","),
        ageRating: text(form, "ageRating"),
        contentWarnings: separated(text(form, "contentWarnings"), "\n"),
        ...(text(form, "coverAssetId")
          ? { coverAssetId: text(form, "coverAssetId") }
          : {}),
      },
      entrySceneId: text(form, "entrySceneId") || null,
    };
  else if (kind === "settings.update")
    input = {
      type: kind,
      settings: {
        playerCharacterId: text(form, "playerCharacterId"),
        defaultPacing: text(form, "defaultPacing"),
        themeId: "default",
        enabledApps: form
          .getAll("enabledApps")
          .filter((v): v is string => typeof v === "string"),
      },
    };
  else if (kind === "chapter.create") input = { type: kind, title };
  else if (kind === "scene.create")
    input = { type: kind, chapterId: id, title };
  else if (kind === "scene.update")
    input = { type: kind, id, chapterId: text(form, "chapterId"), title };
  else if (kind === "character.save")
    input = {
      type: kind,
      character: {
        id,
        displayName: text(form, "displayName"),
        biography: text(form, "biography"),
        fictionalPhone: text(form, "fictionalPhone"),
        color: text(form, "color"),
        ...(text(form, "avatarAssetId")
          ? { avatarAssetId: text(form, "avatarAssetId") }
          : {}),
      },
    };
  else if (kind === "conversation.save")
    input = {
      type: kind,
      conversation: {
        id,
        title,
        kind: text(form, "kind"),
        participantIds: form.getAll("participantIds"),
      },
    };
  else if (kind === "variable.save") {
    const type = text(form, "valueType"),
      scope = text(form, "scope").split(":");
    const value = text(form, "initialValue");
    input = {
      type: kind,
      originalKey: id || null,
      variable: {
        id: text(form, "variableId"),
        name: text(form, "name"),
        scope: scope[0],
        ...(scope[0] !== "global" ? { ownerId: scope[1] } : {}),
        type,
        initialValue:
          type === "boolean"
            ? value === "true"
              ? true
              : value === "false"
                ? false
                : value
            : type === "integer" || type === "decimal"
              ? value === ""
                ? ""
                : Number(value)
              : value,
        ...(type === "enum"
          ? { values: separated(text(form, "values"), "\n") }
          : {}),
      },
    };
  } else if (kind === "variable.delete") input = { type: kind, key: id };
  else if (kind === "chapter.move" || kind === "scene.move")
    input = { type: kind, id, direction: text(form, "direction") };
  else if (
    kind === "chapter.rename" ||
    kind === "chapter.duplicate" ||
    kind === "scene.duplicate"
  )
    input = { type: kind, id, title };
  else input = { type: kind, id };
  return commandSchema.parse(input);
}
export async function editStoryAction(
  locale: Locale,
  storyId: string,
  revision: number,
  commandId: string,
  kind: DraftCommand["type"],
  id: string,
  view: string,
  baselineHash: string,
  _previous: MutationState,
  form: FormData,
): Promise<MutationState> {
  try {
    const { repository, client } = await context(locale);
    if (kind.endsWith(".delete") && text(form, "confirm") !== "yes")
      throw new StoryFault("invalid");
    const command = commandFromForm(kind, id, form);
    let expectedRevision = revision;
    if (text(form, "__imageCommand")) {
      if (kind !== "metadata.update" && kind !== "character.save")
        throw new StoryFault("invalid");
      expectedRevision = z.coerce
        .number()
        .int()
        .min(revision)
        .max(Number.MAX_SAFE_INTEGER)
        .parse(form.get("__imageRevision"));
      const uploadCommand = z.uuid().parse(form.get("__imageCommand"));
      const receipt = await client
        .from("story_write_receipts")
        .select("result")
        .eq("command_id", uploadCommand)
        .eq("story_id", storyId)
        .maybeSingle();
      const uploaded = z
        .object({ storyId: z.uuid(), assetId: z.uuid() })
        .safeParse(receipt.data?.result);
      if (
        receipt.error ||
        !uploaded.success ||
        uploaded.data.storyId !== storyId
      )
        throw new StoryFault("invalid");
      const hash = intentHash({ storyId, revision: expectedRevision, command });
      if (!(await repository.receipt(commandId, storyId, hash))) {
        const current = await repository.load(storyId);
        if (
          !current ||
          current.revision !== expectedRevision ||
          !current.assets.some(
            (asset) =>
              asset.id === uploaded.data.assetId && asset.state === "ready",
          ) ||
          draftContentHash(current) !== baselineHash
        )
          throw new StoryFault("conflict");
      }
    }
    await editDraft(
      repository,
      {
        storyId,
        commandId,
        expectedRevision,
        command,
        intentHash: intentHash({
          storyId,
          revision: expectedRevision,
          command,
        }),
      },
      commandIds(commandId),
    );
  } catch (error) {
    return failure(error);
  }
  revalidatePath(`/${locale}/stories`);
  return {
    destination: `/${locale}/stories/${storyId}?view=${encodeURIComponent(view)}&notice=saved&commit=${commandId}`,
  };
}
export async function duplicateStoryAction(
  locale: Locale,
  storyId: string,
  targetId: string,
  revision: number,
  commandId: string,
  _previous: MutationState,
  form: FormData,
): Promise<MutationState> {
  try {
    const { repository } = await context(locale);
    const title = z.string().trim().min(1).max(200).parse(text(form, "title"));
    await repository.duplicate({
      storyId,
      targetId,
      expectedRevision: revision,
      commandId,
      title,
    });
  } catch (error) {
    return failure(error);
  }
  revalidatePath(`/${locale}/stories`);
  return { destination: `/${locale}/stories/${targetId}` };
}
export async function deleteStoryAction(
  locale: Locale,
  storyId: string,
  revision: number,
  commandId: string,
  _previous: MutationState,
  form: FormData,
): Promise<MutationState> {
  try {
    if (text(form, "confirm") !== "yes") throw new StoryFault("invalid");
    const { client, user } = await context(locale);
    await deleteStory(client, user.id, storyId, commandId, revision);
  } catch (error) {
    if (error instanceof StoryFault && error.code === "media_pending") {
      revalidatePath(`/${locale}/stories`);
      return { destination: `/${locale}/stories?notice=cleanup` };
    }
    return failure(error);
  }
  revalidatePath(`/${locale}/stories`);
  return { destination: `/${locale}/stories` };
}
export async function assetAction(
  locale: Locale,
  storyId: string,
  assetId: string,
  revision: number,
  commandId: string,
  remove: boolean,
  _previous: MutationState,
  form: FormData,
): Promise<MutationState> {
  try {
    const { client, user } = await context(locale);
    if (remove) {
      if (text(form, "confirm") !== "yes") throw new StoryFault("invalid");
      await deleteStoryImage(
        client,
        user.id,
        storyId,
        assetId,
        commandId,
        revision,
      );
    } else {
      const details = imageDetailsSchema.parse({
        label: text(form, "label"),
        altText: text(form, "altText"),
        rightsBasis: text(form, "rightsBasis"),
        source: text(form, "source"),
      });
      const result = await client.rpc("update_story_asset", {
        p_story_id: storyId,
        p_asset_id: assetId,
        p_command_id: commandId,
        p_expected_revision: revision,
        p_label: details.label,
        p_alt_text: details.altText,
        p_rights_basis: details.rightsBasis,
        p_source: details.source,
      });
      if (result.error) throw storyDatabaseError(result.error);
    }
  } catch (error) {
    return failure(error);
  }
  revalidatePath(`/${locale}/stories`);
  return {
    destination: `/${locale}/stories/${storyId}?view=settings&media=1&notice=saved&commit=${commandId}`,
  };
}
