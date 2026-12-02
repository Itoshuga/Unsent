import type { SupabaseClient } from "@supabase/supabase-js";
export function preparePlayerFixture(
  client: SupabaseClient,
  storyId: string,
): Promise<{
  storyId: string;
  chapterId: string;
  sceneId: string;
  revision: number;
}>;
