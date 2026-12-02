import { Bookmark } from "lucide-react";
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
    <Field label={t.continuationId}>
      <input
        required
        maxLength={128}
        pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{0,127}"
        value={text(c.continuationId)}
        onChange={(e) => p.onChange({ continuationId: e.target.value })}
      />
    </Field>
  );
}
export const chapterWaitEditor: BlockContribution = {
  type: "chapter.wait",
  icon: Bookmark,
  tone: "rose",
  title: (l) => say(l, "Attendre la suite", "Await continuation"),
  description: (l) =>
    say(
      l,
      "Suspendre le récit avant la suite à publier.",
      "Suspend the story until its continuation.",
    ),
  defaults: () => ({ continuationId: crypto.randomUUID() }),
  Editor,
  summary: (_c, _s, l) =>
    say(l, "Mettre ce chemin en attente.", "Pause this story path."),
};
