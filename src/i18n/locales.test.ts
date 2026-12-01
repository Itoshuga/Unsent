import { describe, expect, it } from "vitest";
import { homeCopy } from "@/domains/home/copy";
import { getDictionary } from "./dictionaries";
import { isLocale, localeFromPath } from "./locales";

describe("locale boundaries", () => {
  it("rejects unknown locale values and falls back without trusting path input", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("en-US")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(localeFromPath("/en/account")).toBe("en");
    expect(localeFromPath("/unknown/account")).toBe("fr");
  });
  it("provides translated content with identical dictionary keys", () => {
    function keys(value: object, prefix = ""): string[] {
      return Object.entries(value).flatMap(([key, child]) =>
        typeof child === "object" && child !== null
          ? keys(child, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );
    }
    expect(keys(getDictionary("en"))).toEqual(keys(getDictionary("fr")));
    expect(homeCopy("en").title).not.toEqual(homeCopy("fr").title);
  });
});
