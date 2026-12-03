import "server-only";
import { z } from "zod";
import {
  browseSchema,
  catalogCursorSchema,
  catalogSchema,
  decodeCursor,
  detailSchema,
  encodeCursor,
  libraryCursorSchema,
  libraryFilterSchema,
  librarySchema,
  manageSchema,
  publicProfileSchema,
} from "../model/contracts";
import { communityRpc } from "./repository";
export type Search = Record<string, string | string[] | undefined>;
const text = (params: Search, key: string) =>
  typeof params[key] === "string" ? params[key] : undefined;
export function catalogInput(params: Search) {
  return browseSchema.parse(
    Object.fromEntries([
      ...(
        ["q", "genre", "tag", "language", "age", "completion", "sort"] as const
      ).map((key) => [key, text(params, key)]),
      ["cursor", decodeCursor(text(params, "after"), catalogCursorSchema)],
    ]),
  );
}
export async function browse(actor: string, params: Search) {
  const input = catalogInput(params),
    data = catalogSchema.parse(
      await communityRpc(actor, "read_community", input),
    );
  const items = data.items.slice(0, 24),
    last = items.at(-1);
  return {
    ...data,
    items,
    input,
    after:
      data.items.length > 24 && last
        ? encodeCursor({
            id: last.storyId,
            at: last.updatedAt,
            score: last.score,
          })
        : null,
  };
}
export async function detail(actor: string, storyId: string) {
  const data = await communityRpc(actor, "read_community", {
    kind: "detail",
    storyId: z.uuid().parse(storyId),
  });
  return data === null ? null : detailSchema.parse(data);
}
export async function manage(actor: string) {
  return manageSchema.parse(
    await communityRpc(actor, "read_community", { kind: "manage" }),
  );
}
export async function library(actor: string, params: Search) {
  const filter = libraryFilterSchema.parse(text(params, "filter") ?? "recent"),
    cursor = decodeCursor(text(params, "after"), libraryCursorSchema);
  const data = librarySchema.parse(
      await communityRpc(actor, "read_community", {
        kind: "library",
        filter,
        ...(cursor ? { cursor } : {}),
      }),
    ),
    items = data.items.slice(0, 24),
    last = items.at(-1);
  return {
    items,
    filter,
    after:
      data.items.length > 24 && last
        ? encodeCursor({ id: last.storyId, at: last.updatedAt })
        : null,
  };
}
export async function creator(actor: string, handle: string, params: Search) {
  const input = catalogInput(params),
    data = await communityRpc(actor, "read_community", {
      ...input,
      kind: "creator",
      handle,
    });
  if (data === null) return null;
  const parsed = z
      .object({ profile: publicProfileSchema, catalog: catalogSchema })
      .parse(data),
    items = parsed.catalog.items.slice(0, 24),
    last = items.at(-1);
  return {
    profile: parsed.profile,
    items,
    after:
      parsed.catalog.items.length > 24 && last
        ? encodeCursor({
            id: last.storyId,
            at: last.updatedAt,
            score: last.score,
          })
        : null,
  };
}
export function nextLink(path: string, params: Search, after: string) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (typeof value === "string" && key !== "after") query.set(key, value);
  query.set("after", after);
  return `${path}?${query}`;
}
