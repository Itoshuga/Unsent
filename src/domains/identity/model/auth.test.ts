import { describe, expect, it } from "vitest";
import { authDestination, authErrorCode, signUpSchema } from "./auth";

describe("account input and error boundaries", () => {
  it("rejects malformed, oversized and weak credentials", () => {
    const valid = {
      email: "test@example.test",
      password: "A-long-test-password-42",
      displayName: "Léa",
    };
    expect(signUpSchema.safeParse(valid).success).toBe(true);
    for (const change of [
      { email: "invalid" },
      { password: "short" },
      { password: "a".repeat(129) },
      { displayName: " " },
      { displayName: "a".repeat(61) },
    ])
      expect(signUpSchema.safeParse({ ...valid, ...change }).success).toBe(
        false,
      );
  });
  it("does not leak provider errors or accept arbitrary redirect targets", () => {
    expect(authErrorCode({ code: "internal_provider_details" })).toBe(
      "unavailable",
    );
    expect(authErrorCode({ status: 429 })).toBe("rate_limited");
    expect(authDestination("en", "recovery")).toBe("/en/reset-password");
    expect(authDestination("fr", "signup")).toBe("/fr/account");
  });
});
