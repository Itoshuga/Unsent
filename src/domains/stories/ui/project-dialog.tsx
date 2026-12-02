"use client";
import {
  useId,
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { Plus, X } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { workspaceCopy } from "./workspace-copy";
export function ProjectDialog({
  locale,
  label,
  title,
  children,
  primary = false,
  danger = false,
}: {
  locale: Locale;
  label: string;
  title: string;
  children: ReactNode;
  primary?: boolean;
  danger?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    id = useId(),
    t = workspaceCopy(locale);
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open || !dialog.current) return;
    dialog.current.showModal();
    dialog.current
      .querySelector<HTMLElement>('input:not([type="hidden"]),select,textarea')
      ?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setBusy(!!dialog.current?.querySelector('form[aria-busy="true"]')),
    );
    if (dialog.current)
      observer.observe(dialog.current, {
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-busy"],
      });
    return () => observer.disconnect();
  }, []);
  const close = () => {
    if (!dialog.current?.querySelector('form[aria-busy="true"]'))
      dialog.current?.close();
  };
  return (
    <>
      <button
        ref={trigger}
        className={`project-button ${primary ? "is-primary" : ""} ${danger ? "is-danger" : ""}`}
        type="button"
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        {primary && <Plus size={16} aria-hidden="true" />}
        {label}
      </button>
      <dialog
        ref={dialog}
        className="project-dialog"
        aria-labelledby={id}
        onCancel={(event) => {
          if (dialog.current?.querySelector('form[aria-busy="true"]'))
            event.preventDefault();
        }}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            close();
        }}
      >
        <div className="project-dialog-inner">
          <header>
            <h2 id={id}>{title}</h2>
            <button
              className="project-icon-button"
              type="button"
              aria-label={t.close}
              disabled={busy}
              onClick={close}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          {mounted && children}
        </div>
      </dialog>
    </>
  );
}
