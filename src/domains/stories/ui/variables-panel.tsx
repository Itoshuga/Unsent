import { randomUUID } from "node:crypto";
import { Braces } from "lucide-react";
import {
  definitionReference,
  variableKey,
  type VariableDefinition,
} from "@/core/story/variables";
import type { Field } from "./mutation-form";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import { DeleteEntity, EditorForm, type EditorContext } from "./editor-context";
import { ProjectDialog } from "./project-dialog";
import { PanelHeading, ProjectEmpty } from "./project-components";
export function VariablesPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale);
  const types = ["boolean", "integer", "decimal", "string", "enum"] as const;
  const fields = (v?: VariableDefinition): Field[] => [
    {
      name: "variableId",
      label: "",
      type: "hidden",
      value: v?.id || randomUUID(),
    },
    {
      name: "name",
      label: t.variableName,
      value: v?.name || "",
      required: true,
      maxLength: 80,
      hint: w.variableNameHint,
    },
    {
      name: "scope",
      label: w.scope,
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
          label: `${t.characters} · ${c.displayName}`,
        })),
        ...draft.chapters.flatMap((c) =>
          c.scenes.map((s) => ({
            value: `scene:${s.id}`,
            label: `${c.title} / ${s.title}`,
          })),
        ),
      ],
    },
    {
      name: "valueType",
      label: t.type,
      type: "select",
      value: v?.type || "boolean",
      options: types.map((value) => ({ value, label: w[value] })),
    },
    {
      name: "values",
      label: w.enumValues,
      type: "enum-values",
      value: v?.values?.join("\n") || "",
      maxLength: 12900,
      hint: w.enumValuesHint,
    },
    {
      name: "initialValue",
      label: t.initial,
      type: "variable-value",
      value: v ? String(v.initialValue) : "false",
    },
  ];
  const scopeName = (v: VariableDefinition) =>
    v.scope === "global"
      ? t.global
      : v.scope === "character"
        ? draft.characters.find((c) => c.id === v.ownerId)?.displayName
        : draft.chapters
            .flatMap((c) => c.scenes)
            .find((s) => s.id === v.ownerId)?.title;
  return (
    <>
      <PanelHeading
        title={t.variables}
        description={w.variablesIntro}
        action={
          <ProjectDialog
            locale={locale}
            label={t.newVariable}
            title={t.newVariable}
            primary
          >
            <EditorForm
              context={context}
              kind="variable.save"
              fields={fields()}
              label={t.add}
            />
          </ProjectDialog>
        }
      />
      <aside className="project-variable-guide">
        <Braces size={21} aria-hidden="true" />
        <div>
          <h3>{w.variableGuide}</h3>
          <p>{w.variableGuideText}</p>
          <details>
            <summary>{w.typeGuide}</summary>
            <dl>
              {types.map((type) => (
                <div key={type}>
                  <dt>{w[type]}</dt>
                  <dd>{w[`${type}Help`]}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </aside>
      {!draft.variables.length && (
        <ProjectEmpty title={w.emptyVariables}>
          <p>{t.noVariables}</p>
        </ProjectEmpty>
      )}
      <div className="project-variable-list">
        {[...draft.variables]
          .sort((a, b) =>
            a.name.localeCompare(b.name, locale, { numeric: true }),
          )
          .map((v) => {
            const key = variableKey(definitionReference(v));
            return (
              <section className="author-section project-variable" key={key}>
                <header>
                  <h3>{v.name}</h3>
                  <span className="project-badge">{w[v.type]}</span>
                </header>
                <dl>
                  <div>
                    <dt>{w.scope}</dt>
                    <dd>{scopeName(v)}</dd>
                  </div>
                  <div>
                    <dt>{w.initial}</dt>
                    <dd>
                      {typeof v.initialValue === "boolean"
                        ? v.initialValue
                          ? w.yes
                          : w.no
                        : String(v.initialValue) || w.emptyText}
                    </dd>
                  </div>
                  {v.type === "enum" && (
                    <div>
                      <dt>{w.enumValues}</dt>
                      <dd>{v.values?.join(" · ")}</dd>
                    </div>
                  )}
                </dl>
                <footer>
                  <ProjectDialog
                    locale={locale}
                    label={t.edit}
                    title={`${t.edit} · ${v.name}`}
                  >
                    <EditorForm
                      context={context}
                      kind="variable.save"
                      id={key}
                      fields={fields(v)}
                    />
                  </ProjectDialog>
                  <DeleteEntity
                    context={context}
                    kind="variable.delete"
                    id={key}
                  />
                </footer>
              </section>
            );
          })}
      </div>
    </>
  );
}
