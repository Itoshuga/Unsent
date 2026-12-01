import type { SupabaseClient } from "@supabase/supabase-js";
import type { BrowserContext } from "@playwright/test";
export const projectRef: "iwuzsagrzmyxnpcsapzt";
export const projectUrl: string;
export function assertHostedApplication(): void;
export function hostedProject(): {
  url: string;
  publicKey: string;
  admin: SupabaseClient;
  client(): SupabaseClient;
  trackContext(context: BrowserContext): void;
  createUser(
    attributes: Parameters<SupabaseClient["auth"]["admin"]["createUser"]>[0],
  ): ReturnType<SupabaseClient["auth"]["admin"]["createUser"]>;
  link(
    type: "signup" | "recovery",
    userId: string,
    origin?: string,
    locale?: "fr" | "en",
  ): Promise<string>;
  cleanup(): Promise<void>;
};
export function withHostedProject(
  work: (project: ReturnType<typeof hostedProject>) => Promise<void>,
): Promise<void>;
