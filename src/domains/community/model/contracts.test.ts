import { describe, it, expect } from "vitest";
import {
  browseSchema,
  commandSchema,
  catalogCursorSchema,
  encodeCursor,
  decodeCursor,
  libraryCursorSchema,
} from "./contracts";
const id = "00000000-0000-4000-8000-000000000001";
describe("community request boundaries", () => {
  it("rejects privilege fields, invalid handles and ratings outside the scale", () => {
    const profile = {
      kind: "profile",
      commandId: id,
      revision: 0,
      handle: "writer_one",
      displayName: "Noa",
      biography: "",
      enabled: true,
    };
    expect(commandSchema.safeParse({ ...profile, userId: id }).success).toBe(
      false,
    );
    expect(
      commandSchema.safeParse({ ...profile, handle: "admin" }).success,
    ).toBe(false);
    expect(
      commandSchema.safeParse({
        kind: "rating",
        commandId: id,
        storyId: id,
        value: 6,
      }).success,
    ).toBe(false);
    expect(
      commandSchema.safeParse({
        kind: "rating",
        commandId: id,
        storyId: id,
        value: null,
      }).success,
    ).toBe(true);
  });
  it("bounds search inputs and accepts literal punctuation without executing it", () => {
    expect(browseSchema.safeParse({ q: "x".repeat(121) }).success).toBe(false);
    expect(browseSchema.parse({ q: "' OR 1=1; --" }).q).toBe("' OR 1=1; --");
    expect(browseSchema.safeParse({ sort: "random_sql" }).success).toBe(false);
  });
  it("round-trips an exact timestamp and rejects foreign or malformed cursors", () => {
    const cursor = {
      id,
      at: "2026-12-03T08:20:00.123456+00:00",
      score: 123.75,
    };
    expect(decodeCursor(encodeCursor(cursor), catalogCursorSchema)).toEqual(
      cursor,
    );
    expect(() =>
      decodeCursor(encodeCursor(cursor), libraryCursorSchema),
    ).toThrow("invalid");
    expect(() => decodeCursor("x".repeat(513), catalogCursorSchema)).toThrow(
      "invalid",
    );
    expect(() =>
      decodeCursor(btoa('{"id":"bad"}'), catalogCursorSchema),
    ).toThrow("invalid");
  });
});
