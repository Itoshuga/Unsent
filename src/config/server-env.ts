import "server-only";
import { headers } from "next/headers";
import { getAppOrigins, resolveRequestOrigin } from "./app-origins";

export async function getRequestOrigin(
  requestHeaders?: Headers,
  requestUrl?: string,
): Promise<string> {
  return resolveRequestOrigin(
    getAppOrigins(process.env),
    requestHeaders ?? new Headers(await headers()),
    requestUrl,
  );
}
