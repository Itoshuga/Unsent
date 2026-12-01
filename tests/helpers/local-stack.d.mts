import type { SupabaseClient } from "@supabase/supabase-js";

export function localStack(): {
  url: string;
  publicKey: string;
  admin: SupabaseClient;
  client: () => SupabaseClient;
  mailpit: string;
};

export function assertLocalApplication(): void;
