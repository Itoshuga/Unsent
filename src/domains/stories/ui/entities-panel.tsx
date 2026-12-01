import { randomUUID } from "node:crypto";
import { definitionReference, variableKey } from "@/core/story/variables";
import type { VariableDefinition } from "@/core/story/variables";
import type { DraftCharacter } from "../model/schema";
import type { Field } from "./mutation-form";
import { storyCopy } from "./copy";
import { DeleteEntity, EditorForm, type EditorContext } from "./editor-context";
export function CharactersPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  const fields = (c?: DraftCharacter): Field[] => [
    {
      name: "displayName",
      label: t.name,
      value: c?.displayName || "",
      required: true,
      maxLength: 80,
    },
    {
      name: "biography",
      label: t.biography,
      type: "textarea",
      value: c?.biography || "",
      maxLength: 4000,
    },
    {
      name: "fictionalPhone",
      label: t.phone,
      value: c?.fictionalPhone || "",
      maxLength: 40,
    },
    {
      name: "color",
      label: t.color,
      type: "color",
      value: c?.color || "#386b34",
    },
    {
      name: "avatarAssetId",
      label: t.avatar,
      type: "select",
      value: c?.avatarAssetId || "",
      options: [
        { value: "", label: t.none },
        ...draft.assets
          .filter((a) => a.state === "ready")
          .map((a) => ({ value: a.id, label: a.label })),
      ],
    },
  ];
  return (
    <>
      {draft.characters.map((c) => (
        <section className="author-section" key={c.id}>
          <h2>{c.displayName}</h2>
          {draft.settings.playerCharacterId === c.id && (
            <p className="eyebrow">{t.playerHint}</p>
          )}
          <EditorForm
            context={context}
            kind="character.save"
            id={c.id}
            fields={fields(c)}
          />
          {draft.settings.playerCharacterId !== c.id && (
            <DeleteEntity context={context} kind="character.delete" id={c.id} />
          )}
        </section>
      ))}
      <details className="add-entity">
        <summary>{t.newCharacter}</summary>
        <EditorForm
          context={context}
          kind="character.save"
          id={randomUUID()}
          fields={fields()}
          label={t.add}
        />
      </details>
    </>
  );
}
export function ConversationsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  const fields = (
    title = "",
    kind = "private",
    participants: readonly string[] = [],
  ): Field[] => [
    {
      name: "title",
      label: t.titleField,
      value: title,
      required: true,
      maxLength: 120,
    },
    {
      name: "kind",
      label: t.kind,
      type: "select",
      value: kind,
      options: [
        { value: "private", label: t.private },
        { value: "group", label: t.group },
      ],
    },
    {
      name: "participantIds",
      label: t.participants,
      type: "checklist",
      value: participants,
      options: draft.characters.map((c) => ({
        value: c.id,
        label: c.displayName,
      })),
      hint: t.conversationHint,
    },
  ];
  return (
    <>
      {!draft.conversations.length && (
        <p className="notice">{t.noConversations}</p>
      )}
      {draft.conversations.map((c) => (
        <section className="author-section" key={c.id}>
          <h2>{c.title}</h2>
          <EditorForm
            context={context}
            kind="conversation.save"
            id={c.id}
            fields={fields(c.title, c.kind, c.participantIds)}
          />
          <DeleteEntity
            context={context}
            kind="conversation.delete"
            id={c.id}
          />
        </section>
      ))}
      {draft.characters.length >= 2 && (
        <details className="add-entity">
          <summary>{t.newConversation}</summary>
          <EditorForm
            context={context}
            kind="conversation.save"
            id={randomUUID()}
            fields={fields()}
            label={t.add}
          />
        </details>
      )}
    </>
  );
}
export function VariablesPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale);
  const fields = (v?: VariableDefinition): Field[] => [
    {
      name: "variableId",
      label: "",
      type: "hidden",
      value: v?.id || randomUUID(),
      required: true,
      maxLength: 128,
    },
    {
      name: "name",
      label: t.variableName,
      value: v?.name || "",
      required: true,
      maxLength: 80,
    },
    {
      name: "scope",
      label: t.scope,
      type: "select",
      value: v
        ? v.scope === "global"
          ? "global"
          : `${v.scope}:${v.ownerId}`
        : "global",
      options: [
        { value: "global", label: t.global },
        ...draft.characters.map((c) => ({
          value: `character:${c.id}`,
          label: `${t.characters} / ${c.displayName}`,
        })),
        ...draft.chapters.flatMap((c) =>
          c.scenes.map((s) => ({
            value: `scene:${s.id}`,
            label: `${t.chapters} / ${c.title} / ${s.title}`,
          })),
        ),
      ],
    },
    {
      name: "valueType",
      label: t.type,
      type: "select",
      value: v?.type || "boolean",
      options: ["boolean", "integer", "decimal", "string", "enum"].map(
        (value) => ({
          value,
          label:
            t[value as "boolean" | "integer" | "decimal" | "string" | "enum"],
        }),
      ),
    },
    {
      name: "initialValue",
      label: t.initial,
      value: v ? String(v.initialValue) : "false",
      maxLength: 8000,
      hint: t.variableHint,
    },
    {
      name: "values",
      label: t.values,
      type: "textarea",
      value: v?.values?.join("\n") || "",
      maxLength: 12900,
    },
  ];
  return (
    <>
      {!draft.variables.length && <p className="notice">{t.noVariables}</p>}
      {draft.variables.map((v) => {
        const key = variableKey(definitionReference(v));
        return (
          <section className="author-section" key={key}>
            <h2>{v.name}</h2>
            <EditorForm
              context={context}
              kind="variable.save"
              id={key}
              fields={fields(v)}
            />
            <DeleteEntity context={context} kind="variable.delete" id={key} />
          </section>
        );
      })}
      <details className="add-entity">
        <summary>{t.newVariable}</summary>
        <EditorForm
          context={context}
          kind="variable.save"
          fields={fields()}
          label={t.add}
        />
      </details>
    </>
  );
}
