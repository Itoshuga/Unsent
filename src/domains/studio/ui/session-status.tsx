import { CloudCheck, CloudUpload, CloudOff, LoaderCircle } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { SessionView } from "../application/scene-session";
import { studioCopy } from "./copy";
export function SaveIndicator({
  view,
  locale,
}: {
  view: SessionView;
  locale: Locale;
}) {
  const busy =
    view.status === "saving" || (view.localPending && view.status === "ready");
  const t = studioCopy(locale),
    Icon = busy
      ? LoaderCircle
      : view.status === "offline"
        ? CloudOff
        : view.dirty
          ? CloudUpload
          : CloudCheck;
  const label =
    view.status === "conflict"
      ? t.conflict
      : view.status === "invalid"
        ? t.invalid
        : view.status === "offline"
          ? t.offline
          : busy
            ? t.saving
            : view.dirty
              ? t.dirty
              : t.saved;
  return (
    <span
      className="studio-save-status"
      data-state={busy ? "saving" : view.status}
      title={label}
      role="status"
      aria-label={t.status}
    >
      <Icon className={busy ? "is-saving" : ""} size={16} />
      <span>{label}</span>
    </span>
  );
}
