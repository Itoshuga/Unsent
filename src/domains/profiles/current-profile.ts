import "server-only";
import { cache } from "react";
import { createServerSupabase } from "@/infrastructure/supabase/server";

/** Both the page and its header read the same signed-in identity per request. */
export const getAccountProfile = cache(async (userId: string) => {
  const client = await createServerSupabase();
  if (!client) return null;
  const [profile, community] = await Promise.all([
    client
      .from("profiles")
      .select("display_name")
      .eq("user_id", userId)
      .single(),
    client
      .from("community_profiles")
      .select("handle")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (!profile.data) return null;
  return {
    displayName: profile.data.display_name,
    handle: community.data?.handle ?? null,
  };
});
