"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/infrastructure/supabase/server";
import { displayNameSchema, type ProfileFormState } from "./model/profile";

export async function updateProfile(
  _previous: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  const parsed = displayNameSchema.safeParse(form.get("displayName"));
  if (!parsed.success) return { status: "error", error: "invalid_name" };
  const client = await createServerSupabase();
  if (!client) return { status: "error", error: "unavailable" };
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (!user || error) return { status: "error", error: "invalid_session" };
  const { error: updateError } = await client
    .from("profiles")
    .update({ display_name: parsed.data })
    .eq("user_id", user.id)
    .select("user_id")
    .single();
  if (updateError) return { status: "error", error: "save_failed" };
  revalidatePath("/", "layout");
  return { status: "success", displayName: parsed.data };
}
