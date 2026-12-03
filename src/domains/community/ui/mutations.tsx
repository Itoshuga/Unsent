"use client";
import {
  createContext,
  useContext,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { useHydrated } from "@/ui/use-hydrated";
import type { CommunityIntent } from "../model/contracts";
import { communityCopy } from "./copy";
const responseSchema = z.object({
  revision: z.number().int().positive().optional(),
  saved: z.boolean().optional(),
});
const Feedback = createContext<(message: string, error: boolean) => void>(
  () => {},
);
export function CommunityFeedback({ children }: { children: React.ReactNode }) {
  const [notice, setNotice] = useState<{
    message: string;
    error: boolean;
  } | null>(null);
  return (
    <Feedback.Provider
      value={(message, error) => setNotice({ message, error })}
    >
      {notice && (
        <p
          className="community-feedback"
          role={notice.error ? "alert" : "status"}
        >
          {notice.message}
        </p>
      )}
      {children}
    </Feedback.Provider>
  );
}
export function useCommunityMutation(locale: Locale) {
  const router = useRouter(),
    ready = useHydrated(),
    notify = useContext(Feedback),
    t = communityCopy(locale),
    [sending, setSending] = useState(false),
    [pending, startTransition] = useTransition(),
    intent = useRef<{ payload: string; id: string } | null>(null);
  const errors: Record<string, string> = {
    community_conflict: t.conflict,
    command_reused: t.conflict,
    handle_taken: t.handleTaken,
    invalid: t.invalid,
    rate_limited: t.rateLimited,
    listing_not_ready: t.listingNotReady,
    rating_requires_play: t.afterPlaying,
    community_closed: t.closed,
  };
  async function send(input: CommunityIntent) {
    if (!ready || sending || pending) return null;
    setSending(true);
    notify(t.saving, false);
    const payload = JSON.stringify(input);
    if (intent.current?.payload !== payload)
      intent.current = { payload, id: crypto.randomUUID() };
    try {
      const response = await fetch(`/${locale}/community/api`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, commandId: intent.current.id }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const code = z.object({ error: z.string() }).safeParse(body);
        throw Error(code.success ? code.data.error : "unavailable");
      }
      const result = responseSchema.parse(body);
      if (
        input.kind === "profile" || input.kind === "listing"
          ? result.revision === undefined
          : result.saved !== true
      )
        throw Error("unavailable");
      intent.current = null;
      notify(t.saved, false);
      startTransition(() => router.refresh());
      return result;
    } catch (error) {
      const code = error instanceof Error ? error.message : "unavailable";
      notify(errors[code] ?? t.error, true);
      return null;
    } finally {
      setSending(false);
    }
  }
  return { send, busy: sending || pending, ready };
}
