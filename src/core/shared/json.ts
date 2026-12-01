import { z } from "zod";
import { diagnostic, type Result } from "./diagnostics";

export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type DeepReadonly<T> = T extends readonly (infer Item)[]
  ? readonly DeepReadonly<Item>[]
  : T extends object
    ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
    : T;

// Validate a data tree before recursive schemas touch it. Never invoke accessors.
export function checkJson(input: unknown): Result<JsonValue> {
  const pending: { value: unknown; depth: number; exit?: boolean }[] = [
    { value: input, depth: 0 },
  ];
  const ancestors = new Set<object>();
  let count = 0;
  while (pending.length) {
    const item = pending.pop();
    if (!item) break;
    if (item.exit) {
      ancestors.delete(item.value as object);
      continue;
    }
    if (++count > 1_000_000 || item.depth > 64)
      return { ok: false, diagnostics: [diagnostic("data.limit_exceeded")] };
    const value = item.value;
    if (
      value === null ||
      typeof value === "boolean" ||
      typeof value === "string"
    )
      continue;
    if (typeof value === "number" && Number.isFinite(value)) continue;
    if (typeof value !== "object" || !value)
      return { ok: false, diagnostics: [diagnostic("data.not_json")] };
    if (Object.getOwnPropertySymbols(value).length)
      return { ok: false, diagnostics: [diagnostic("data.unsafe_property")] };
    if (ancestors.has(value))
      return { ok: false, diagnostics: [diagnostic("data.cyclic")] };
    if (
      !Array.isArray(value) &&
      Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null
    )
      return { ok: false, diagnostics: [diagnostic("data.not_plain")] };
    ancestors.add(value);
    pending.push({ value, depth: item.depth, exit: true });
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (
      Array.isArray(value) &&
      (value.length > 1_000_000 ||
        Object.keys(value).length !== value.length ||
        Object.keys(value).some((key, index) => key !== String(index)))
    )
      return { ok: false, diagnostics: [diagnostic("data.sparse_array")] };
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (Array.isArray(value) && key === "length") continue;
      if (
        key === "__proto__" ||
        key === "constructor" ||
        key === "prototype" ||
        !("value" in descriptor) ||
        !descriptor.enumerable
      )
        return { ok: false, diagnostics: [diagnostic("data.unsafe_property")] };
      pending.push({ value: descriptor.value, depth: item.depth + 1 });
    }
  }
  return { ok: true, value: input as JsonValue };
}

export function parseData<T>(schema: z.ZodType<T>, input: unknown): Result<T> {
  const json = checkJson(input);
  if (!json.ok) return json;
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    const output = checkJson(parsed.data);
    if (!output.ok) return output;
  }
  return parsed.success
    ? { ok: true, value: parsed.data }
    : {
        ok: false,
        diagnostics: parsed.error.issues.map((issue) =>
          diagnostic(
            "data.invalid",
            issue.path.map((part) =>
              typeof part === "number" ? part : String(part),
            ),
          ),
        ),
      };
}

export function freezeData<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeData(child);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

export function canonicalJson(value: unknown): string {
  const checked = checkJson(value);
  if (!checked.ok) throw new Error("Expected JSON data.");
  function encode(item: JsonValue): string {
    if (item === null || typeof item !== "object") return JSON.stringify(item);
    if (Array.isArray(item)) return `[${item.map(encode).join(",")}]`;
    return `{${Object.keys(item)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${encode(item[key] ?? null)}`)
      .join(",")}}`;
  }
  return encode(checked.value);
}
