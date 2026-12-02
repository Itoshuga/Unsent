import { z } from "zod";
export const editorPlacementSchema = z.enum(["inline", "sidebar", "dialog"]);
export type EditorPlacement = z.infer<typeof editorPlacementSchema>;
/** A user-editable display preference; never used for authorization. */
export function readEditorPlacement(metadata: unknown): EditorPlacement {
  const parsed = z
    .object({ studio_editor_placement: editorPlacementSchema.optional() })
    .safeParse(metadata);
  return parsed.success
    ? (parsed.data.studio_editor_placement ?? "inline")
    : "inline";
}
export interface StudioPreferencesState {
  status?: "saved" | "invalid" | "unavailable";
  value?: EditorPlacement;
}
