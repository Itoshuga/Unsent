"use client";
import "./editing.css";
import "./workspace-shell.css";
import { useState } from "react";
import { StudioPreview } from "./preview";
import Link from "next/link";
import type { EditorPlacement } from "@/domains/preferences/model/studio-preferences";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import { useStudioViewport } from "./use-studio-viewport";
import { useStudioEditor } from "./use-studio-editor";
import { StudioToolbar } from "./studio-toolbar";
import { StudioAlerts } from "./studio-alerts";
import { StudioWorkspace } from "./studio-workspace";
import { StudioFooter } from "./studio-footer";
export function Studio(props: {
  source: StudioScene;
  initialPlacement: EditorPlacement;
  initialPanel?: "scenes" | undefined;
  ownerId: string;
  locale: Locale;
}) {
  const { rootRef, ...editor } = useStudioEditor(props);
  const viewport = useStudioViewport();
  const [preview, setPreview] = useState(false);
  if (editor.closed)
    return (
      <main id="content" className="studio-loading">
        <Link
          className="button button-primary"
          href={`/${props.locale}/sign-in`}
        >
          {props.locale === "fr"
            ? "Session fermée · Se connecter"
            : "Session closed · Sign in"}
        </Link>
      </main>
    );
  return (
    <>
      <main
        ref={rootRef}
        inert={editor.projectBusy}
        id="content"
        style={viewport.style}
        data-keyboard={viewport.keyboard}
        className={`studio-app ${editor.leftPanel ? "has-left" : ""} ${editor.showRight ? "has-right" : ""}`}
        tabIndex={-1}
        onKeyDown={editor.keyDown}
      >
        <StudioToolbar editor={editor} onPreview={() => setPreview(true)} />
        <StudioAlerts editor={editor} />
        <StudioWorkspace editor={editor} />
        <StudioFooter editor={editor} />
      </main>
      {preview && (
        <StudioPreview
          editor={editor}
          ownerId={props.ownerId}
          onClose={() => setPreview(false)}
        />
      )}
    </>
  );
}
