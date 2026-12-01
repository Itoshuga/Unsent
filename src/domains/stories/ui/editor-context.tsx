import { randomUUID } from "node:crypto";
import type { Locale } from "@/i18n/locales";
import type { Draft, DraftCommand } from "../model/schema";
import { editStoryAction } from "../actions";
import { MutationForm, type Field } from "./mutation-form";
import { storyCopy } from "./copy";
export interface EditorContext {
  locale: Locale;
  draft: Draft;
  view: string;
}
export function EditorForm({
  context,
  kind,
  id = "",
  fields = [],
  label,
  remove = false,
}: {
  context: EditorContext;
  kind: DraftCommand["type"];
  id?: string;
  fields?: readonly Field[];
  label?: string;
  remove?: boolean;
}) {
  const t = storyCopy(context.locale);
  return (
    <MutationForm
      locale={context.locale}
      fields={
        remove
          ? [
              {
                name: "confirm",
                label: t.confirm,
                type: "checkbox",
                required: true,
              },
            ]
          : fields
      }
      label={label || (remove ? t.delete : t.save)}
      danger={remove}
      action={editStoryAction.bind(
        null,
        context.locale,
        context.draft.storyId,
        context.draft.revision,
        randomUUID(),
        kind,
        id,
        context.view,
      )}
    />
  );
}
export function DeleteEntity({
  context,
  kind,
  id,
}: {
  context: EditorContext;
  kind: DraftCommand["type"];
  id: string;
}) {
  const t = storyCopy(context.locale);
  return (
    <details className="danger-zone">
      <summary>{t.delete}</summary>
      <p className="field-hint">{t.deleteHint}</p>
      <EditorForm context={context} kind={kind} id={id} remove />
    </details>
  );
}
export const titleField = (label: string, value = ""): Field => ({
  name: "title",
  label,
  value,
  required: true,
  maxLength: 200,
});
