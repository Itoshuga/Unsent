import { useEffect, useLayoutEffect, useRef } from "react";
import { ArrowDownUp, Clipboard, Copy, CopyPlus, Trash2 } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { say, studioCopy } from "./copy";
import type { StudioMenuRequest } from "./studio-menu-gesture";
import "./studio-context-menu.css";

export type { StudioMenuRequest } from "./studio-menu-gesture";
export type StudioMenuAction =
  "copy" | "duplicate" | "remove" | "paste" | "organize";

const icons = {
  copy: Copy,
  duplicate: CopyPlus,
  remove: Trash2,
  paste: Clipboard,
  organize: ArrowDownUp,
};
const blockActions: StudioMenuAction[] = ["copy", "duplicate", "remove"];
const workspaceActions: StudioMenuAction[] = ["paste", "organize"];

export function StudioContextMenu({
  request,
  locale,
  onClose,
  onAction,
  canOrganize,
}: {
  request: StudioMenuRequest;
  locale: Locale;
  onClose: () => void;
  onAction: (action: StudioMenuAction) => void;
  canOrganize: boolean;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const t = studioCopy(locale);
  const labels = { ...t, organize: say(locale, "Organiser", "Organize") };
  const actions =
    request.target.kind === "blocks" ? blockActions : workspaceActions;
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
  const shortcuts = {
    copy: mod + "C",
    duplicate: mod + "D",
    remove: say(locale, "Suppr", "Del"),
    paste: mod + "V",
    organize: "",
  };

  useLayoutEffect(() => {
    const panel = menu.current;
    if (!panel) return;
    const margin = 8;
    const bounds = panel.getBoundingClientRect();
    panel.style.left = `${Math.max(margin, Math.min(request.point.x, window.innerWidth - bounds.width - margin))}px`;
    panel.style.top = `${Math.max(margin, Math.min(request.point.y, window.innerHeight - bounds.height - margin))}px`;
    panel.querySelector("button")?.focus({ preventScroll: true });
  }, [request]);
  useEffect(() => {
    function outside(e: Event) {
      if (!(e.target instanceof Node) || !menu.current?.contains(e.target))
        onClose();
    }
    function viewportChanged() {
      if (menu.current?.contains(document.activeElement))
        request.trigger.focus({ preventScroll: true });
      onClose();
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("wheel", outside, {
      capture: true,
      passive: true,
    });
    document.addEventListener("touchmove", outside, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", viewportChanged);
    window.addEventListener("blur", onClose);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("wheel", outside, true);
      document.removeEventListener("touchmove", outside, true);
      window.removeEventListener("resize", viewportChanged);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose, request]);
  function close() {
    onClose();
    if (request.trigger.isConnected)
      request.trigger.focus({ preventScroll: true });
  }
  function choose(action: StudioMenuAction) {
    close();
    onAction(action);
  }
  return (
    <div
      ref={menu}
      role="menu"
      aria-label={say(locale, "Menu contextuel", "Context menu")}
      className="studio-context-menu"
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || e.key === "Tab") {
          if (e.key === "Escape") e.preventDefault();
          close();
          return;
        }
        const items = Array.from(
          e.currentTarget.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled)",
          ),
        );
        const index = items.indexOf(
          document.activeElement as HTMLButtonElement,
        );
        const next = {
          ArrowDown: (index + 1) % items.length,
          ArrowUp: (index - 1 + items.length) % items.length,
          Home: 0,
          End: items.length - 1,
        }[e.key];
        if (next !== undefined) {
          e.preventDefault();
          items[next]?.focus();
          return;
        }
        const key = e.key.toLowerCase();
        if (e.ctrlKey || e.metaKey || key === "delete" || key === "backspace") {
          const shortcut: Record<string, StudioMenuAction> = {
            c: "copy",
            d: "duplicate",
            v: "paste",
            delete: "remove",
            backspace: "remove",
          };
          const action = shortcut[key];
          if (action && actions.includes(action)) {
            e.preventDefault();
            choose(action);
          }
        } else if (key.length === 1 && key !== " ") {
          const ordered = [
            ...items.slice(index + 1),
            ...items.slice(0, index + 1),
          ];
          ordered
            .find((item) =>
              item.textContent
                ?.trim()
                .toLocaleLowerCase(locale)
                .startsWith(key),
            )
            ?.focus();
        }
      }}
    >
      {actions.map((action) => {
        const Icon = icons[action];
        return (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            key={action}
            data-action={action}
            disabled={action === "organize" && !canOrganize}
            onClick={() => choose(action)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{labels[action]}</span>
            {shortcuts[action] && (
              <kbd aria-hidden="true">{shortcuts[action]}</kbd>
            )}
          </button>
        );
      })}
    </div>
  );
}
