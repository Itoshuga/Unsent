import { ArrowUpRight } from "lucide-react";
import { BlockSelect } from "../../block-select";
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
    target = record(c.target),
    t = studioCopy(p.locale),
    chapters = p.source.context.chapters,
    chapter = chapters.find((x) => x.id === target.chapterId),
    scene = chapter?.scenes.find((x) => x.id === target.sceneId);
  return (
    <>
      <Field label={t.chapter}>
        <select
          required
          value={text(target.chapterId)}
          onChange={(e) =>
            p.onChange({
              target: { chapterId: e.target.value, sceneId: "", blockId: "" },
            })
          }
        >
          <option value="">{t.choose}</option>
          {chapters.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t.scene}>
        <select
          required
          value={text(target.sceneId)}
          onChange={(e) =>
            p.onChange({
              target: { ...target, sceneId: e.target.value, blockId: "" },
            })
          }
        >
          <option value="">{t.choose}</option>
          {chapter?.scenes.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </Field>
      <BlockSelect
        label={t.block}
        required
        locale={p.locale}
        value={text(target.blockId)}
        onChange={(blockId) => p.onChange({ target: { ...target, blockId } })}
        options={(scene?.blockIds ?? []).map((id, i) => ({
          id,
          label: `${t.block} ${i + 1} · ${id}`,
        }))}
      />
    </>
  );
}
export const transitionEditor: BlockContribution = {
  type: "scene.transition",
  icon: ArrowUpRight,
  tone: "sky",
  title: (l) => say(l, "Transition de scène", "Scene transition"),
  description: (l) =>
    say(
      l,
      "Rejoindre une autre scène ou un chapitre.",
      "Move to another scene or chapter.",
    ),
  defaults: () => ({ target: { chapterId: "", sceneId: "", blockId: "" } }),
  Editor,
  summary: (c, s) => {
    const target = record(record(c).target);
    return (
      s.context.chapters
        .flatMap((x) => x.scenes)
        .find((x) => x.id === target.sceneId)?.title ?? text(target.sceneId)
    );
  },
};
