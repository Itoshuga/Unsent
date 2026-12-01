import { execFileSync } from "node:child_process";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";

const projectRef = "iwuzsagrzmyxnpcsapzt";
const filename = ".env.local";
const args = process.argv.slice(2);
if (args.some((arg) => !["--replace", "--with-media-secret"].includes(arg)))
  throw new Error(
    "Usage: npm run hosted:env -- [--replace] [--with-media-secret]",
  );
let previous = "";
try {
  previous = await readFile(filename, "utf8");
  if (!args.includes("--replace"))
    throw new Error(".env.local exists. Review it before using --replace.");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
// Capture the CLI result in memory; privileged media credentials remain server-only.
const result = JSON.parse(
  execFileSync(
    "node_modules/.bin/supabase",
    [
      "projects",
      "api-keys",
      `--remote=${projectRef}`,
      ...(args.includes("--with-media-secret") ? ["--reveal"] : []),
      "--output-format",
      "json",
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  ),
);
if (result.target?.project_ref !== projectRef)
  throw new Error("Supabase returned a different project.");
const key = result.keys?.find((item) => item.type === "publishable")?.api_key;
if (typeof key !== "string" || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))
  throw new Error(
    "No usable publishable API key. Privileged keys are never used.",
  );
const secret = args.includes("--with-media-secret")
  ? result.keys?.find((item) => item.type === "secret")?.api_key
  : undefined;
if (
  args.includes("--with-media-secret") &&
  (typeof secret !== "string" || !secret.startsWith("sb_secret_"))
)
  throw new Error("No usable server-only media key.");
const env = parseEnv(previous);
const origin = new URL(env.APP_URL || "http://localhost:3000");
if (
  origin.protocol !== "https:" &&
  !(
    origin.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(origin.hostname)
  )
)
  throw new Error("APP_URL must use HTTPS outside local development.");
const replacements = {
  NEXT_PUBLIC_SUPABASE_URL: `https://${projectRef}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  APP_URL: origin.origin,
  ...(secret ? { SUPABASE_SECRET_KEY: secret } : {}),
};
// Preserve unrelated variables and comments, including quoted multiline values.
const assignment =
  /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?:"(?:[^"\\]|\\[\s\S])*"|'[^']*'|[^\r\n]*)(?:[^\r\n]*)/gm;
const replaced = new Set();
const updated = previous.replace(assignment, (line, name) => {
  if (!(name in replacements)) return line;
  replaced.add(name);
  return `${name}=${replacements[name]}`;
});
const additions = Object.entries(replacements)
  .filter(([name]) => !replaced.has(name))
  .map(([name, value]) => `${name}=${value}`)
  .join("\n");
await writeFile(
  filename,
  `${updated.trimEnd()}${updated.trim() ? "\n" : ""}${additions}${additions ? "\n" : ""}`,
  { mode: 0o600 },
);
await chmod(filename, 0o600);
console.log(
  `Application connected to ${projectRef} in ignored .env.local. The optional media secret is server-only. Restart Next.js after switching projects.`,
);
