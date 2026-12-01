import { z } from "zod";

const schema = z.object({
  url: z.literal("https://iwuzsagrzmyxnpcsapzt.supabase.co"),
  key: z.string().min(1),
});
export function getPublicSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return null;
  return schema.parse({ url, key });
}
