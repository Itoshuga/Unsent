import { Flag } from "lucide-react";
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
    <Field label={t.endingId}>
      <input
        required
        maxLength={128}
        pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{0,127}"
        value={text(c.endingId)}
        onChange={(e) => p.onChange({ endingId: e.target.value })}
      />
    </Field>
  );
}
export const endEditor: BlockContribution = {
  type: "story.end",
  icon: Flag,
  tone: "rose",
  title: (l) => say(l, "Fin de l’histoire", "Story ending"),
  description: (l) =>
    say(
      l,
      "Terminer ce chemin par une fin identifiée.",
      "Complete this path with an identified ending.",
    ),
  defaults: () => ({ endingId: crypto.randomUUID() }),
  Editor,
  summary: (_c, _s, l) =>
    say(l, "Terminer le récit sur ce chemin.", "End the story on this path."),
};
