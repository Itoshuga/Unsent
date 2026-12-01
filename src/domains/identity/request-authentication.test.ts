import { afterEach, describe, expect, it, vi } from "vitest";
import { requestAuthentication } from "./request-authentication";
function form() {
  const data = new FormData();
  data.set("email", "reader@example.test");
  data.set("password", "NeverEchoThisPassword");
  return data;
}
afterEach(() => vi.unstubAllGlobals());
describe("authentication transport recovery", () => {
  it.each([{ status: "error" }, { status: "success" }, { status: "idle" }])(
    "rejects an incomplete server state %j",
    async (state) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(state)));
      expect((await requestAuthentication("sign-in", "fr", form())).error).toBe(
        "unavailable",
      );
    },
  );
  it("turns an HTML server failure into a recoverable state without leaking the password", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html>gateway error</html>", {
          status: 502,
          headers: { "content-type": "text/html" },
        }),
      ),
    );
    const result = await requestAuthentication("sign-in", "fr", form());
    expect(result).toMatchObject({
      status: "error",
      error: "unavailable",
      email: "reader@example.test",
    });
    expect(JSON.stringify(result)).not.toContain("NeverEcho");
  });
  it("handles an interrupted request and preserves the email", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("network failed")),
    );
    await expect(
      requestAuthentication("sign-in", "en", form()),
    ).resolves.toMatchObject({
      error: "unavailable",
      email: "reader@example.test",
    });
  });
  it("accepts a verified internal destination and rejects an arbitrary redirect", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ status: "success", destination: "/fr/account" }),
      )
      .mockResolvedValueOnce(
        Response.json({
          status: "success",
          destination: "https://attacker.example/",
        }),
      );
    vi.stubGlobal("fetch", fetcher);
    expect(
      (await requestAuthentication("sign-in", "fr", form())).destination,
    ).toBe("/fr/account");
    expect((await requestAuthentication("sign-in", "fr", form())).error).toBe(
      "unavailable",
    );
  });
  it("passes an expected authentication error through the same JSON protocol", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ status: "error", error: "invalid_credentials" }),
        ),
    );
    await expect(
      requestAuthentication("sign-in", "fr", form()),
    ).resolves.toMatchObject({ error: "invalid_credentials" });
  });
});
