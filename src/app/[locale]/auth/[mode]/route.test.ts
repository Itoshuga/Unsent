import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/domains/identity/application/authenticate", () => ({
  authenticate: vi.fn(),
}));
import { authenticate } from "@/domains/identity/application/authenticate";
import { POST } from "./route";
function request(origin: string, body = '{"email":"invalid"}') {
  return new Request(origin + "/fr/auth/sign-in", {
    method: "POST",
    headers: {
      host: new URL(origin).host,
      origin,
      "content-type": "application/json",
    },
    body,
  });
}
beforeEach(() => {
  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.stubEnv("APP_ALLOWED_ORIGINS", "");
  vi.mocked(authenticate).mockResolvedValue({
    status: "error",
    error: "invalid_email",
    field: "email",
  });
});
afterEach(() => vi.unstubAllEnvs());
describe("bounded authentication HTTP endpoint", () => {
  it.each(["http://localhost:3000", "http://127.0.0.1:3000"])(
    "accepts the approved browser origin %s",
    async (origin) => {
      const response = await POST(request(origin), {
        params: Promise.resolve({ locale: "fr", mode: "sign-in" }),
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ error: "invalid_email" });
      expect(response.headers.get("cache-control")).toContain("no-store");
    },
  );
  it("rejects an external origin before authenticating", async () => {
    const req = request("http://localhost:3000");
    req.headers.set("origin", "https://attacker.example");
    expect(
      (
        await POST(req, {
          params: Promise.resolve({ locale: "fr", mode: "sign-in" }),
        })
      ).status,
    ).toBe(403);
    expect(authenticate).not.toHaveBeenCalled();
  });
  it("bounds the request before authenticating", async () => {
    expect(
      (
        await POST(
          request(
            "http://localhost:3000",
            JSON.stringify({ email: "x".repeat(5000) }),
          ),
          { params: Promise.resolve({ locale: "fr", mode: "sign-in" }) },
        )
      ).status,
    ).toBe(413);
    expect(authenticate).not.toHaveBeenCalled();
  });
});
