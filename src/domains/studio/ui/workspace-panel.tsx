import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Docked on a large screen; a native, keyboard-accessible drawer on compact screens. */
export function WorkspacePanel({
  compact,
  side,
  title,
  onClose,
  children,
}: {
  compact: boolean;
  side: "left" | "right";
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const drawer = ref.current;
    if (!drawer) return;
    const trigger = document.activeElement;
    drawer.showModal();
    return () => {
      drawer.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, [compact]);
  const className = `studio-panel studio-${side}`;
  if (!compact)
    return (
      <aside aria-label={title} className={className}>
        {children}
      </aside>
    );
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          onClose();
      }}
    >
      {children}
    </dialog>
  );
}
