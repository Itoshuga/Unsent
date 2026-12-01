import { Timer } from "lucide-react";
import { say, studioCopy } from "../../copy";
import {
  Field,
  record,
  text,
  type BlockContribution,
  type BlockEditorProps,
} from "../shared";
function Editor(p: BlockEditorProps) {
  const c = record(p.config),
    t = studioCopy(p.locale);
  return (
    <>
      <Field label={t.seconds}>
        <input
          required
          type="number"
          min="0"
          max="31536000"
          step="0.001"
          value={typeof c.durationMs === "number" ? c.durationMs / 1000 : ""}
          onChange={(e) =>
            p.onChange({
              ...c,
              durationMs:
                e.target.value === ""
                  ? ""
                  : Math.round(Number(e.target.value) * 1000),
            })
          }
        />
      </Field>
      <Field label={t.pacing}>
        <select
          value={text(c.mode)}
          onChange={(e) => p.onChange({ ...c, mode: e.target.value })}
        >
          <option value="active">{t.active}</option>
          <option value="elapsed">{t.elapsed}</option>
        </select>
      </Field>
    </>
  );
}
export const delayEditor: BlockContribution = {
  type: "delay",
  icon: Timer,
  tone: "sky",
  title: (l) => say(l, "Attente", "Delay"),
  description: (l) =>
    say(
      l,
      "Laisser un silence avant la suite.",
      "Leave a silence before continuing.",
    ),
  defaults: () => ({ durationMs: 1000, mode: "active" }),
  Editor,
  summary: (c) => `${Number(record(c).durationMs) / 1000} s`,
};
