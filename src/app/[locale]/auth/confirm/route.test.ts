import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

const { exchange, verify } = vi.hoisted(() => ({
  exchange: vi.fn(),
  verify: vi.fn(),
}));
vi.mock("@/config/server-env", async () => {
  const { getAppOrigins, resolveRequestOrigin } =
    await import("@/config/app-origins");
  return {
    getRequestOrigin: async (headers: Headers, url: string) =>
      resolveRequestOrigin(getAppOrigins(), headers, url),
  };
});
vi.mock("@/infrastructure/supabase/server", () => ({
  createServerSupabase: async () => ({
    auth: { exchangeCodeForSession: exchange, verifyOtp: verify },
  }),
}));

async function callback(
  query: string,
  locale = "fr",
  origin = "http://localhost:3000",
) {
  const response = await GET(
    new NextRequest(`${origin}/${locale}/auth/confirm?${query}`, {
      // NextURL normalizes 127.0.0.1 to localhost; real incoming requests retain
      // their public host in this header.
      headers: { host: new URL(origin).host },
    }),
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
  it("does not grant a session when a code exchange fails", async () => {
    for (const result of [
      { data: { session: null }, error: { code: "unexpected_failure" } },
      { data: { session: null }, error: null },
    ]) {
      exchange.mockResolvedValue(result);
      expect(await callback("code=invalid")).toBe(
        "http://localhost:3000/fr/sign-in?notice=expired",
      );
    }
  });
  it.each([
    "pkce_code_verifier_not_found",
    "bad_code_verifier",
    "flow_state_expired",
    "flow_state_not_found",
  ])(
    "offers password sign-in on %s without claiming that email verification failed",
    async (code) => {
      exchange.mockResolvedValue({ data: { session: null }, error: { code } });
      expect(await callback("code=one-time-code&next=/fr/account")).toBe(
        "http://localhost:3000/fr/sign-in?notice=confirmationSignIn",
      );
      expect(verify).not.toHaveBeenCalled();
    },
  );
  it("requires a fresh recovery request when its browser context is unavailable", async () => {
    exchange.mockResolvedValue({
      data: { session: null },
      error: { code: "pkce_code_verifier_not_found" },
    });
    expect(
      await callback("code=one-time-code&next=/en/reset-password", "en"),
    ).toBe(
      "http://localhost:3000/en/forgot-password?notice=recoveryContextMissing",
    );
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
  it("keeps successful and failed callbacks on each initiating loopback host", async () => {
    for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000"]) {
      expect(await callback("code=one-time-code", "fr", origin)).toBe(
        `${origin}/fr/account`,
      );
      expect(
        await callback("token_hash=hash&type=recovery", "en", origin),
      ).toBe(`${origin}/en/reset-password`);
      expect(await callback("code=x&error=access_denied", "fr", origin)).toBe(
        `${origin}/fr/sign-in?notice=expired`,
      );
    }
  });
  it("rejects untrusted request headers before consuming a code", async () => {
    for (const headers of [
      { host: "attacker.example" },
      { host: "localhost:3000", "x-forwarded-host": "attacker.example" },
      { host: "localhost:3000", origin: "https://attacker.example" },
    ]) {
      const response = await GET(
        new NextRequest(
          "http://localhost:3000/fr/auth/confirm?code=one-time-code",
          { headers },
        ),
        { params: Promise.resolve({ locale: "fr" }) },
      );
      expect(response.status).toBe(403);
      expect(response.headers.get("location")).toBeNull();
    }
    expect(exchange).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
  });
  it("keeps GET redirects on the receiving host even with another approved Origin header", async () => {
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3000/fr/auth/confirm?code=one-time-code",
        {
          headers: { host: "127.0.0.1:3000", origin: "http://localhost:3000" },
        },
      ),
      { params: Promise.resolve({ locale: "fr" }) },
    );
    expect(response.headers.get("location")).toBe(
      "http://127.0.0.1:3000/fr/account",
    );
  });
});
