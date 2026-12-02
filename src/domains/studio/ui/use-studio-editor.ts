"use client";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import type { JsonValue } from "@/core/shared/json";
import type { NarrativeBlock } from "@/core/story/schema";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import type { StudioCommand } from "../model/commands";
import { copyBlocks } from "../model/clipboard";
import { sceneProblems } from "../model/projection";
import { writeMessages, type WritingInput } from "../model/writing";
import { studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel } from "./labels";
import { useSceneSession, exportScene } from "./use-scene-session";
import { studioRecovery } from "@/infrastructure/indexed-db/studio-recovery";
import type { BlockDraft } from "./inspector";
import type { ImageUploadHandler } from "./blocks/shared";
import { uploadPrivateImage } from "@/domains/stories/ui/private-image-upload";
import { studioMediaSnapshot } from "../model/media-snapshot";
const mediaSubscribe = (fn: () => void) => {
  const media = window.matchMedia("(max-width: 767px)");
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
};
const mediaSnapshot = () => window.matchMedia("(max-width: 767px)").matches;
const compactSubscribe = (fn: () => void) => {
  const media = window.matchMedia("(max-width: 1199px)");
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
};
const compactSnapshot = () => window.matchMedia("(max-width: 1199px)").matches;
const serverMedia = () => false;
export function useStudioEditor({
  source,
  ownerId,
  locale,
}: {
  source: StudioScene;
  ownerId: string;
  locale: Locale;
}) {
  const t = studioCopy(locale),
    { session, view, recovery, ready, resolveRecovery } = useSceneSession(
      source,
      ownerId,
      locale,
    ),
    document = view.document;
  const narrow = useSyncExternalStore(
    mediaSubscribe,
    mediaSnapshot,
    serverMedia,
  );
  const small = useSyncExternalStore(
    compactSubscribe,
    compactSnapshot,
    serverMedia,
  );
  const [preferredView, setPreferredView] = useState<
      "auto" | "canvas" | "sequence"
    >("auto"),
    mode =
      preferredView === "auto"
        ? narrow
          ? "sequence"
          : "canvas"
        : preferredView;
  const [selection, setSelection] = useState<string[]>([]),
    [creation, setCreation] = useState<BlockDraft | null>(null),
    [insertion, setInsertion] = useState<{
      blockId: string;
      portId: string;
    } | null>(null);
  const [left, setLeft] = useState<"library" | "scenes" | null>("library"),
    [right, setRight] = useState(true),
    [mobilePanel, setMobilePanel] = useState<
      "library" | "scenes" | "inspector" | null
    >(null);
  const [properties, setProperties] = useState<JsonValue | null>(null),
    [writerDraft, setWriterDraft] = useState<WritingInput | null>(null),
    [formEpoch, setFormEpoch] = useState(0),
    [message, setMessage] = useState("");
  const [query, setQuery] = useState(""),
    [fitSignal, setFitSignal] = useState(0),
    [reveal, setReveal] = useState<{ id: string; serial: number } | null>(null),
    [trail, setTrail] = useState<readonly string[]>([]),
    [checksOpen, setChecksOpen] = useState(false);
  const clipboardRef = useRef<unknown>(null),
    leavingRef = useRef(false),
    rootRef = useRef<HTMLElement>(null);
  const [closed, setClosed] = useState(false);
  async function reloadOnline() {
    if (window.confirm(t.confirmReload)) {
      await studioRecovery.remove(session.sessionId).catch(() => undefined);
      leavingRef.current = true;
      window.location.reload();
    }
  }
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("unsent-session");
    channel.onmessage = (e) => {
      if (e.data?.type === "sign-out" && e.data.ownerId === ownerId) {
        session.close();
        leavingRef.current = true;
        setClosed(true);
      }
    };
    return () => channel.close();
  }, [session, ownerId]);
  const [importingImage, setImportingImage] = useState(false);
  const uploadImage: ImageUploadHandler = async (selection, commandId) => {
    setImportingImage(true);
    try {
      return await session.importResource(async (revision, current, base) => {
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(studioMediaSnapshot(current, base)),
        );
        const fingerprint = Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
        return uploadPrivateImage({
          locale,
          storyId: source.context.storyId,
          revision,
          commandId,
          selection,
          scene: { id: source.scene.id, fingerprint },
        });
      });
    } finally {
      setImportingImage(false);
    }
  };
  const formDirty = properties !== null || writerDraft !== null;
  const editingSource = session.source;
  const currentSource = useMemo(
    () => ({
      ...editingSource,
      scene: { ...editingSource.scene, graph: document.graph },
      context: {
        ...editingSource.context,
        chapters: editingSource.context.chapters.map((c) => ({
          ...c,
          scenes: c.scenes.map((s) =>
            s.id === editingSource.scene.id
              ? { ...s, blockIds: document.graph.blocks.map((b) => b.id) }
              : s,
          ),
        })),
      },
    }),
    [editingSource, document.graph],
  );
  const selected = document.graph.blocks.find((b) => b.id === selection.at(-1)),
    problems = useMemo(() => sceneProblems(document.graph), [document.graph]);
  useEffect(() => {
    const unload = (e: BeforeUnloadEvent) => {
      if (
        !leavingRef.current &&
        (session.getSnapshot().dirty ||
          session.getSnapshot().localPending ||
          formDirty)
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => window.removeEventListener("beforeunload", unload);
  }, [session, formDirty]);
  useEffect(() => {
    if (!small || !mobilePanel) return;
    const previous = window.document.activeElement;
    const panel =
      rootRef.current?.querySelector<HTMLElement>('[role="dialog"]');
    panel
      ?.querySelector<HTMLElement>("button,input,select,textarea,a[href]")
      ?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [small, mobilePanel]);
  function discardForm() {
    if (formDirty && !window.confirm(t.confirmForm)) return false;
    if (formDirty) {
      setProperties(null);
      setWriterDraft(null);
      setFormEpoch((n) => n + 1);
    }
    return true;
  }
  function canNavigate() {
    return (
      (!formDirty || window.confirm(t.confirmForm)) &&
      (!(view.dirty || view.localPending) || window.confirm(t.confirmLeave))
    );
  }
  function error(code: string | undefined) {
    setMessage(
      code === "studio.incoming_reference"
        ? t.referenced
        : code?.includes("ambiguous")
          ? t.ambiguous
          : code?.includes("clipboard")
            ? t.clipboardError
            : code?.includes("port") || code?.includes("edge")
              ? t.connectionError
              : t.invalid,
    );
  }
  function select(ids: string[], show = true) {
    if (
      ids.length === selection.length &&
      ids.every((id) => selection.includes(id))
    ) {
      if (show && ids.length) {
        setRight(true);
        if (small) setMobilePanel("inspector");
      }
      return;
    }
    if (!discardForm()) return;
    setSelection(ids);
    setCreation(null);
    setMessage("");
    if (show && ids.length) {
      setRight(true);
      if (small) setMobilePanel("inspector");
    }
  }
  function command(value: StudioCommand) {
    if (value.type !== "layout" && !discardForm()) return false;
    const result = session.command(value);
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return false;
    }
    setMessage("");
    return true;
  }
  function create(type: string, position?: { x: number; y: number }) {
    if (!blockContribution(type) || !discardForm()) return;
    const point = insertion
      ? document.layout.nodes.find((p) => p.id === insertion.blockId)
      : undefined;
    setCreation({
      id: crypto.randomUUID(),
      type,
      position: position ?? {
        x: Math.min(990000, (point?.x ?? 0) + 360),
        y: point?.y ?? Math.min(990000, document.graph.blocks.length * 180),
      },
      ...(insertion ? { after: insertion } : {}),
    });
    setInsertion(null);
    setProperties(null);
    setRight(true);
    if (small) setMobilePanel("inspector");
    setMessage("");
  }
  function insert(blockId: string, portId: string) {
    if (!discardForm()) return;
    setInsertion({ blockId, portId });
    setLeft("library");
    if (small) setMobilePanel("library");
  }
  function apply(block: NarrativeBlock) {
    const result = session.command(
      creation
        ? {
            type: "block.add",
            block,
            position: { id: block.id, ...creation.position },
            ...(creation.after ? { after: creation.after } : {}),
          }
        : { type: "block.update", block },
    );
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return false;
    }
    setProperties(null);
    setCreation(null);
    setSelection([block.id]);
    setMessage("");
    return true;
  }
  function undo() {
    if (discardForm()) {
      setCreation(null);
      session.undo();
      setSelection([]);
      setMessage("");
    }
  }
  function redo() {
    if (discardForm()) {
      setCreation(null);
      session.redo();
      setSelection([]);
      setMessage("");
    }
  }
  async function copy() {
    if (!selection.length) return;
    const packet = copyBlocks(document, currentSource, selection);
    clipboardRef.current = packet;
    await navigator.clipboard
      ?.writeText(JSON.stringify(packet))
      .catch(() => undefined);
  }
  function pastePacket(packet: unknown) {
    if (!discardForm()) return;
    const result = session.paste(packet);
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return;
    }
    const before = new Set(document.graph.blocks.map((b) => b.id));
    setSelection(
      result.value.graph.blocks
        .filter((b) => !before.has(b.id))
        .map((b) => b.id),
    );
    setMessage("");
  }
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      pastePacket(JSON.parse(text));
    } catch {
      if (clipboardRef.current) pastePacket(clipboardRef.current);
      else setMessage(t.clipboardError);
    }
  }
  function duplicate() {
    if (selection.length)
      pastePacket(copyBlocks(document, currentSource, selection));
  }
  function remove() {
    if (
      selection.length &&
      discardForm() &&
      window.confirm(t.confirmDelete) &&
      command({ type: "blocks.remove", ids: selection })
    ) {
      setSelection([]);
      setCreation(null);
    }
  }
  function revealBlock(id: string) {
    select([id], false);
    setReveal((previous) => ({ id, serial: (previous?.serial ?? 0) + 1 }));
    setTrail([id]);
    setQuery("");
  }
  function write(input: WritingInput) {
    const result = writeMessages(document, currentSource, input, () =>
      crypto.randomUUID(),
    );
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return false;
    }
    const accepted = session.replace(result.value);
    if (!accepted.ok) {
      error(accepted.diagnostics[0]?.code);
      return false;
    }
    setMessage("");
    setSelection([result.value.graph.blocks.at(-1)!.id]);
    return true;
  }
  function openLeft(panel: "library" | "scenes") {
    if (!discardForm()) return;
    if (small) setMobilePanel(mobilePanel === panel ? null : panel);
    else setLeft(left === panel ? null : panel);
  }
  function closePanel() {
    if (discardForm()) {
      setMobilePanel(null);
      if (!small) setRight(false);
      setCreation(null);
    }
  }
  function keyDown(e: KeyboardEvent<HTMLElement>) {
    if (small && mobilePanel && e.key === "Tab") {
      const panel =
        rootRef.current?.querySelector<HTMLElement>('[role="dialog"]');
      const items = Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],summary,input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ) ?? [],
      ).filter((element) => element.getClientRects().length > 0);
      if (items?.length) {
        const first = items[0]!,
          last = items[items.length - 1]!;
        if (e.shiftKey && window.document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && window.document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    if (e.key === "Escape" && mobilePanel) {
      e.preventDefault();
      closePanel();
      return;
    }
    if (
      (e.target as HTMLElement).closest(
        "input,textarea,select,[contenteditable=true]",
      )
    )
      return;
    const modifier = e.metaKey || e.ctrlKey,
      key = e.key.toLowerCase();
    if (modifier && ["z", "y", "c", "v", "d", "a"].includes(key)) {
      e.preventDefault();
      if (key === "z") {
        if (e.shiftKey) redo();
        else undo();
      } else if (key === "y") redo();
      else if (key === "c") void copy();
      else if (key === "v") void paste();
      else if (key === "d") duplicate();
      else
        select(
          document.graph.blocks.map((b) => b.id),
          false,
        );
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    }
  }
  const leftPanel = small
      ? mobilePanel === "library" || mobilePanel === "scenes"
        ? mobilePanel
        : null
      : left,
    showRight = small ? mobilePanel === "inspector" : right,
    modal = small && mobilePanel !== null;
  const searchResults = query
    ? document.graph.blocks
        .filter((b) =>
          blockLabel(b, currentSource, locale)
            .toLocaleLowerCase(locale)
            .includes(query.toLocaleLowerCase(locale)),
        )
        .slice(0, 40)
    : [];
  const inspectorKey = `${creation?.id ?? selected?.id ?? "none"}:${creation ? "new" : JSON.stringify(selected?.config)}:${formEpoch}`;
  return {
    t,
    locale,
    source,
    session,
    view,
    recovery,
    ready,
    resolveRecovery,
    small,
    narrow,
    mode,
    selection,
    creation,
    currentSource,
    uploadImage,
    importingImage,
    document,
    selected,
    problems,
    leftPanel,
    showRight,
    modal,
    query,
    fitSignal,
    reveal,
    trail,
    formEpoch,
    inspectorKey,
    message,
    properties,
    checksOpen,
    rootRef,
    reloadOnline,
    closed,
    canNavigate,
    discardForm,
    command,
    create,
    insert,
    apply,
    undo,
    redo,
    copy,
    paste,
    duplicate,
    remove,
    revealBlock,
    write,
    openLeft,
    closePanel,
    keyDown,
    setPreferredView,
    setFitSignal,
    setMobilePanel,
    setRight,
    setMessage,
    setQuery,
    setLeft,
    setInsertion,
    setTrail,
    setWriterDraft,
    exportCurrent: () =>
      exportScene(currentSource, document, { properties, writer: writerDraft }),
    setProperties,
    setChecksOpen,
    searchResults,
    select,
  };
}
export type StudioEditor = Omit<ReturnType<typeof useStudioEditor>, "rootRef">;
