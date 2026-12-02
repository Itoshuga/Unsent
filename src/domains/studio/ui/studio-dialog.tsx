"use client";
import { useLayoutEffect, useRef, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { studioCopy } from "./copy";
export function StudioDialog({
  title,
  locale,
  children,
  onClose,
  busy = false,
  focusHeading = false,
}: {
  title: string;
  locale: Locale;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  focusHeading?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    id = useId();
  useLayoutEffect(() => {
    const el = dialog.current,
      previous = document.activeElement;
    el?.showModal();
    const first = focusHeading
      ? el?.querySelector<HTMLElement>("h2")
      : (el?.querySelector<HTMLElement>(
          'input:not([type="hidden"]),select,textarea',
        ) ?? el?.querySelector<HTMLElement>("button"));
    first?.focus({ preventScroll: true });
    return () => {
      el?.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [focusHeading]);
  return (
    <dialog
      ref={dialog}
      className="studio-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const r = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        )
          onClose();
      }}
    >
      <header className="studio-panel-heading">
        <h2 id={id} tabIndex={focusHeading ? -1 : undefined}>
          {title}
        </h2>
        <button
          className="studio-icon"
          type="button"
          aria-label={studioCopy(locale).close}
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
