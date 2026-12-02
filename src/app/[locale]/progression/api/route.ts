import { z } from "zod";
import { additiveCompatibility } from "@/domains/publication/model/release";
import { canonicalJson } from "@/core/shared/json";
import {
  member,
  publicationAdmin,
  reply,
  failure,
  readBody,
} from "@/domains/publication/server/access";
import {
  loadRelease,
  releaseMessages,
  json,
  databaseFailure,
} from "@/domains/publication/server/repository";
import {
  controlSchema,
  messagesSchema,
  restoreCheckpoint,
} from "@/domains/progression/model/checkpoint";
import { batchSchema } from "@/domains/progression/model/batch";
import { isLocale } from "@/i18n/locales";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  try {
    const { locale } = await params;
    if (!isLocale(locale)) throw Error("invalid");
    const { client, user } = await member(),
      runId = new URL(request.url).searchParams.get("runId");
    if (!runId) {
      const releaseId = new URL(request.url).searchParams.get("releaseId");
      if (releaseId && !z.uuid().safeParse(releaseId).success)
        throw Error("invalid");
      let query = client
        .from("player_runs")
        .select("id,release_id,head,updated_at")
        .eq("owner_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(100);
      if (releaseId) query = query.eq("release_id", releaseId);
      const { data, error } = await query;
      if (error) databaseFailure(error);
      return reply({ runs: data });
    }
    if (!z.uuid().safeParse(runId).success) throw Error("invalid");
    const { data, error } = await client
      .from("player_runs")
      .select("*")
      .eq("id", runId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) databaseFailure(error);
    if (!data) throw Error("not_found");
    const release = await loadRelease(client, data.release_id),
      control = controlSchema.parse(data.control);
    const messages = messagesSchema.parse(
      await releaseMessages(runId, control.state.lastSequence),
    );
    restoreCheckpoint(control, messages, release, user.id, 0);
    return reply({
      head: data.head,
      control,
      messages,
      release,
      ownerId: user.id,
    });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  try {
    const { locale } = await params;
    if (!isLocale(locale)) throw Error("invalid");
    const body = batchSchema.parse(await readBody(request)),
      { client, user } = await member();
    const key = `${user.id}:${body.control.state.storyId}:published:${body.runId}`;
    if (
      body.key !== key ||
      body.control.state.runId !== body.runId ||
      body.control.state.releaseId !== body.releaseId ||
      body.control.state.mode !== "play"
    )
      throw Error("invalid");
    const admin = publicationAdmin();
    const existing = await admin
      .from("player_runs")
      .select("owner_id,head,release_id")
      .eq("id", body.runId)
      .maybeSingle();
    if (existing.error) databaseFailure(existing.error);
    if (
      existing.data &&
      (existing.data.owner_id !== user.id ||
        existing.data.release_id !== body.releaseId)
    )
      throw Error("forbidden");
    const prior = existing.data
      ? await admin
          .from("player_batches")
          .select("head")
          .eq("run_id", body.runId)
          .eq("batch_id", body.id)
          .maybeSingle()
      : null;
    if (prior?.error) databaseFailure(prior.error);
    if (!prior?.data) {
      if ((existing.data?.head ?? -1) !== body.expectedHead)
        throw Error("conflict");
      const release = await loadRelease(client, body.releaseId);
      if (!existing.data && body.parentId) {
        const parent = await admin
          .from("player_runs")
          .select("owner_id,release_id,control")
          .eq("id", body.parentId)
          .maybeSingle();
        if (parent.error) databaseFailure(parent.error);
        if (!parent.data || parent.data.owner_id !== user.id)
          throw Error("forbidden");
        if (parent.data.release_id !== release.id) {
          const old = await loadRelease(client, parent.data.release_id),
            control = controlSchema.parse(parent.data.control);
          const target = control.state.continuationId
            ? release.continuations[control.state.continuationId]
            : null;
          if (!additiveCompatibility(old.source, release.source))
            throw Error("breaking_update");
          if (
            control.state.status !== "awaiting-content" ||
            !target ||
            canonicalJson(target) !==
              canonicalJson(body.control.state.cursor) ||
            control.state.lastSequence !== body.control.state.lastSequence
          )
            throw Error("continuation_missing");
        }
      }

      const previous = existing.data
        ? messagesSchema.parse(
            await releaseMessages(body.runId, body.control.state.lastSequence),
          )
        : [];
      restoreCheckpoint(
        body.control,
        [...previous, ...body.messages],
        release,
        user.id,
        body.localVersion,
      );
    }
    const { data, error } = await admin.rpc("commit_player_batch", {
      p_actor: user.id,
      p_run_id: body.runId,
      p_release_id: body.releaseId,
      // Postgres accepts NULL here; generated RPC argument types omit nullability.
      p_parent_id: body.parentId as string,
      p_batch_id: body.id,
      p_expected: body.expectedHead,
      p_control: json(body.control),
      p_messages: json(body.messages),
      p_events: json(body.events),
    });
    if (error) databaseFailure(error);
    return reply({ head: data });
  } catch (error) {
    if (error instanceof z.ZodError) return reply({ error: "invalid" }, 400);
    return failure(error);
  }
}
