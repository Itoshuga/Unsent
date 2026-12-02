"use client";

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import type { JsonValue } from "@/core/shared/json";
import { configureBlock } from "../model/block-editing";
import { ports } from "../model/commands";
import { sequencePath } from "../model/projection";
import { saveStudioPreferences } from "@/domains/preferences/studio-actions";
import type { EditorPlacement } from "@/domains/preferences/model/studio-preferences";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import type { StudioCommand } from "../model/commands";
import { copyBlocks } from "../model/clipboard";
import { sceneProblems } from "../model/projection";
import { writeMessages, type WritingInput } from "../model/writing";
import { studioCopy } from "./copy";
import { blockContribution } from "./blocks/registry";
import { blockLabel } from "./labels";
import { useStudioResources } from "./use-studio-resources";
import { useSceneSession, exportScene } from "./use-scene-session";
import { studioRecovery } from "@/infrastructure/indexed-db/studio-recovery";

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
  initialPlacement,
}: {
  source: StudioScene;
  ownerId: string;
  locale: Locale;
  initialPlacement: EditorPlacement;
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
    [insertion, setInsertion] = useState<{
      blockId: string;
      portId: string;
    } | null>(null);
  const [left, setLeft] = useState<"library" | "scenes" | null>("library"),
    [right, setRight] = useState(true),
    [mobilePanel, setMobilePanel] = useState<
      "library" | "scenes" | "inspector" | null
    >(null);
  const [pendingImage, setPendingImage] = useState(false);
  const [writerDraft, setWriterDraft] = useState<WritingInput | null>(null),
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
  const [editorPlacement, setEditorPlacement] = useState(initialPlacement);
  const [savingPlacement, setSavingPlacement] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  const canvasApi = useRef<{ center: () => { x: number; y: number } } | null>(
    null,
  );
  async function changePlacement(value: EditorPlacement) {
    if (!discardForm()) return;
    setSavingPlacement(true);
    try {
      const form = new FormData();
      form.set("editorPlacement", value);
      const result = await saveStudioPreferences({}, form);
      if (result.status !== "saved" || !result.value)
        setMessage(studioPreferencesCopy(locale).unavailable);
      else {
        setEditorPlacement(result.value);
        setMobilePanel(null);
        setRight(true);
      }
    } catch {
      setMessage(studioPreferencesCopy(locale).unavailable);
    } finally {
      setSavingPlacement(false);
    }
  }
  const { importingImage, uploadImage, resourceCommand } = useStudioResources(
    session,
    locale,
  );
  const formDirty = pendingImage || writerDraft !== null || importingImage;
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
    if (importingImage) return false;
    if (formDirty && !window.confirm(t.confirmForm)) return false;
    if (formDirty) {
      setPendingImage(false);
      setWriterDraft(null);
      setFormEpoch((n) => n + 1);
    }
    return true;
  }
  function openResources() {
    if (!discardForm()) return;
    setResourcesOpen(true);
    setMobilePanel(null);
  }
  function closeResources() {
    setResourcesOpen(false);
    if (small && editorPlacement === "sidebar" && selected)
      setMobilePanel("inspector");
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
        if (small && editorPlacement === "sidebar") setMobilePanel("inspector");
      }
      return;
    }
    if (!discardForm()) return;
    setSelection(ids);
    setMessage("");
    if (show && ids.length) {
      setRight(true);
      if (small && editorPlacement === "sidebar") setMobilePanel("inspector");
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
  function create(
    type: string,
    position?: { x: number; y: number },
    target?: {
      after?: { blockId: string; portId: string };
      before?: { blockId: string };
    },
  ) {
    const contribution = blockContribution(type);
    if (!contribution || !discardForm()) return;
    session.finishEdit();
    const current = session.getSnapshot().document,
      id = crypto.randomUUID();
    const block = configureBlock(
      { id, type, version: 1, config: {} },
      contribution.defaults(session.source),
      session.source,
      current.graph,
    );
    let placement = target ?? (insertion ? { after: insertion } : undefined);
    if (!placement && mode === "sequence") {
      const path = sequencePath(
        current.graph,
        trail.at(-1) ?? current.graph.entryBlockId,
      );
      const previous =
        current.graph.blocks.find((b) => b.id === selection.at(-1)) ??
        current.graph.blocks.find((b) => b.id === path.ids.at(-1));
      if (previous && ports(previous).length === 1)
        placement = {
          after: { blockId: previous.id, portId: ports(previous)[0]!.id },
        };
    }
    const point = placement?.after
      ? current.layout.nodes.find((n) => n.id === placement.after!.blockId)
      : undefined;
    const center = canvasApi.current?.center() ?? { x: 80, y: 80 };
    let at =
      position ??
      (point
        ? { x: point.x + 420, y: point.y }
        : mode === "canvas"
          ? center
          : { x: 48, y: Math.min(990000, current.graph.blocks.length * 220) });
    if (!position && !point) {
      for (
        let offset = 0;
        offset < 100 &&
        current.layout.nodes.some(
          (n) => Math.abs(n.x - at.x) < 32 && Math.abs(n.y - at.y) < 32,
        );
        offset++
      )
        at = { x: at.x + 36, y: at.y + 36 };
    }
    at = {
      x: Math.max(-990000, Math.min(990000, at.x)),
      y: Math.max(-990000, Math.min(990000, at.y)),
    };
    let result = session.command({
      type: "block.add",
      block,
      position: { id, ...at },
      ...placement,
    });
    if (
      !result.ok &&
      result.diagnostics.some((d) => d.code === "studio.insertion_ambiguous")
    ) {
      result = session.command({
        type: "block.add",
        block,
        position: { id, ...at },
      });
      if (result.ok) setMessage(studioPreferencesCopy(locale).independent);
    } else setMessage("");
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return;
    }
    setInsertion(null);
    setSelection([id]);
    setRight(true);
    if (small)
      setMobilePanel(editorPlacement === "sidebar" ? "inspector" : null);
    if (
      mode === "sequence" &&
      !sequencePath(
        result.value.graph,
        trail.at(-1) ?? result.value.graph.entryBlockId,
      ).ids.includes(id)
    )
      setTrail([...trail, id]);
    if (mode === "canvas" && !position)
      setReveal((previous) => ({ id, serial: (previous?.serial ?? 0) + 1 }));
  }
  function changeMode(next: "canvas" | "sequence") {
    if (!discardForm()) return;
    if (
      next === "sequence" &&
      selected &&
      !sequencePath(
        document.graph,
        trail.at(-1) ?? document.graph.entryBlockId,
      ).ids.includes(selected.id)
    )
      setTrail([...trail, selected.id]);
    setPreferredView(next);
  }
  function insert(blockId: string, portId: string) {
    if (!discardForm()) return;
    setInsertion({ blockId, portId });
    setLeft("library");
    if (small) setMobilePanel("library");
  }
  const editBlock = useCallback(
    (id: string, config: JsonValue) => {
      const current = session.getSnapshot().document,
        block = current.graph.blocks.find((b) => b.id === id);
      if (!block) return;
      const result = session.command(
        {
          type: "block.update",
          block: configureBlock(block, config, session.source, current.graph),
        },
        id,
      );
      if (!result.ok) setMessage(studioCopy(locale).invalid);
    },
    [session, locale],
  );
  const finishEdit = useCallback(() => session.finishEdit(), [session]);
  function undo() {
    if (discardForm()) {
      session.undo();
      const ids = new Set(
        session.getSnapshot().document.graph.blocks.map((b) => b.id),
      );
      setSelection((previous) => previous.filter((id) => ids.has(id)));
      setMessage("");
    }
  }
  function redo() {
    if (discardForm()) {
      session.redo();
      const ids = new Set(
        session.getSnapshot().document.graph.blocks.map((b) => b.id),
      );
      setSelection((previous) => previous.filter((id) => ids.has(id)));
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
    }
  }
  function revealBlock(id: string) {
    select([id], true);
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
      if (!small || editorPlacement !== "sidebar") setRight(false);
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
    showRight =
      editorPlacement === "sidebar" &&
      (small ? mobilePanel === "inspector" : right),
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
  const inspectorKey = `${selected?.id ?? "none"}:${formEpoch}`;
  const inlineEditing = editorPlacement === "inline" && right;
  const dialogEditing = editorPlacement === "dialog" && right && !!selected;
  const blockEditing = {
    onClose: closePanel,
    activeId: inlineEditing ? (selected?.id ?? null) : null,
    onChange: editBlock,
    onFocus: finishEdit,
    onImagePending: setPendingImage,
    uploadImage,
    importingImage,
    openResources,
  };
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
    currentSource,
    uploadImage,
    importingImage,
    document,
    selected,
    problems,
    leftPanel,
    showRight,
    editorOpen: small && editorPlacement === "sidebar" ? showRight : right,
    modal,
    query,
    fitSignal,
    reveal,
    trail,
    formEpoch,
    inspectorKey,
    editorPlacement,
    changePlacement,
    savingPlacement,
    canvasApi,
    blockEditing,
    dialogEditing,
    resourcesOpen,
    closeResources,
    resourceCommand,
    setResourcesOpen,
    openResources,
    message,
    checksOpen,
    rootRef,
    reloadOnline,
    closed,
    canNavigate,
    discardForm,
    command,
    create,
    insert,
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
    setPreferredView: changeMode,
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
      exportScene(currentSource, document, {
        pendingImage,
        writer: writerDraft,
      }),
    setChecksOpen,
    searchResults,
    select,
  };
}
export type StudioEditor = Omit<ReturnType<typeof useStudioEditor>, "rootRef">;
