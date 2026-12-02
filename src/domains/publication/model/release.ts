import { z } from "zod";
import {
  builtinRegistry,
  validateStory,
  type Diagnostic,
  type BlockAddress,
} from "@/core";
import { addressSchema } from "@/core/story/identifiers";
import { canonicalJson } from "@/core/shared/json";
import { diagnostic } from "@/core/shared/diagnostics";
import {
  playerSourceSchema,
  sourceFromDraft,
  phoneAppDiagnostics,
  type PlayerSource,
} from "@/domains/player/model/source";
import type { Draft } from "@/domains/stories/model/schema";
export const continuationsSchema = z.record(
  z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/),
  addressSchema,
);
export const releaseSchema = z.object({
  id: z.uuid(),
  story_id: z.uuid(),
  owner_id: z.uuid(),
  number: z.number().int().positive(),
  draft_revision: z.number().int().nonnegative(),
  content_hash: z.string().regex(/^[0-9a-f]{64}$/),
  source: playerSourceSchema,
  continuations: continuationsSchema,
  visibility: z.enum(["private", "unlisted", "withdrawn", "blocked"]),
  created_at: z.iso.datetime({ offset: true }),
});
export type Release = z.infer<typeof releaseSchema>;
export function publicationSource(
  draft: Draft,
  selected: readonly string[],
  continuationEntries: readonly BlockAddress[] = [],
): { source: PlayerSource | null; diagnostics: readonly Diagnostic[] } {
  const issues: Diagnostic[] = [];
  if (draft.metadata.ageRating === "unrated")
    issues.push(diagnostic("publication.age_required"));
  if (!draft.metadata.synopsis.trim())
    issues.push(diagnostic("publication.synopsis_required"));
  const chapters = draft.chapters.filter((c) => selected.includes(c.id));
  if (
    !chapters.length ||
    new Set(selected).size !== selected.length ||
    chapters.length !== selected.length
  )
    issues.push(diagnostic("publication.chapters_required"));
  for (const c of chapters) {
    if (!c.scenes.length)
      issues.push(diagnostic("publication.empty_chapter", [c.id]));
    for (const s of c.scenes) {
      if (!s.graph.entryBlockId)
        issues.push(diagnostic("publication.scene_entry_required", [s.id]));
      for (const b of s.graph.blocks)
        if (b.draft)
          issues.push(
            diagnostic("studio.block_incomplete", [], {
              chapterId: c.id,
              sceneId: s.id,
              blockId: b.id,
            }),
          );
    }
  }
  issues.push(
    ...phoneAppDiagnostics(
      draft.settings.enabledApps,
      chapters.flatMap((c) => c.scenes.flatMap((s) => s.graph.blocks)),
    ),
  );
  for (const address of continuationEntries) {
    const scene = chapters
      .find((c) => c.id === address.chapterId)
      ?.scenes.find((s) => s.id === address.sceneId);
    if (!scene?.graph.blocks.some((block) => block.id === address.blockId))
      issues.push(diagnostic("content.address_missing", [], address));
  }
  if (issues.length) return { source: null, diagnostics: issues };
  const base = sourceFromDraft(draft, undefined, chapters);
  if (!base.ok) return { source: null, diagnostics: base.diagnostics };
  const sceneIds = new Set(chapters.flatMap((c) => c.scenes.map((s) => s.id)));
  const result = validateStory(
    {
      ...base.value.story,
      chapters: chapters.map((c, order) => ({
        ...c,
        order,
        scenes: c.scenes.map((s) => ({
          ...s,
          graph: {
            ...s.graph,
            blocks: s.graph.blocks.map((b) => {
              const { draft: unfinished, ...block } = b;
              void unfinished;
              return block;
            }),
          },
        })),
      })),
      variables: draft.variables.filter(
        (v) => v.scope !== "scene" || sceneIds.has(v.ownerId!),
      ),
    },
    builtinRegistry,
    continuationEntries,
  );
  if (!result.ok) return { source: null, diagnostics: result.diagnostics };
  const source = playerSourceSchema.parse({
    ...base.value,
    story: result.value.story,
  });
  return { source, diagnostics: result.value.diagnostics };
}
export function additiveCompatibility(
  old: PlayerSource,
  next: PlayerSource,
): boolean {
  const a = old.story,
    b = next.story;
  if (
    a.storyId !== b.storyId ||
    canonicalJson(a.settings) !== canonicalJson(b.settings) ||
    canonicalJson(a.entryPoint) !== canonicalJson(b.entryPoint)
  )
    return false;
  const preserves = (
    before: readonly { id: string }[],
    after: readonly { id: string }[],
  ) =>
    before.every((item) =>
      after.some(
        (n) => n.id === item.id && canonicalJson(n) === canonicalJson(item),
      ),
    );
  return (
    preserves(a.chapters, b.chapters) &&
    preserves(old.characters, next.characters) &&
    preserves(a.conversations, b.conversations) &&
    preserves(old.assets, next.assets) &&
    a.variables.every((v) =>
      b.variables.some((n) => canonicalJson(v) === canonicalJson(n)),
    )
  );
}
