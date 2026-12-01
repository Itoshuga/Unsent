import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { signUp, resetPasswordForEmail } = vi.hoisted(() => ({
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}));
vi.mock("@/config/server-env", () => ({
  getRequestOrigin: async () => "http://127.0.0.1:3000",
}));
vi.mock("@/infrastructure/supabase/server", () => ({
  createServerSupabase: async () => ({
    auth: { signUp, resetPasswordForEmail },
  }),
}));
import { authenticate } from "./authenticate";
beforeEach(() => {
  signUp.mockResolvedValue({ error: null });
  resetPasswordForEmail.mockResolvedValue({ error: null });
});
afterEach(() => vi.clearAllMocks());
describe("email return origin", () => {
  it("keeps the initiating origin for sign-up links", async () => {
    const form = new FormData();
    form.set("email", "reader@example.test");
    form.set("password", "A-valid-password-for-test");
    form.set("displayName", "Reader");
    await expect(authenticate("sign-up", "fr", form)).resolves.toMatchObject({
      status: "success",
      message: "checkEmail",
    });
    expect(signUp.mock.calls[0]?.[0].options.emailRedirectTo).toBe(
      "http://127.0.0.1:3000/fr/auth/confirm?next=%2Ffr%2Faccount",
    );
  });
  it("keeps the initiating origin for recovery links", async () => {
    const form = new FormData();
    form.set("email", "reader@example.test");
    await authenticate("forgot-password", "en", form);
    expect(resetPasswordForEmail.mock.calls[0]?.[1].redirectTo).toBe(
      "http://127.0.0.1:3000/en/auth/confirm?next=%2Fen%2Freset-password",
    );
  });
});
