"use client";

import {
  startTransition,
  useActionState,
  useId,
  useState,
  type RefObject,
} from "react";
import { ChevronDown, LockKeyhole, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { localeNames, locales, type Locale } from "@/i18n/locales";
import { storyCopy } from "./copy";
import { libraryCopy } from "./library-copy";
import type { MutationAction, MutationState } from "./mutation-form";

export function CreateStoryDialog({
  locale,
  dialogRef,
  action,
  onClose,
}: {
  locale: Locale;
  dialogRef: RefObject<HTMLDialogElement | null>;
  action: MutationAction;
  onClose: () => void;
}) {
  const t = storyCopy(locale),
    l = libraryCopy(locale),
    id = useId();
  const router = useRouter();
  const [language, setLanguage] = useState<string>(locale);
  // Keep the command stable when an unsuccessful action refreshes server props.
  const [boundAction] = useState(() => action);
  const [state, submit, pending] = useActionState(
    async (previous: MutationState, form: FormData): Promise<MutationState> => {
      for (const [name, fallback] of [
        ["playerName", t.player],
        ["chapterTitle", t.chapter],
        ["sceneTitle", t.scene],
      ] as const) {
        if (!String(form.get(name) ?? "").trim()) form.set(name, fallback);
      }
      try {
        const result = await boundAction(previous, form);
        if (result.destination) router.push(result.destination);
        return result;
      } catch {
        return { error: "unavailable" };
      }
    },
    {},
  );
  const close = () => {
    if (!pending) dialogRef.current?.close();
  };
  return (
    <dialog
      ref={dialogRef}
      className="story-create-dialog"
      onClose={onClose}
      aria-labelledby={`${id}-heading`}
      aria-describedby={`${id}-intro`}
      onCancel={(event) => {
        if (pending) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          close();
      }}
    >
      <div className="story-create-inner">
        <div className="story-create-heading">
          <div>
            <p className="library-eyebrow">{l.eyebrow}</p>
            <h2 id={`${id}-heading`}>{l.newStory}</h2>
          </div>
          <button
            type="button"
            className="library-icon-button"
            aria-label={l.close}
            onClick={close}
            disabled={pending}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p id={`${id}-intro`} className="story-create-intro">
          {l.createIntro}
        </p>
        <form
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(() => submit(form));
          }}
        >
          <fieldset className="story-create-fields" disabled={pending}>
            <div className="field">
              <label htmlFor={`${id}-title`}>{t.titleField}</label>
              <input
                autoFocus
                id={`${id}-title`}
                name="title"
                required
                maxLength={200}
                placeholder={l.titlePlaceholder}
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor={`${id}-language`}>{l.language}</label>
              <select
                id={`${id}-language`}
                name={language === "other" ? undefined : "language"}
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                {locales.map((value) => (
                  <option key={value} value={value}>
                    {localeNames[value]}
                  </option>
                ))}
                <option value="other">{l.otherLanguage}</option>
              </select>
            </div>
            {language === "other" && (
              <div className="field">
                <label htmlFor={`${id}-language-code`}>{l.languageCode}</label>
                <input
                  id={`${id}-language-code`}
                  name="language"
                  required
                  maxLength={64}
                  aria-describedby={`${id}-language-hint`}
                  autoCapitalize="none"
                  spellCheck={false}
                />
                <p className="field-hint" id={`${id}-language-hint`}>
                  {l.languageHint}
                </p>
              </div>
            )}
            <details className="story-create-options">
              <summary>
                {l.startingPoint}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <p>{l.startingPointHint}</p>
              <div className="story-create-option-fields">
                {[
                  {
                    name: "playerName",
                    label: t.playerName,
                    value: t.player,
                    max: 80,
                  },
                  {
                    name: "chapterTitle",
                    label: t.chapterTitle,
                    value: t.chapter,
                    max: 200,
                  },
                  {
                    name: "sceneTitle",
                    label: t.sceneTitle,
                    value: t.scene,
                    max: 200,
                  },
                ].map((field) => (
                  <div className="field" key={field.name}>
                    <label htmlFor={`${id}-${field.name}`}>{field.label}</label>
                    <input
                      id={`${id}-${field.name}`}
                      name={field.name}
                      defaultValue={field.value}
                      placeholder={field.value}
                      maxLength={field.max}
                    />
                  </div>
                ))}
              </div>
            </details>
          </fieldset>
          {state.error && (
            <p className="notice notice-error" role="alert">
              {t.errors[state.error]}
            </p>
          )}
          <p className="story-create-privacy">
            <LockKeyhole size={14} aria-hidden="true" />
            {l.createPrivacy}
          </p>
          <div className="story-create-actions">
            <button
              type="button"
              className="library-secondary-button"
              onClick={close}
              disabled={pending}
            >
              {l.cancel}
            </button>
            <button
              type="submit"
              className="library-primary-button"
              disabled={pending}
            >
              <Plus size={17} aria-hidden="true" />
              {pending ? l.creating : t.newStory}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
