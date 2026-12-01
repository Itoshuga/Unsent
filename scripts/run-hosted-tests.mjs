import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";

const projectRef = "iwuzsagrzmyxnpcsapzt",
  url = `https://${projectRef}.supabase.co`;
const args = process.argv.slice(2),
  forwarded = [];
let apiOnly = false,
  e2eOnly = false,
  baseURL;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--") {
    forwarded.push(...args.slice(i + 1));
    break;
  }
  if (arg === "--api-only") apiOnly = true;
  else if (arg === "--e2e-only") e2eOnly = true;
  else if (arg === "--base-url") baseURL = args[++i];
  else
    throw new Error(
      "Usage: npm run test:hosted -- [--api-only|--e2e-only] [--base-url URL] [-- Playwright options]",
    );
}
if (apiOnly && e2eOnly) throw new Error("Choose one test subset.");
let file = {};
try {
  file = parseEnv(await readFile(".env.local", "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const env = { ...file, ...process.env };
if (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_URL !== url)
  throw new Error("Refusing tests against a different Supabase backend.");
const publicKey =
  env.SUPABASE_TEST_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = env.SUPABASE_TEST_SECRET_KEY || env.SUPABASE_SECRET_KEY;
if (
  !publicKey?.startsWith("sb_publishable_") ||
  !secret?.startsWith("sb_secret_")
)
  throw new Error(
    "Configure the hosted publishable key and server-only secret before running hosted tests.",
  );
const origin = new URL(
  baseURL || env.PLAYWRIGHT_BASE_URL || env.APP_URL || "http://localhost:3000",
);
if (
  origin.protocol !== "https:" &&
  !(
    origin.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
  )
)
  throw new Error(
    "The application URL must use HTTPS outside loopback development.",
  );
Object.assign(env, {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publicKey,
  SUPABASE_SECRET_KEY: secret,
  SUPABASE_TEST_SECRET_KEY: secret,
  SUPABASE_TEST_PUBLISHABLE_KEY: publicKey,
  UNSENT_HOSTED_TESTS: projectRef,
  APP_URL: origin.origin,
  PLAYWRIGHT_BASE_URL: origin.origin,
});
async function run(commandArgs) {
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, commandArgs, {
      env,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code, signal) =>
      code === 0
        ? resolve()
        : reject(new Error(`Hosted tests failed (${signal || code}).`)),
    );
  });
}
console.log(
  `Hosted tests target ${projectRef}; only UUID-scoped synthetic accounts are created and cleaned. No email is sent.`,
);
await run(["--test", "tests/helpers/hosted-project.test.mjs"]);
if (!e2eOnly) {
  const files = readdirSync("tests/integration")
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => `tests/integration/${name}`);
  await run(["--test", "--test-concurrency=1", ...files]);
}
if (!apiOnly)
  await run([
    "node_modules/@playwright/test/cli.js",
    "test",
    "--workers=1",
    "--retries=0",
    ...forwarded,
  ]);
