import { z } from "zod";
import { releaseSchema } from "@/domains/publication/model/release";
import {
  controlSchema,
  messagesSchema,
  restoreCheckpoint,
  type OutboxBatch,
} from "./checkpoint";
const remoteSchema = z.strictObject({
  head: z.number().int().nonnegative(),
  control: controlSchema,
  messages: messagesSchema,
  release: releaseSchema,
  ownerId: z.uuid(),
});
export async function cloudRequest(
  locale: string,
  path: string,
  init?: RequestInit,
) {
  const response = await fetch(`/${locale}/progression/api${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    if (response.status === 401) throw Error("unauthorized");
    if (response.status === 409) {
      const body = z
        .object({ error: z.string() })
        .safeParse(await response.json().catch(() => null));
      throw Error(
        body.success && body.data.error === "conflict"
          ? "conflict"
          : "unavailable",
      );
    }
    if (response.status === 403 || response.status === 404)
      throw Error("unavailable");
    throw Error("network");
  }
  return response.json() as Promise<unknown>;
}
export async function readCloud(
  locale: string,
  ownerId: string,
  runId: string,
  version: number,
) {
  const value = remoteSchema.parse(
    await cloudRequest(locale, `?runId=${encodeURIComponent(runId)}`),
  );
  if (value.ownerId !== ownerId || value.control.state.runId !== runId)
    throw Error("unauthorized");
  return {
    run: restoreCheckpoint(
      value.control,
      value.messages,
      value.release,
      ownerId,
      version,
    ),
    head: value.head,
  };
}
export async function sendBatch(locale: string, batch: OutboxBatch) {
  return z.strictObject({ head: z.number().int().nonnegative() }).parse(
    await cloudRequest(locale, "", {
      method: "POST",
      body: JSON.stringify(batch),
    }),
  ).head;
}
