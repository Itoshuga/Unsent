import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/infrastructure/supabase/database.types";
import type { MutableDraft } from "../../src/domains/stories/model/schema";
import type { PlayerSource } from "../../src/domains/player/model/source";
import type { hostedProject } from "./hosted-project.mjs";
export function publicationFixture(
  client: SupabaseClient<Database>,
  title?: string,
): Promise<MutableDraft>;
export function sourceForFixture(draft: MutableDraft): PlayerSource;
export function removePublicationFixtures(
  stack: ReturnType<typeof hostedProject>,
  ownerIds: readonly string[],
): Promise<void>;
