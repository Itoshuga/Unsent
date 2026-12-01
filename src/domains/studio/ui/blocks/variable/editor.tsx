import { SlidersHorizontal } from "lucide-react";
import { definitionReference } from "@/core/story/variables";
import { say } from "../../copy";
import { VariablePicker, OperandEditor, availableVariables } from "../operands";
import {
  record,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(p: BlockEditorProps) {
  const c = record(p.config),
    ref = record(c.reference),
    definition = availableVariables(p.source).find(
      (v) =>
        v.scope === ref.scope &&
        v.id === ref.variableId &&
        (v.scope === "global" || v.ownerId === ref.ownerId),
    );
  return (
    <>
      <VariablePicker
        value={c.reference ?? {}}
        source={p.source}
        locale={p.locale}
        onChange={(v, d) =>
          p.onChange({
            ...c,
            reference: v,
            value: {
              kind: "literal",
              valueType: d?.type ?? "string",
              value: d?.initialValue ?? "",
            },
          })
        }
      />
      <OperandEditor
        value={c.value ?? {}}
        onChange={(v) => p.onChange({ ...c, value: v })}
        source={p.source}
        locale={p.locale}
        definition={definition}
      />
    </>
  );
}
export const variableEditor: BlockContribution = {
  type: "variable.set",
  icon: SlidersHorizontal,
  tone: "violet",
  title: (l) => say(l, "Modifier une variable", "Set a variable"),
  description: (l) =>
    say(
      l,
      "Faire évoluer l’état de l’histoire.",
      "Change the state of the story.",
    ),
  defaults: (s) => {
    const v = availableVariables(s)[0];
    return {
      reference: v
        ? definitionReference(v)
        : { scope: "global", variableId: "" },
      value: {
        kind: "literal",
        valueType: v?.type ?? "string",
        value: v?.initialValue ?? "",
      },
    };
  },
  Editor,
  summary: (c, s, l) => {
    const ref = record(record(c).reference);
    return (
      s.context.variables.find(
        (v) =>
          v.id === ref.variableId &&
          v.scope === ref.scope &&
          (v.scope === "global" || v.ownerId === ref.ownerId),
      )?.name ?? say(l, "Variable", "Variable")
    );
  },
};
