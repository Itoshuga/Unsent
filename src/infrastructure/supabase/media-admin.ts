import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "@/config/public-env";
import { StoryFault } from "@/domains/stories/model/faults";
import type { Database } from "./database.types";

/** Privileged client restricted to validated image processing and cleanup. */
export function createMediaAdmin() {
  const config = getPublicSupabaseConfig();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!config || !key) throw new StoryFault("unavailable");
  return createClient<Database>(config.url, key, {
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: init?.signal
            ? AbortSignal.any([init.signal, AbortSignal.timeout(20_000)])
            : AbortSignal.timeout(20_000),
        }),
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
