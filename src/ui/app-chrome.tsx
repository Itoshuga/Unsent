"use client";
import { useLayoutEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isStudioRoute } from "@/config/studio-route";
// The shared root layout persists on client navigation. Its chrome must follow
// the current route rather than the headers of the first document request.
export function AppChrome({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const studio = isStudioRoute(usePathname());
  useLayoutEffect(() => {
    document.body.classList.toggle("studio-body", studio);
  }, [studio]);
  return (
    <>
      {!studio && header}
      {children}
      {!studio && footer}
    </>
  );
}
