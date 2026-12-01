import type { NarrativeBlock } from "@/core/story/schema";
import type { StudioScene } from "../model/schema";
import type { Locale } from "@/i18n/locales";
import { blockContribution } from "./blocks/registry";
import { record, text } from "./blocks/shared";
export function blockLabel(
  block: NarrativeBlock,
  source: StudioScene,
  locale: Locale,
) {
  const contribution = blockContribution(block.type);
  return `${contribution?.title(locale) ?? block.type} · ${contribution?.summary(block.config, source, locale).slice(0, 70) ?? block.id}`;
}
export function portLabel(block: NarrativeBlock, port: string, locale: Locale) {
  if (block.type === "choice") {
    const options = record(block.config).options;
    if (Array.isArray(options)) {
      const option = options.find((o) => record(o).id === port);
      return text(record(option).text).slice(0, 80) || port;
    }
  }
  return locale === "fr"
    ? ({ next: "Suite", true: "Si vrai", false: "Si faux" }[port] ?? port)
    : ({ next: "Next", true: "If true", false: "If false" }[port] ?? port);
}
