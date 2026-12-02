import { useRef, useState, type PointerEvent } from "react";
import { GripVertical } from "lucide-react";
import { storyCopy } from "@/domains/stories/ui/copy";
import type { StudioEditor } from "./use-studio-editor";
import { projectError } from "./project-panel-types";

type Item = { kind: "chapter" | "scene"; id: string };
type Drop = {
  key: string;
  edge: "before" | "after" | "inside";
  chapterId: string;
  beforeId: string | null;
};

export function useOutlineDrag(editor: StudioEditor) {
  const { locale, resourceCommand } = editor;
  const chapters = editor.currentSource.context.chapters,
    t = storyCopy(locale);
  const [error, setError] = useState("");
  const drag = useRef<Item | null>(null),
    pressRef = useRef<{
      id: number;
      x: number;
      y: number;
      moving: boolean;
    } | null>(null);
  const [over, setOver] = useState<Drop | null>(null);
  const panel = useRef<HTMLElement>(null);
  function targetAt(element: Element | null, y: number): Drop | null {
    const row = element?.closest<HTMLElement>("[data-outline-item]");
    if (!row || !panel.current?.contains(row) || !drag.current) return null;
    const { outlineItem: id, kind, chapter: chapterId } = row.dataset;
    if (
      !id ||
      !chapterId ||
      (drag.current.kind === "chapter" && kind !== "chapter") ||
      (drag.current.id === id && drag.current.kind === kind)
    )
      return null;
    if (drag.current.kind === "scene" && kind === "chapter")
      return { key: id, edge: "inside", chapterId, beforeId: null };
    const siblings =
      kind === "chapter"
        ? chapters
        : (chapters.find((c) => c.id === chapterId)?.scenes ?? []);
    const box = row.getBoundingClientRect(),
      after = y > box.top + box.height / 2;
    return {
      key: id,
      chapterId,
      edge: after ? "after" : "before",
      beforeId: after
        ? (siblings[siblings.findIndex((s) => s.id === id) + 1]?.id ?? null)
        : id,
    };
  }
  function end() {
    drag.current = null;
    pressRef.current = null;
    setOver(null);
  }
  async function drop(target: Drop | null) {
    const item = drag.current;
    end();
    if (!item || !target) return;
    const parent =
      item.kind === "scene"
        ? chapters.find((c) => c.scenes.some((s) => s.id === item.id))
        : null;
    const siblings =
      item.kind === "chapter" ? chapters : (parent?.scenes ?? []);
    const next =
      siblings[siblings.findIndex((s) => s.id === item.id) + 1]?.id ?? null;
    if (
      target.beforeId === item.id ||
      ((item.kind === "chapter" || parent?.id === target.chapterId) &&
        next === target.beforeId)
    )
      return;
    setError("");
    try {
      await resourceCommand(
        item.kind === "chapter"
          ? { type: "chapter.place", id: item.id, beforeId: target.beforeId }
          : {
              type: "scene.place",
              id: item.id,
              chapterId: target.chapterId,
              beforeId: target.beforeId,
            },
      );
    } catch (e) {
      setError(projectError(e, locale));
    }
  }
  function pointerTarget(e: PointerEvent<HTMLSpanElement>) {
    return targetAt(document.elementFromPoint(e.clientX, e.clientY), e.clientY);
  }
  function grip(item: Item, title: string) {
    return (
      <span
        className="outline-grip"
        title={t.move + " · " + title}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pressRef.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            moving: false,
          };
          drag.current = item;
        }}
        onPointerMove={(e) => {
          const press = pressRef.current;
          if (!press || press.id !== e.pointerId) return;
          if (
            !press.moving &&
            Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6
          )
            return;
          press.moving = true;
          const scroll = panel.current?.closest(".studio-panel");
          if (scroll) {
            const bounds = scroll.getBoundingClientRect();
            if (e.clientY < bounds.top + 36) scroll.scrollTop -= 16;
            else if (e.clientY > bounds.bottom - 36) scroll.scrollTop += 16;
          }
          setOver(pointerTarget(e));
        }}
        onPointerUp={(e) => {
          if (pressRef.current?.id === e.pointerId) {
            if (pressRef.current.moving) void drop(pointerTarget(e));
            else end();
          }
        }}
        onPointerCancel={end}
      >
        <GripVertical size={14} aria-hidden="true" />
      </span>
    );
  }
  return { panel, error, over, grip };
}
