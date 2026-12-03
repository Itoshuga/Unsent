"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BookOpen, ChevronDown, Settings2, UserRound } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import "./account-menu.css";

export function AccountMenu({
  locale,
  name,
}: {
  locale: Locale;
  name: string;
}) {
  const t = getDictionary(locale);
  const path = usePathname();
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (
        event.target instanceof Node &&
        details.current &&
        !details.current.contains(event.target)
      )
        details.current.open = false;
    };
    const closeOnTab = (event: KeyboardEvent) => {
      if (event.key === "Tab") closeOutside(event);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keyup", closeOnTab);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keyup", closeOnTab);
    };
  }, []);
  const links = [
    { route: "account", label: t.common.account, Icon: UserRound },
    { route: "stories", label: t.account.stories, Icon: BookOpen },
    { route: "preferences", label: t.preferences.title, Icon: Settings2 },
  ];
  return (
    <details
      ref={details}
      key={path}
      name="site-navigation"
      className="account-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary title={name}>
        <UserRound
          className="account-menu-person"
          size={17}
          aria-hidden="true"
        />
        <span dir="auto">{name}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <nav className="account-menu-panel" aria-label={t.account.navigation}>
        <p className="account-menu-full-name" dir="auto" aria-hidden="true">
          {name}
        </p>
        {links.map(({ route, label, Icon }) => {
          const href = `/${locale}/${route}`;
          return (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              onClick={() => {
                if (path === href && details.current) {
                  details.current.open = false;
                  details.current.querySelector("summary")?.focus();
                }
              }}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </details>
  );
}
