import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicSupabaseConfig } from "./public-env";
afterEach(() => vi.unstubAllEnvs());
describe("hosted project configuration", () => {
  it("refuses an old local backend or another project", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable");
    for (const url of ["http://127.0.0.1:55321", "https://other.supabase.co"]) {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
      expect(() => getPublicSupabaseConfig()).toThrow();
    }
  });
  it("accepts only the designated hosted project", () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_URL",
      "https://iwuzsagrzmyxnpcsapzt.supabase.co",
    );
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable");
    expect(getPublicSupabaseConfig()?.url).toBe(
      "https://iwuzsagrzmyxnpcsapzt.supabase.co",
    );
  });
});
