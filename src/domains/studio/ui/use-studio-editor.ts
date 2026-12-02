"use client";

import type {
  ProjectDialogTarget,
  StudioLeftPanel,
} from "./project-panel-types";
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
import { conversationAtInsertion } from "../model/conversation-context";
import { configureBlock } from "../model/block-editing";
import { ports } from "../model/commands";
import { arrangeGraph, sequencePath } from "../model/projection";
import { saveStudioPreferences } from "@/domains/preferences/studio-actions";
import type { EditorPlacement } from "@/domains/preferences/model/studio-preferences";
import { studioPreferencesCopy } from "@/domains/preferences/studio-copy";
import type { Locale } from "@/i18n/locales";
import type { StudioScene } from "../model/schema";
import type { StudioCommand } from "../model/commands";
import { copyBlocks, type PastePlacement } from "../model/clipboard";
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
type PasteTarget = { position: { x: number; y: number } } | { sequence: true };
export function useStudioEditor({
  source,
  ownerId,
  locale,
  initialPlacement,
  initialPanel,
}: {
  source: StudioScene;
  ownerId: string;
  locale: Locale;
  initialPlacement: EditorPlacement;
  initialPanel?: "scenes" | undefined;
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
  const [left, setLeft] = useState<StudioLeftPanel | null>(
      initialPanel ?? "library",
    ),
    [right, setRight] = useState(true),
    [mobilePanel, setMobilePanel] = useState<
      StudioLeftPanel | "inspector" | null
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
  const [switchingScene, setSwitchingScene] = useState(false);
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
  const [inspectHere, setInspectHere] = useState(false);
  const placement = inspectHere ? "sidebar" : editorPlacement;
  const [savingPlacement, setSavingPlacement] = useState(false);
  const [projectDialog, setProjectDialog] =
    useState<ProjectDialogTarget | null>(null);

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
        setInspectHere(false);
        setMobilePanel(null);
        setRight(true);
      }
    } catch {
      setMessage(studioPreferencesCopy(locale).unavailable);
    } finally {
      setSavingPlacement(false);
    }
  }
  const {
    importingImage,
    uploadImage,
    resourceCommand,
    projectBusy,
    collapsedChapters,
    setChapterOpen,
  } = useStudioResources(session, locale, () => {
    leavingRef.current = true;
  });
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
  const selected =
      selection.length === 1
        ? document.graph.blocks.find((b) => b.id === selection[0])
        : undefined,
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
  // The writer stays mounted across views and panels. Only a pending file
  // belongs to a block form that may be unmounted by this interaction.
  function discardForm() {
    if (importingImage) return false;
    if (pendingImage && !window.confirm(t.confirmForm)) return false;
    if (pendingImage) {
      setPendingImage(false);
      setFormEpoch((n) => n + 1);
    }
    return true;
  }
  function openResources() {
    if (!importingImage) setProjectDialog({ kind: "conversation" });
  }
  async function navigateToScene(id: string) {
    if (
      switchingScene ||
      importingImage ||
      (formDirty && !window.confirm(t.confirmForm))
    )
      return;
    setSwitchingScene(true);
    session.finishEdit();
    try {
      if (!(await session.flushPendingEdits())) {
        const { status } = session.getSnapshot();
        setMessage(
          status === "conflict"
            ? t.conflict
            : status === "invalid"
              ? t.invalid
              : t.offline,
        );
        setSwitchingScene(false);
        return;
      }
      leavingRef.current = true;
      window.location.assign(
        `/${locale}/stories/${source.context.storyId}/studio/${id}?panel=scenes`,
      );
    } catch {
      leavingRef.current = false;
      setSwitchingScene(false);
      setMessage(t.offline);
    }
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
        if (small && placement === "sidebar") setMobilePanel("inspector");
      }
      return true;
    }
    if (!discardForm()) return false;
    setSelection(ids);
    setMessage("");
    if (show && ids.length) {
      setRight(true);
      if (small && placement === "sidebar") setMobilePanel("inspector");
    }
    return true;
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
    let insertionTarget =
      target ?? (insertion ? { after: insertion } : undefined);
    if (!insertionTarget && mode === "sequence") {
      const path = sequencePath(
        current.graph,
        trail.at(-1) ?? current.graph.entryBlockId,
      );
      const previous =
        current.graph.blocks.find((b) => b.id === selection.at(-1)) ??
        current.graph.blocks.find((b) => b.id === path.ids.at(-1));
      if (previous && ports(previous).length === 1)
        insertionTarget = {
          after: { blockId: previous.id, portId: ports(previous)[0]!.id },
        };
    }
    const block = configureBlock(
      { id, type, version: 1, config: {} },
      contribution.defaults(
        session.source,
        conversationAtInsertion(session.source, current.graph, insertionTarget),
        current.graph.blocks.some((b) => b.type === "conversation.start"),
      ),
      session.source,
      current.graph,
    );
    const point = insertionTarget?.after
      ? current.layout.nodes.find(
          (n) => n.id === insertionTarget.after!.blockId,
        )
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
      ...insertionTarget,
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
    if (small) setMobilePanel(placement === "sidebar" ? "inspector" : null);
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
    if (placement === "dialog") setRight(false);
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
  async function copy(ids: readonly string[] = selection) {
    const packet = copyBlocks(
      session.getSnapshot().document,
      session.source,
      ids,
    );
    if (!packet.blocks.length) return;
    clipboardRef.current = packet;
    await navigator.clipboard
      ?.writeText(JSON.stringify(packet))
      .catch(() => undefined);
  }
  function pastePacket(
    packet: unknown,
    target?: PasteTarget,
    duplicateAfter?: string,
  ) {
    if (!discardForm()) return;
    const before = session.getSnapshot().document;
    const sequence = target && "sequence" in target;
    let placement: PastePlacement | undefined;
    let currentStart = before.graph.entryBlockId;
    if (sequence) {
      const existing = new Set(before.graph.blocks.map((block) => block.id));
      currentStart =
        trail.filter((id) => existing.has(id)).at(-1) ?? currentStart;
      const path = sequencePath(before.graph, currentStart);
      const afterBlockId =
        duplicateAfter ?? (path.stop === "end" ? path.ids.at(-1) : undefined);
      if (afterBlockId) placement = { afterBlockId };
    } else if (target && "position" in target) placement = target;
    const result = session.paste(packet, placement);
    if (!result.ok) {
      error(result.diagnostics[0]?.code);
      return;
    }
    const graph = result.value.graph;
    const newIds = graph.blocks
      .slice(before.graph.blocks.length)
      .map((b) => b.id);
    setSelection(newIds);
    setMessage("");
    if (sequence) {
      const visible = new Set(
        sequencePath(graph, currentStart ?? graph.entryBlockId).ids,
      );
      if (!newIds.some((id) => visible.has(id))) {
        const targets = new Set(graph.edges.map((edge) => edge.toBlockId));
        const first = newIds.find((id) => !targets.has(id)) ?? newIds[0]!;
        setTrail((previous) => [...previous, first]);
        setMessage(studioPreferencesCopy(locale).independent);
      }
    }
  }
  async function paste(target?: PasteTarget) {
    // The Studio menu can use its own copy even when the browser restricts clipboard reads.
    if (target && clipboardRef.current) {
      pastePacket(clipboardRef.current, target);
      return;
    }
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      if (clipboardRef.current) pastePacket(clipboardRef.current, target);
      else setMessage(t.clipboardError);
      return;
    }
    try {
      pastePacket(JSON.parse(text), target);
    } catch {
      setMessage(t.clipboardError);
    }
  }
  function duplicate(ids?: readonly string[]) {
    const packet = copyBlocks(
      session.getSnapshot().document,
      session.source,
      ids ?? selection,
    );
    if (!packet.blocks.length) return;
    pastePacket(
      packet,
      ids && mode === "sequence" ? { sequence: true } : undefined,
      ids?.length === 1 ? ids[0] : undefined,
    );
  }
  function remove(ids: readonly string[] = selection) {
    if (
      ids.length &&
      window.confirm(t.confirmDelete) &&
      command({ type: "blocks.remove", ids })
    ) {
      setSelection((previous) => previous.filter((id) => !ids.includes(id)));
    }
  }
  function arrangeCanvas() {
    const graph = session.getSnapshot().document.graph;
    if (
      graph.blocks.length &&
      command({ type: "layout", nodes: arrangeGraph(graph) })
    )
      setFitSignal((serial) => serial + 1);
  }
  function revealBlock(id: string) {
    if (!select([id], true)) return;
    setReveal((previous) => ({ id, serial: (previous?.serial ?? 0) + 1 }));
    if (
      !sequencePath(
        document.graph,
        trail.at(-1) ?? document.graph.entryBlockId,
      ).ids.includes(id)
    )
      setTrail([...trail, id]);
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
  function openLibrary() {
    if (!discardForm()) return;
    setInsertion(null);
    setLeft("library");
    if (small) setMobilePanel("library");
  }
  function toggleInspector() {
    if (showRight) {
      closePanel();
      return;
    }
    if (!discardForm()) return;
    setInspectHere(true);
    setRight(true);
    if (small) setMobilePanel("inspector");
  }
  function openLeft(panel: StudioLeftPanel) {
    if (!discardForm()) return;
    setInsertion(null);
    if (small) setMobilePanel(mobilePanel === panel ? null : panel);
    else setLeft(left === panel ? null : panel);
  }
  function closePanel() {
    if (!discardForm()) return;
    setInsertion(null);
    setMobilePanel(null);
    setInspectHere(false);
    setRight(false);
  }
  function keyDown(e: KeyboardEvent<HTMLElement>) {
    if (
      e.defaultPrevented ||
      e.nativeEvent.isComposing ||
      (e.target as HTMLElement).closest(
        "dialog,input,textarea,select,[contenteditable=true]",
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
      ? mobilePanel !== "inspector"
        ? mobilePanel
        : null
      : left,
    showRight =
      placement === "sidebar" && (small ? mobilePanel === "inspector" : right),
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
  const inlineEditing = placement === "inline" && right;
  const dialogEditing = placement === "dialog" && right && !!selected;
  const blockEditing = {
    canNavigate,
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
    source: currentSource,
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
    toggleInspector,
    openLibrary,
    insertion,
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
    projectDialog,
    setProjectDialog,
    projectBusy: projectBusy || switchingScene,
    collapsedChapters,
    setChapterOpen,
    navigateToScene,
    resourceCommand,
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
    arrangeCanvas,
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
