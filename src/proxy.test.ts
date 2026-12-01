import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

vi.mock("@/config/public-env", () => ({
  getPublicSupabaseConfig: () => ({
    url: "https://iwuzsagrzmyxnpcsapzt.supabase.co",
    key: "sb_publishable_contract_check",
  }),
}));
const sessionName = "sb-iwuzsagrzmyxnpcsapzt-auth-token";
const verifierName = `${sessionName}-code-verifier`;
const encode = (value: unknown) =>
  `base64-${Buffer.from(JSON.stringify(value)).toString("base64url")}`;

describe("auth callback cookie boundary", () => {
  it("preserves a pending verifier even when an old session cookie is invalid", async () => {
    const verifier = encode("synthetic-pending-verifier");
    const request = new NextRequest(
      "http://localhost:3000/fr/auth/confirm?code=synthetic-code",
      {
        headers: {
          cookie: `${sessionName}=${encode({ stale: true })}; ${verifierName}=${verifier}`,
        },
      },
    );
    const response = await proxy(request);
    expect(request.cookies.get(verifierName)?.value).toBe(verifier);
    expect(response.cookies.get(verifierName)).toBeUndefined();
  });
  it("keeps normal session cleanup outside the callback", async () => {
    const request = new NextRequest("http://localhost:3000/fr/account", {
      headers: { cookie: `${sessionName}=${encode({ stale: true })}` },
    });
    const response = await proxy(request);
    expect(response.cookies.get(sessionName)?.value).toBe("");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
