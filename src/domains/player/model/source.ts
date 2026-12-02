import { z } from "zod";
import {
  builtinRegistry,
  prepareContent,
  type BlockAddress,
  type Result,
  type Diagnostic,
  type StoryDocument,
} from "@/core";
import { storySchema } from "@/core/story/schema";
import { validateStory } from "@/core/story/validation";
import { diagnostic } from "@/core/shared/diagnostics";
import {
  draftAssetSchema,
  draftCharacterSchema,
  type Draft,
} from "@/domains/stories/model/schema";
export const playerSourceSchema = z.strictObject({
  story: storySchema,
  characters: z.array(draftCharacterSchema),
  assets: z.array(draftAssetSchema),
});
export type PlayerSource = z.infer<typeof playerSourceSchema>;
/** Validate the phone features needed by precisely the scenes being shipped. */
export function phoneAppDiagnostics(
  enabledApps: readonly string[],
  blocks: readonly { readonly type: string }[],
): readonly Diagnostic[] {
  const available = ["messages", "contacts", "notifications", "settings"];
  if (enabledApps.some((id) => !available.includes(id)))
    return [diagnostic("phone.apps_unsupported")];
  if (
    !enabledApps.includes("messages") &&
    blocks.some((b) => b.type.startsWith("message.") || b.type === "choice")
  )
    return [diagnostic("phone.messages_required")];
  return [];
}

/** Only include scenes transitively referenced from the requested start. No invented endings. */
export function sourceFromDraft(
  draft: Draft,
  start?: BlockAddress,
): Result<PlayerSource> {
  const first = draft.chapters
    .flatMap((c) => c.scenes.map((s) => ({ c, s })))
    .find(({ s }) => s.id === draft.entrySceneId);
  const entry =
    start ??
    (first?.s.graph.entryBlockId
      ? {
          chapterId: first.c.id,
          sceneId: first.s.id,
          blockId: first.s.graph.entryBlockId,
        }
      : null);
  if (!entry)
    return { ok: false, diagnostics: [diagnostic("draft.not_playable")] };
  const included = new Set<string>(),
    pending = [entry.sceneId];
  while (pending.length) {
    const id = pending.pop()!;
    if (included.has(id)) continue;
    included.add(id);
    const scene = draft.chapters
      .flatMap((c) => c.scenes)
      .find((s) => s.id === id);
    for (const b of scene?.graph.blocks ?? []) {
      if (b.type !== "scene.transition") continue;
      const config = b.config as { target?: { sceneId?: string } };
      if (config.target?.sceneId) pending.push(config.target.sceneId);
    }
  }
  const chapters = draft.chapters
    .map((c, order) => ({
      ...c,
      order,
      scenes: c.scenes
        .filter((s) => included.has(s.id))
        .map((s) => ({
          ...s,
          graph: {
            ...s.graph,
            entryBlockId:
              s.id === entry.sceneId ? entry.blockId : s.graph.entryBlockId,
          },
        })),
    }))
    .filter((c) => c.scenes.length);
  const unfinished = chapters.flatMap((c) =>
    c.scenes.flatMap((s) =>
      s.graph.blocks
        .filter((b) => b.draft)
        .map((b) =>
          diagnostic("studio.block_incomplete", [], {
            chapterId: c.id,
            sceneId: s.id,
            blockId: b.id,
          }),
        ),
    ),
  );
  if (unfinished.length) return { ok: false, diagnostics: unfinished };
  const appIssues = phoneAppDiagnostics(
    draft.settings.enabledApps,
    chapters.flatMap((c) => c.scenes.flatMap((s) => s.graph.blocks)),
  );
  if (appIssues.length) return { ok: false, diagnostics: appIssues };
  const validated = validateStory(
    {
      formatVersion: "1.0.0",
      storyId: draft.storyId,
      draftRevision: draft.revision,
      metadata: draft.metadata,
      settings: draft.settings,
      characters: draft.characters.map(
        ({ id, displayName, avatarAssetId }) => ({
          id,
          displayName,
          ...(avatarAssetId ? { avatarAssetId } : {}),
        }),
      ),
      conversations: draft.conversations,
      variables: draft.variables.filter(
        (v) => v.scope !== "scene" || included.has(v.ownerId!),
      ),
      assets: draft.assets
        .filter((a) => a.state === "ready")
        .map(({ id, mimeType, label }) => ({ id, mimeType, label })),
      entryPoint: entry,
      chapters,
    },
    builtinRegistry,
  );
  if (!validated.ok) return validated;
  return {
    ok: true,
    value: playerSourceSchema.parse({
      story: validated.value.story,
      characters: draft.characters,
      assets: draft.assets.filter((a) => a.state === "ready"),
    }),
  };
}
export function preparePlayer(source: PlayerSource, releaseId: string) {
  return prepareContent(
    source.story as StoryDocument,
    releaseId,
    builtinRegistry,
  );
}
