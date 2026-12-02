import { useMemo, useState } from "react";
import {
  Users,
  CornerDownLeft,
  MessageSquare,
  ChevronDown,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { StudioScene, SceneDocument } from "../model/schema";
import type { WritingInput } from "../model/writing";
import { ports } from "../model/commands";
import { sequencePath } from "../model/projection";
import { studioCopy } from "./copy";
import { sequenceCopy } from "./sequence-copy";
import { Field } from "./blocks/shared";
import { blockLabel, portLabel } from "./labels";
import { BlockSelect } from "./block-select";
export function QuickWriter({
  source,
  document,
  locale,
  selected,
  compact,
  onResources,
  onWrite,
  onDirty,
}: {
  source: StudioScene;
  document: SceneDocument;
  locale: Locale;
  selected: string | undefined;
  compact: boolean;
  onResources: () => void;
  onWrite: (input: WritingInput) => boolean;
  onDirty: (draft: WritingInput | null) => void;
}) {
  const t = studioCopy(locale);
  const s = sequenceCopy(locale);
  const [pickedConversation, setConversation] = useState(""),
    [pickedSender, setSender] = useState(""),
    [text, setText] = useState(""),
    [batch, setBatch] = useState(false),
    [placement, setPlacement] = useState("auto");
  const conversation =
    source.context.conversations.find(
      (chat) => chat.id === pickedConversation,
    ) ?? source.context.conversations[0];
  const conversationId = conversation?.id ?? "";
  const senderId = conversation?.participantIds.includes(pickedSender)
    ? pickedSender
    : (conversation?.participantIds.find(
        (id) => id !== source.context.settings.playerCharacterId,
      ) ??
      conversation?.participantIds[0] ??
      "");
  const path = useMemo(
      () => sequencePath(document.graph, document.graph.entryBlockId),
      [document.graph],
    ),
    tail = selected ?? path.ids.at(-1),
    node = document.graph.blocks.find((b) => b.id === tail),
    output = node ? ports(node) : [];
  const automatic =
    node && output.length === 1
      ? { blockId: node.id, portId: output[0]!.id }
      : undefined;
  const targets = useMemo(
    () =>
      document.graph.blocks.flatMap((b) =>
        ports(b).map((p) => ({
          id: `${b.id}:${p.id}`,
          label: `${blockLabel(b, source, locale)} / ${portLabel(b, p.id, locale)}`,
        })),
      ),
    [document.graph.blocks, locale, source],
  );
  function input(
    overrides: Partial<WritingInput> = {},
    where = placement,
  ): WritingInput {
    const target =
      where === "auto"
        ? automatic
        : where === "independent"
          ? undefined
          : targets.some((t) => t.id === where)
            ? {
                blockId: where.slice(0, where.indexOf(":")),
                portId: where.slice(where.indexOf(":") + 1),
              }
            : undefined;
    return {
      text,
      batch,
      conversationId,
      senderId,
      after: target,
      ...overrides,
    };
  }
  function capture(overrides: Partial<WritingInput> = {}, where = placement) {
    const draft = input(overrides, where);
    onDirty(draft.text ? draft : null);
  }
  function submit() {
    if (onWrite(input())) {
      setText("");
      onDirty(null);
    }
  }
  return (
    <details className="studio-writer">
      <summary>
        <MessageSquare size={16} />
        {t.write}
        <ChevronDown size={15} />
      </summary>
      {!source.context.conversations.length ? (
        <p className="studio-writer-empty">
          {s.writerConversation}{" "}
          <button
            type="button"
            className="sequence-quiet-button"
            onClick={onResources}
          >
            <Users size={15} />
            {t.projectResources}
          </button>
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="writer-fields">
            <div className="writer-options">
              <Field label={t.conversation}>
                <select
                  required
                  value={conversationId}
                  onChange={(e) => {
                    setConversation(e.target.value);
                    const c = source.context.conversations.find(
                      (c) => c.id === e.target.value,
                    );
                    const nextSender =
                      c?.participantIds.find(
                        (id) =>
                          id !== source.context.settings.playerCharacterId,
                      ) ??
                      c?.participantIds[0] ??
                      "";
                    setSender(nextSender);
                    capture({
                      conversationId: e.target.value,
                      senderId: nextSender,
                    });
                  }}
                >
                  {source.context.conversations.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t.sender}>
                <select
                  required
                  value={senderId}
                  onChange={(e) => {
                    setSender(e.target.value);
                    capture({ senderId: e.target.value });
                  }}
                >
                  {source.context.characters
                    .filter((c) => conversation?.participantIds.includes(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName}
                      </option>
                    ))}
                </select>
              </Field>
              <details className="writer-placement" open={!compact}>
                <summary>
                  {t.insertAfter} ·{" "}
                  {placement === "auto"
                    ? automatic && node
                      ? blockLabel(node, source, locale)
                      : t.independent
                    : placement === "independent"
                      ? t.independent
                      : targets.find((x) => x.id === placement)?.label}
                </summary>
                <BlockSelect
                  label={t.insertAfter}
                  value={placement}
                  options={[
                    {
                      id: "auto",
                      label: automatic
                        ? `${t.insertAfter} · ${node ? blockLabel(node, source, locale) : ""}`
                        : t.independent,
                    },
                    { id: "independent", label: t.independent },
                    ...targets,
                  ]}
                  locale={locale}
                  onChange={(v) => {
                    setPlacement(v);
                    capture({}, v);
                  }}
                />
              </details>
            </div>
            <Field label={t.text}>
              <textarea
                required
                placeholder={s.placeholder}
                rows={2}
                maxLength={batch ? 400000 : 8000}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  capture({ text: e.target.value });
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !batch &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    if (e.currentTarget.form?.reportValidity()) submit();
                  }
                }}
              />
            </Field>
            {text && <p className="studio-hint">{t.changesHeld}</p>}
            {batch && <p className="studio-hint">{t.batchHint}</p>}
          </div>
          <div className="writer-submit">
            <label className="studio-check">
              <input
                type="checkbox"
                checked={batch}
                onChange={(e) => {
                  setBatch(e.target.checked);
                  capture({ batch: e.target.checked });
                }}
              />
              {t.batch}
            </label>
            <button type="submit" className="studio-primary">
              {batch ? t.sendMany : t.send}
              <CornerDownLeft size={15} />
            </button>
          </div>
        </form>
      )}
    </details>
  );
}
