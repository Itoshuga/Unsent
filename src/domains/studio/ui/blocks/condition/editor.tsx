import { GitBranch } from "lucide-react";
import { say } from "../../copy";
import { ExpressionEditor, defaultExpression } from "../expression-editor";
import {
  record,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(p: BlockEditorProps) {
  return (
    <ExpressionEditor
      value={record(p.config).expression ?? defaultExpression()}
      onChange={(expression) => p.onChange({ expression })}
      source={p.source}
      locale={p.locale}
    />
  );
}
export const conditionEditor: BlockContribution = {
  type: "condition",
  icon: GitBranch,
  tone: "amber",
  title: (l) => say(l, "Condition", "Condition"),
  description: (l) =>
    say(
      l,
      "Un embranchement guidé par les variables.",
      "A branch guided by variables.",
    ),
  defaults: () => ({ expression: defaultExpression() }),
  Editor,
  summary: (_, __, l) => say(l, "Si vrai / si faux", "If true / if false"),
};
