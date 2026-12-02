import { useEffect, useMemo, useState } from "react";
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
import {
  Field,
  linkedConversationOption,
  linkedOptionLabel,
} from "./blocks/shared";
import {
  defaultSender,
  conversationAtInsertion,
} from "../model/conversation-context";
import { say } from "./copy";
import { blockLabel, portLabel } from "./labels";
import { BlockSelect } from "./block-select";
function writingInput(
  content: Pick<WritingInput, "text" | "batch" | "senderId">,
  conversationId: string | undefined,
  blockId: string | undefined,
  portId: string | undefined,
): WritingInput {
  return {
    ...content,
    ...(conversationId ? { conversationId } : {}),
    ...(blockId && portId ? { after: { blockId, portId } } : {}),
  };
}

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
  const target =
    placement === "auto"
      ? automatic
      : targets.some((t) => t.id === placement)
        ? {
            blockId: placement.slice(0, placement.indexOf(":")),
            portId: placement.slice(placement.indexOf(":") + 1),
          }
        : undefined;
  const linked = target
    ? conversationAtInsertion(source, document.graph, { after: target })
    : undefined;
  const offersLink =
    !!linked ||
    document.graph.blocks.some((block) => block.type === "conversation.start");
  const selectedChat = pickedConversation
    ? source.context.conversations.find(
        (chat) => chat.id === pickedConversation,
      )
    : undefined;
  const follow = offersLink && !selectedChat;
  const conversation = follow
    ? linked
    : (selectedChat ?? source.context.conversations[0]);
  const conversationId = follow ? undefined : conversation?.id;
  const senderId = defaultSender(
    conversation,
    source.context.settings.playerCharacterId,
    pickedSender,
  );
  const targetBlock = target?.blockId,
    targetPort = target?.portId;
  useEffect(() => {
    onDirty(
      text
        ? writingInput(
            { text, batch, senderId },
            conversationId,
            targetBlock,
            targetPort,
          )
        : null,
    );
  }, [text, batch, senderId, conversationId, targetBlock, targetPort, onDirty]);
  function submit() {
    if (
      senderId &&
      onWrite(
        writingInput(
          { text, batch, senderId },
          conversationId,
          targetBlock,
          targetPort,
        ),
      )
    ) {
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
            {t.newConversation}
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
                  value={
                    follow ? linkedConversationOption : (conversationId ?? "")
                  }
                  onChange={(event) => setConversation(event.target.value)}
                >
                  {offersLink && (
                    <option value={linkedConversationOption}>
                      {linkedOptionLabel(locale, linked?.title)}
                    </option>
                  )}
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
                  disabled={!conversation}
                  onChange={(e) => setSender(e.target.value)}
                >
                  {!conversation && <option value="">{t.choose}</option>}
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
                  onChange={setPlacement}
                />
              </details>
            </div>
            {follow && !linked && (
              <p className="studio-hint">
                {say(
                  locale,
                  "Choisissez une conversation ou écrivez après un bloc Début de conversation.",
                  "Select a conversation or write after a Start conversation block.",
                )}
              </p>
            )}
            <Field label={t.text}>
              <textarea
                required
                placeholder={s.placeholder}
                rows={2}
                maxLength={batch ? 400000 : 8000}
                value={text}
                onChange={(e) => setText(e.target.value)}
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
                onChange={(e) => setBatch(e.target.checked)}
              />
              {t.batch}
            </label>
            <button
              type="submit"
              disabled={!senderId}
              className="studio-primary"
            >
              {batch ? t.sendMany : t.send}
              <CornerDownLeft size={15} />
            </button>
          </div>
        </form>
      )}
    </details>
  );
}
