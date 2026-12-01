import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

export function localStack() {
  const status = JSON.parse(
    execFileSync("node_modules/.bin/supabase", ["status", "--output", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  );
  const url = new URL(status.API_URL);
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.port !== "55321"
  )
    throw new Error(
      "Integration tests are restricted to the unsent local stack on port 55321.",
    );
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  return {
    url: url.origin,
    publicKey: status.PUBLISHABLE_KEY || status.ANON_KEY,
    admin: createClient(
      url.origin,
      status.SECRET_KEY || status.SERVICE_ROLE_KEY,
      options,
    ),
    client: () =>
      createClient(
        url.origin,
        status.PUBLISHABLE_KEY || status.ANON_KEY,
        options,
      ),
    mailpit: "http://127.0.0.1:55324",
  };
}

export function assertLocalApplication() {
  const env = parseEnv(readFileSync(".env.local", "utf8"));
  if (env.NEXT_PUBLIC_SUPABASE_URL !== localStack().url)
    throw new Error(
      "Browser authentication tests require an application configured with the isolated local backend.",
    );
}
