import { X } from "lucide-react";
import { exportScene } from "./use-scene-session";
import type { StudioEditor } from "./use-studio-editor";
export function StudioAlerts({ editor }: { editor: StudioEditor }) {
  const {
    t,
    recovery,
    view,
    message,
    resolveRecovery,
    setMessage,
    session,
    currentSource,
    exportCurrent,
    reloadOnline,
  } = editor;
  return (
    <>
      {(recovery ||
        view.status === "offline" ||
        view.status === "conflict" ||
        view.status === "invalid" ||
        view.localError ||
        message) && (
        <div className="studio-alerts">
          {recovery && (
            <div className="studio-notice" role="alert">
              <strong>{t.recovery}</strong>
              <p>{t.recoverHint}</p>
              <button
                className="studio-primary"
                onClick={async () => {
                  if (!(await resolveRecovery(true))) setMessage(t.invalid);
                }}
              >
                {t.restore}
              </button>
              <button
                className="studio-text-button"
                onClick={() => void resolveRecovery(false)}
              >
                {t.discard}
              </button>
              <button
                className="studio-text-button"
                onClick={() =>
                  exportScene(currentSource, recovery.document, {
                    pending: recovery.pending,
                  })
                }
              >
                {t.export}
              </button>
            </div>
          )}
          {["offline", "conflict", "invalid"].includes(view.status) && (
            <div className="studio-notice" role="alert">
              <p>
                {view.status === "conflict"
                  ? t.conflict
                  : view.status === "invalid"
                    ? t.invalid
                    : t.offline}
              </p>
              {view.status === "offline" && (
                <button
                  className="studio-text-button"
                  onClick={() => void session.flush()}
                >
                  {t.retry}
                </button>
              )}
              <button className="studio-text-button" onClick={exportCurrent}>
                {t.export}
              </button>
              {view.status !== "offline" && (
                <button className="studio-text-button" onClick={reloadOnline}>
                  {t.reload}
                </button>
              )}
            </div>
          )}
          {view.localError && (
            <p className="studio-notice" role="alert">
              {t.localError}
            </p>
          )}
          {message && (
            <p className="studio-notice" role="alert">
              {message}
              <button
                className="studio-icon"
                aria-label={t.close}
                onClick={() => setMessage("")}
              >
                <X size={15} />
              </button>
            </p>
          )}
        </div>
      )}
    </>
  );
}
