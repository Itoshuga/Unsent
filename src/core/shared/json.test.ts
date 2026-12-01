import { describe, expect, it } from "vitest";
import { canonicalJson, checkJson } from "./json";

describe("untrusted data boundary", () => {
  it("rejects non-serializable values, cycles and property accessors without invoking them", () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    let invoked = false;
    const accessor = Object.defineProperty({}, "value", {
      enumerable: true,
      get() {
        invoked = true;
        return 1;
      },
    });
    for (const value of [
      undefined,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      { value: undefined },
      new Date(),
      cycle,
      accessor,
      new Array(2),
      Object.assign(new Array(1), { misleading: 1 }),
      { callback: () => 1 },
    ])
      expect(checkJson(value).ok).toBe(false);
    expect(invoked).toBe(false);
    expect(checkJson(JSON.parse('{"__proto__":{"polluted":true}}')).ok).toBe(
      false,
    );
  });
  it("bounds deep data and preserves shared but acyclic JSON values", () => {
    let value: unknown = 1;
    for (let i = 0; i < 70; i++) value = { value };
    expect(checkJson(value).ok).toBe(false);
    const shared = { value: 1 };
    expect(checkJson([shared, shared]).ok).toBe(true);
    expect(canonicalJson({ b: 2, a: [true, "text"] })).toBe(
      '{"a":[true,"text"],"b":2}',
    );
  });
});
