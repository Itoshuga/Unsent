import { execFileSync } from "node:child_process";
import { writeFile, access } from "node:fs/promises";

const args = process.argv.slice(2);
const filename = ".env.local";
try {
  await access(filename);
  if (!args.includes("--replace"))
    throw new Error(
      ".env.local already exists. Review it before explicitly using --replace.",
    );
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const raw = execFileSync(
  "node_modules/.bin/supabase",
  ["status", "--output", "json"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
const status = JSON.parse(raw);
const url = status.API_URL;
const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
if (!url || !key || !["127.0.0.1", "localhost"].includes(new URL(url).hostname))
  throw new Error("Expected a running local Supabase stack.");
await writeFile(
  filename,
  `NEXT_PUBLIC_SUPABASE_URL=${url}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${key}\nSUPABASE_SECRET_KEY=${status.SECRET_KEY || status.SERVICE_ROLE_KEY}\nAPP_URL=${process.env.APP_URL || "http://localhost:3000"}\n`,
  { mode: 0o600 },
);
console.log(
  "Local configuration written to ignored .env.local. The media key is server-only.",
);
