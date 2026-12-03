import type { SupabaseClient } from "@supabase/supabase-js";
import type { hostedProject } from "./hosted-project.mjs";
import type { MutableDraft } from "../../src/domains/stories/model/schema";
import type { Database } from "../../src/infrastructure/supabase/database.types";
export function enrollFixture(
  stack: ReturnType<typeof hostedProject>,
  id: string,
): Promise<void>;
export function communityRelease(
  stack: ReturnType<typeof hostedProject>,
  client: SupabaseClient<Database>,
  owner: string,
  options?: {
    title?: string;
  },
): Promise<{ draft: MutableDraft; releaseId: string }>;
