import { describe, expect, it } from "vitest";
import { getAppOrigins, resolveRequestOrigin } from "./app-origins";

const development = getAppOrigins();
const resolve = (headers: Record<string, string>, url?: string) =>
  resolveRequestOrigin(development, new Headers(headers), url);

describe("trusted application origins", () => {
  it("supports both loopback names at the configured port without widening ports", () => {
    expect(development.origins).toEqual([
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]);
    const preview = getAppOrigins({ APP_URL: "http://127.0.0.1:3001/" });
    expect(preview.origins).toEqual([
      "http://127.0.0.1:3001",
      "http://localhost:3001",
    ]);
    expect(preview.hosts).toEqual(["127.0.0.1:3001", "localhost:3001"]);
    expect(() => resolve({ host: "localhost:3001" })).toThrow();
  });

  it("accepts explicit HTTPS deployments and derives exact Next host allowlists", () => {
    const configuration = getAppOrigins({
      APP_URL: "https://stories.example/",
      APP_ALLOWED_ORIGINS:
        "https://preview.example:8443, https://stories.example",
    });
    expect(configuration.origins).toEqual([
      "https://stories.example",
      "https://preview.example:8443",
    ]);
    expect(configuration.hosts).toEqual([
      "stories.example",
      "preview.example:8443",
    ]);
    expect(configuration.hostnames).toEqual([
      "stories.example",
      "preview.example",
    ]);
  });

  it("rejects wildcards, credentials, paths, query strings and non-loopback HTTP", () => {
    for (const value of [
      "https://*.example.com",
      "https://%2A.example.com",
      "https://person:password@example.com",
      "https://@example.com",
      "https://example.com/scene",
      "https://example.com/scene/..",
      "https://example.com?next=anything",
      "https://example.com?",
      "https://example.com#fragment",
      "https://example.com#",
      "https://example.com\\scene",
      "http://example.com",
      "http://192.168.1.10:3000",
      "javascript:alert(1)",
    ]) {
      expect(() => getAppOrigins({ APP_URL: value })).toThrow();
      expect(() => getAppOrigins({ APP_ALLOWED_ORIGINS: value })).toThrow();
    }
    expect(() =>
      getAppOrigins({ APP_ALLOWED_ORIGINS: "https://example.com," }),
    ).toThrow();
  });

  it("keeps the approved browser origin when a local forwarding proxy uses the other alias", () => {
    for (const [browser, forwarded] of [
      ["localhost", "127.0.0.1"],
      ["127.0.0.1", "localhost"],
    ]) {
      expect(
        resolve({
          host: `${browser}:3000`,
          "x-forwarded-host": `${forwarded}:3000`,
          "x-forwarded-proto": "http",
          origin: `http://${browser}:3000`,
        }),
      ).toBe(`http://${browser}:3000`);
    }
  });

  it("uses the actual approved request host for navigation instead of the canonical alias", () => {
    expect(
      resolve({ host: "127.0.0.1:3000", "x-forwarded-proto": "http" }),
    ).toBe("http://127.0.0.1:3000");
    expect(
      resolve({}, "http://127.0.0.1:3000/fr/auth/confirm?code=example"),
    ).toBe("http://127.0.0.1:3000");
    expect(() => resolve({})).toThrow();
    expect(() =>
      resolve({}, "https://attacker.example/fr/auth/confirm"),
    ).toThrow();
  });

  it("rejects untrusted or ambiguous host, forwarded and browser headers", () => {
    for (const headers of [
      { host: "attacker.example" },
      { host: "localhost:3000", "x-forwarded-host": "attacker.example" },
      { host: "attacker.example", "x-forwarded-host": "localhost:3000" },
      { host: "localhost:3000", origin: "https://attacker.example" },
      { host: "localhost:3000", origin: "null" },
      { host: "localhost:3000", origin: "" },
      { host: "localhost:3000, attacker.example" },
      {
        host: "localhost:3000",
        "x-forwarded-host": "localhost:3000, 127.0.0.1:3000",
      },
      { host: "localhost:3000", "x-forwarded-proto": "https,http" },
      { host: "localhost:3000", "x-forwarded-proto": "javascript" },
      { host: "localhost:3000", "x-forwarded-proto": "https" },
    ])
      expect(() => resolve(headers)).toThrow();
  });

  it("retains approved HTTPS and normalizes explicit default ports for secure cookies", () => {
    const configuration = getAppOrigins({
      APP_ALLOWED_ORIGINS:
        "https://stories.example, https://preview.example:80",
    });
    expect(
      resolveRequestOrigin(
        configuration,
        new Headers({
          host: "stories.example:443",
          "x-forwarded-proto": "https",
          origin: "https://stories.example",
        }),
      ),
    ).toBe("https://stories.example");
    expect(
      resolveRequestOrigin(
        configuration,
        new Headers({
          host: "preview.example:80",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBe("https://preview.example:80");
    expect(() =>
      resolveRequestOrigin(
        configuration,
        new Headers({
          host: "stories.example",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toThrow();
  });
});
