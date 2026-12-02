import { storyCopy } from "@/domains/stories/ui/copy";
import type { Locale } from "@/i18n/locales";

export type StudioLeftPanel =
  "library" | "scenes" | "characters" | "conversations";
export type ProjectEntity = "character" | "conversation" | "chapter" | "scene";
export type ProjectDialogTarget =
  | { kind: "character" | "conversation" | "chapter"; id?: string }
  | { kind: "scene"; chapterId: string; id?: string }
  | { kind: "delete"; entity: ProjectEntity; id: string; title: string };

export function projectError(error: unknown, locale: Locale) {
  const { errors } = storyCopy(locale);
  return error instanceof Error && Object.hasOwn(errors, error.message)
    ? errors[error.message as keyof typeof errors]
    : errors.unavailable;
}
