import { useState, useRef, type ReactNode } from "react";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { Locale } from "@/i18n/locales";
import { StudioDialog } from "./studio-dialog";
import { studioCopy } from "./copy";
import { projectError } from "./project-panel-types";

export function ProjectFormDialog({
  locale,
  title,
  onClose,
  onSave,
  children,
  submitLabel,
  danger = false,
  disabled = false,
}: {
  locale: Locale;
  title: string;
  onClose: () => void;
  onSave: () => Promise<void | false>;
  children: ReactNode;
  submitLabel?: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = storyCopy(locale);
  async function submit() {
    if (running.current || disabled) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      if ((await onSave()) !== false) onClose();
    } catch (e) {
      setError(projectError(e, locale));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return (
    <StudioDialog
      locale={locale}
      title={title}
      onClose={onClose}
      busy={busy}
      focusHeading
    >
      <form
        className="studio-project-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={busy}>{children}</fieldset>
        {error && (
          <p className="studio-notice" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="studio-secondary"
            disabled={busy}
            onClick={onClose}
          >
            {studioCopy(locale).cancel}
          </button>
          <button
            type="submit"
            className={danger ? "project-danger" : "studio-primary"}
            disabled={busy || disabled}
          >
            {busy ? t.saving : (submitLabel ?? t.save)}
          </button>
        </footer>
      </form>
    </StudioDialog>
  );
}
