import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

const { exchange, verify } = vi.hoisted(() => ({
  exchange: vi.fn(),
  verify: vi.fn(),
}));
vi.mock("@/config/server-env", () => ({
  getAppOrigin: () => "http://localhost:3000",
}));
vi.mock("@/infrastructure/supabase/server", () => ({
  createServerSupabase: async () => ({
    auth: { exchangeCodeForSession: exchange, verifyOtp: verify },
  }),
}));

async function callback(query: string, locale = "fr") {
  const response = await GET(
    new NextRequest(`http://localhost:3000/${locale}/auth/confirm?${query}`),
    { params: Promise.resolve({ locale }) },
  );
  return response.headers.get("location");
}
beforeEach(() => {
  vi.resetAllMocks();
  exchange.mockResolvedValue({
    data: { session: {} },
    error: null,
  });
  verify.mockResolvedValue({ error: null });
});

describe("Supabase email callback", () => {
  it("exchanges standard email codes and ignores URL-supplied redirect targets", async () => {
    expect(
      await callback(
        "code=one-time-code&next=https://attacker.example/&type=recovery",
      ),
    ).toBe("http://localhost:3000/fr/account");
    expect(exchange).toHaveBeenCalledWith("one-time-code");
    expect(verify).not.toHaveBeenCalled();
  });
  it("allows the fixed password recovery destination after a verified exchange", async () => {
    expect(
      await callback("code=recovery-code&next=/en/reset-password", "en"),
    ).toBe("http://localhost:3000/en/reset-password");
    expect(
      await callback("code=other-code&next=//attacker.example/reset-password"),
    ).toBe("http://localhost:3000/fr/account");
  });
  it("rejects expired codes or a missing verifier/session", async () => {
    for (const result of [
      { data: { session: null }, error: { code: "flow_state_expired" } },
      { data: { session: null }, error: null },
    ]) {
      exchange.mockResolvedValue(result);
      expect(await callback("code=invalid")).toBe(
        "http://localhost:3000/fr/sign-in?notice=expired",
      );
    }
  });
  it("retains custom token hash support without accepting arbitrary destinations", async () => {
    expect(
      await callback(
        "token_hash=hash&type=recovery&next=https://attacker.example/",
      ),
    ).toBe("http://localhost:3000/fr/reset-password");
    expect(verify).toHaveBeenCalledWith({
      token_hash: "hash",
      type: "recovery",
    });
    expect(exchange).not.toHaveBeenCalled();
  });
  it("rejects ambiguous, oversized, malformed and error callbacks before consuming a token", async () => {
    for (const query of [
      "",
      "token_hash=hash&type=invite",
      "code=a&token_hash=b&type=signup",
      "code=a&error=access_denied",
      `code=${"x".repeat(2049)}`,
    ])
      expect(await callback(query)).toBe(
        "http://localhost:3000/fr/sign-in?notice=expired",
      );
    expect(exchange).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
  });
});
