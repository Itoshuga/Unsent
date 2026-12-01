import "server-only";
import { z } from "zod";

export function getAppOrigin(): string {
  const parsed = new URL(z.url().parse(process.env.APP_URL));
  if (
    parsed.protocol !== "https:" &&
    !(
      parsed.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(parsed.hostname)
    )
  ) {
    throw new Error("APP_URL must use HTTPS outside local development.");
  }
  return parsed.origin;
}
