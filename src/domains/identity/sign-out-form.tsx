"use client";
import type { Locale } from "@/i18n/locales";
import { Button } from "@/ui/button";
import { studioRecovery } from "@/infrastructure/indexed-db/studio-recovery";
import { signOut } from "./actions";
export function SignOutForm({
  locale,
  ownerId,
  label,
}: {
  locale: Locale;
  ownerId: string;
  label: string;
}) {
  return (
    <form
      className="mt-8"
      action={async () => {
        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel("unsent-session");
          channel.postMessage({ type: "sign-out", ownerId });
          channel.close();
        }
        await studioRecovery.clearOwner(ownerId).catch(() => undefined);
        await signOut(locale);
      }}
    >
      <Button variant="quiet" type="submit">
        {label}
      </Button>
    </form>
  );
}
