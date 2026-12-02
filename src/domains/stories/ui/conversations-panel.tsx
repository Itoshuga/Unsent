import { randomUUID } from "node:crypto";
import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import type { Field } from "./mutation-form";
import { storyCopy } from "./copy";
import { workspaceCopy } from "./workspace-copy";
import { DeleteEntity, EditorForm, type EditorContext } from "./editor-context";
import { ProjectDialog } from "./project-dialog";
import { PanelHeading, ProjectEmpty } from "./project-components";
export function ConversationsPanel({ context }: { context: EditorContext }) {
  const { draft, locale } = context,
    t = storyCopy(locale),
    w = workspaceCopy(locale);
  const fields = (
    title = "",
    kind = "private",
    participants: readonly string[] = [draft.settings.playerCharacterId],
  ): Field[] => [
    {
      name: "title",
      label: t.titleField,
      value: title,
      required: true,
      maxLength: 120,
    },
    {
      name: "kind",
      label: t.kind,
      type: "select",
      value: kind,
      options: [
        { value: "private", label: t.private },
        { value: "group", label: t.group },
      ],
    },
    {
      name: "participantIds",
      label: t.participants,
      type: "checklist",
      value: participants,
      options: draft.characters.map((c) => ({
        value: c.id,
        label: c.displayName,
      })),
      hint: t.conversationHint,
    },
  ];
  return (
    <>
      <PanelHeading
        title={t.conversations}
        description={w.conversationsIntro}
        action={
          draft.characters.length >= 2 && (
            <ProjectDialog
              locale={locale}
              label={t.newConversation}
              title={t.newConversation}
              primary
            >
              <EditorForm
                context={context}
                kind="conversation.save"
                id={randomUUID()}
                fields={fields()}
                label={t.add}
              />
            </ProjectDialog>
          )
        }
      />
      {!draft.conversations.length && (
        <ProjectEmpty title={w.emptyConversations}>
          <p>{t.noConversations}</p>
          {draft.characters.length < 2 && (
            <Link
              className="project-button"
              href={`/${locale}/stories/${draft.storyId}?view=characters`}
            >
              {t.newCharacter}
            </Link>
          )}
        </ProjectEmpty>
      )}
      <div className="project-entity-grid">
        {draft.conversations.map((c) => (
          <section className="author-section project-entity" key={c.id}>
            <header>
              <span className="project-entity-icon">
                <MessagesSquare size={22} strokeWidth={1.4} />
              </span>
              <div>
                <h3>{c.title}</h3>
                <p className="project-entity-note">
                  {c.kind === "private" ? t.private : t.group} ·{" "}
                  {c.participantIds.length} {w.participants}
                </p>
              </div>
            </header>
            <div className="project-participants">
              {c.participantIds.map((id) => (
                <span key={id}>
                  {draft.characters.find((p) => p.id === id)?.displayName}
                </span>
              ))}
            </div>
            <footer>
              <ProjectDialog
                locale={locale}
                label={t.edit}
                title={`${t.edit} · ${c.title}`}
              >
                <EditorForm
                  context={context}
                  kind="conversation.save"
                  id={c.id}
                  fields={fields(c.title, c.kind, c.participantIds)}
                />
              </ProjectDialog>
              <DeleteEntity
                context={context}
                kind="conversation.delete"
                id={c.id}
              />
            </footer>
          </section>
        ))}
      </div>
    </>
  );
}
