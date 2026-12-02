import type { KeyboardEvent, MouseEvent } from "react";

type Point = { x: number; y: number };

export type StudioMenuTarget =
  | { kind: "blocks"; ids: string[] }
  | { kind: "canvas"; position: Point }
  | { kind: "sequence"; organize: () => void };

export type StudioMenuRequest = {
  target: StudioMenuTarget;
  point: Point;
  trigger: HTMLElement;
};

export function blockMenuTarget(
  blockId: string,
  selection: readonly string[],
): StudioMenuTarget {
  return {
    kind: "blocks",
    ids: selection.includes(blockId) ? [...selection] : [blockId],
  };
}

/** Resolve the same target for a secondary click and the keyboard menu key. */
export function studioMenuGestures(
  onOpen: ((request: StudioMenuRequest) => void) | undefined,
  resolve: (element: Element, point: Point) => StudioMenuTarget | null,
) {
  function open(
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>,
    pointer?: Point,
  ) {
    const element = event.target;
    if (!onOpen || !(element instanceof Element) || event.defaultPrevented)
      return;
    if (
      element.closest(
        'input,select,textarea,[contenteditable]:not([contenteditable="false"]),a[href]',
      )
    )
      return;

    const card = element.closest<HTMLElement>(
      ".react-flow__node,[data-step-id]",
    );
    let trigger = element.closest<HTMLElement>("button,[tabindex]");
    if (card && (!trigger || !card.contains(trigger)))
      trigger = card.querySelector<HTMLElement>(
        "button:not(:disabled),[tabindex]",
      );
    trigger ??= event.currentTarget;

    const bounds = trigger.getBoundingClientRect();
    const point = pointer ?? {
      x: bounds.left + Math.min(bounds.width / 2, 32),
      y: bounds.top + Math.min(bounds.height / 2, 32),
    };
    const target = resolve(element, point);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    onOpen({ point, trigger, target });
  }
  return {
    onContextMenuCapture: (e: MouseEvent<HTMLElement>) =>
      open(e, { x: e.clientX, y: e.clientY }),
    onKeyDownCapture: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) open(e);
    },
  };
}
