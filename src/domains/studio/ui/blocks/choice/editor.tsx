import { messageDestination } from "../../../model/conversation-context";
import { Split } from "lucide-react";
import { say, studioCopy } from "../../copy";
import { ExpressionEditor, defaultExpression } from "../expression-editor";
import {
  ConversationFields,
  Field,
  record,
  text,
  list,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(props: BlockEditorProps) {
  const c = record(props.config),
    options = list(c.options),
    t = studioCopy(props.locale);
  return (
    <>
      <ConversationFields {...props} requirePlayer />
      {options.map((value, i) => {
        const option = record(value);
        const update = (next: typeof option) =>
          props.onChange({
            ...c,
            options: options.map((old, j) => (j === i ? next : old)),
          });
        return (
          <fieldset key={text(option.id)}>
            <legend>
              {t.choiceOption} {i + 1}
            </legend>
            <Field label={`${t.choiceOption} ${i + 1}`}>
              <textarea
                required
                maxLength={8000}
                rows={2}
                value={text(option.text)}
                onChange={(e) => update({ ...option, text: e.target.value })}
              />
            </Field>
            <label className="studio-check">
              <input
                type="checkbox"
                checked={!!option.condition}
                onChange={(e) => {
                  const next = { ...option };
                  if (e.target.checked) next.condition = defaultExpression();
                  else delete next.condition;
                  update(next);
                }}
              />
              {t.conditional}
            </label>
            {option.condition && (
              <ExpressionEditor
                value={option.condition}
                onChange={(v) => update({ ...option, condition: v })}
                source={props.source}
                locale={props.locale}
              />
            )}
            <button
              type="button"
              className="studio-text-button danger-text"
              disabled={options.length <= 1}
              onClick={() =>
                props.onChange({
                  ...c,
                  options: options.filter((_, j) => j !== i),
                })
              }
            >
              {t.removeOption} {i + 1}
            </button>
          </fieldset>
        );
      })}
      <button
        type="button"
        className="studio-text-button"
        disabled={options.length >= 100}
        onClick={() =>
          props.onChange({
            ...c,
            options: [...options, { id: crypto.randomUUID(), text: "" }],
          })
        }
      >
        {t.addOption}
      </button>
    </>
  );
}
export const choiceEditor: BlockContribution = {
  type: "choice",
  icon: Split,
  tone: "amber",
  title: (l) => say(l, "Choix du joueur", "Player choice"),
  description: (l) =>
    say(
      l,
      "Des réponses qui ouvrent plusieurs chemins.",
      "Replies that open different paths.",
    ),
  defaults: (source, linked, follow = false) => ({
    ...messageDestination(source, linked, follow, true),
    options: [
      { id: crypto.randomUUID(), text: "" },
      { id: crypto.randomUUID(), text: "" },
    ],
  }),
  Editor,
  summary: (c, _, l) =>
    `${list(record(c).options).length} ${say(l, "réponses", "replies")}`,
};
