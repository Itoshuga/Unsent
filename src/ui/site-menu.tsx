"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
export function SiteMenu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const details = useRef<HTMLDetailsElement>(null),
    path = usePathname();
  useEffect(() => {
    if (details.current) details.current.open = false;
  }, [path]);
  return (
    <details
      name="site-navigation"
      ref={details}
      className="site-menu"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a"))
          e.currentTarget.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={label}>
        <Menu className="menu-open-icon" size={21} />
        <X className="menu-close-icon" size={21} />
      </summary>
      <div className="site-menu-panel">{children}</div>
    </details>
  );
}
