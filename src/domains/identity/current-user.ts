import "server-only";
import { cache } from "react";
import { createServerSupabase } from "@/infrastructure/supabase/server";

/** Request-scoped lookup shared by the shell and the current page. */
export const getCurrentUser = cache(async () => {
  const client = await createServerSupabase();
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  return error ? null : data.user;
});
