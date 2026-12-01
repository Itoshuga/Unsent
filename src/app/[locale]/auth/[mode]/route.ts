import { isLocale } from "@/i18n/locales";
import { getRequestOrigin } from "@/config/server-env";
import { isAuthMode, type FormState } from "@/domains/identity/model/auth";
import { authenticate } from "@/domains/identity/application/authenticate";

const failure = (status: number) =>
  Response.json({ status: "error", error: "unavailable" } satisfies FormState, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(
  request: Request,
  { params }: { params: Promise<{ locale: string; mode: string }> },
) {
  const { locale, mode } = await params;
  if (!isLocale(locale) || !isAuthMode(mode)) return failure(404);
  try {
    if (
      request.headers.get("origin") !==
      (await getRequestOrigin(request.headers, request.url))
    )
      return failure(403);
  } catch {
    return failure(403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return failure(415);
  const reader = request.body?.getReader();
  if (!reader) return failure(400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return failure(413);
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body))
      return failure(400);
    const form = new FormData();
    for (const [key, value] of Object.entries(body)) {
      if (
        !["email", "password", "displayName"].includes(key) ||
        typeof value !== "string"
      )
        return failure(400);
      form.set(key, value);
    }
    const result = await authenticate(mode, locale, form);
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return failure(503);
  }
}
