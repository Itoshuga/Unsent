"use server";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import {
  editorPlacementSchema,
  type StudioPreferencesState,
} from "./model/studio-preferences";
export async function saveStudioPreferences(
  _previous: StudioPreferencesState,
  form: FormData,
): Promise<StudioPreferencesState> {
  const parsed = editorPlacementSchema.safeParse(form.get("editorPlacement"));
  if (!parsed.success) return { status: "invalid" };
  const client = await createServerSupabase();
  if (!client) return { status: "unavailable" };
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) return { status: "unavailable" };
  // Supabase merges this scalar metadata key; other account metadata is retained.
  const saved = await client.auth.updateUser({
    data: { studio_editor_placement: parsed.data },
  });
  if (
    saved.error ||
    saved.data.user?.user_metadata.studio_editor_placement !== parsed.data
  )
    return { status: "unavailable" };
  revalidatePath("/", "layout");
  return { status: "saved", value: parsed.data };
}
