import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "@playwright/test";

// An explicit, manual hosted check. CI and normal tests never call this script.
// It creates only its own synthetic accounts, sends no email, and removes them.
const projectRef = "iwuzsagrzmyxnpcsapzt";
const env = parseEnv(await readFile(".env.local", "utf8"));
const url = `https://${projectRef}.supabase.co`;
assert.equal(
  env.NEXT_PUBLIC_SUPABASE_URL,
  url,
  "Expected the designated hosted project.",
);
const appUrl = new URL(env.APP_URL);
assert.ok(
  ["localhost", "127.0.0.1"].includes(appUrl.hostname),
  "This check drives only the local application.",
);
const result = JSON.parse(
  execFileSync(
    "node_modules/.bin/supabase",
    [
      "projects",
      "api-keys",
      `--remote=${projectRef}`,
      "--reveal",
      "--output-format",
      "json",
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  ),
);
assert.equal(result.target?.project_ref, projectRef);
const secret = result.keys?.find((key) => key.type === "secret")?.api_key;
assert.ok(
  typeof secret === "string" && secret.startsWith("sb_secret_"),
  "No hosted admin key available for isolated test-account cleanup.",
);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secret, options);
const client = () =>
  createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);
const created = [];
const sessions = [];
let browser;
const password = `Check-${randomUUID()}-42`;
async function createAccount() {
  const email = `unsent-check-${randomUUID()}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: "Hosted verification" },
  });
  assert.ifError(error);
  assert.ok(data.user);
  created.push(data.user.id);
  return { id: data.user.id, email };
}
try {
  const first = await createAccount();
  const second = await createAccount();
  const a = client(),
    b = client();
  sessions.push(a, b);
  for (const [instance, account] of [
    [a, first],
    [b, second],
  ])
    assert.ifError(
      (
        await instance.auth.signInWithPassword({
          email: account.email,
          password,
        })
      ).error,
    );
  const own = await a.from("profiles").select("user_id,display_name");
  assert.ifError(own.error);
  assert.deepEqual(own.data, [
    { user_id: first.id, display_name: "Hosted verification" },
  ]);
  assert.ifError(
    (
      await a
        .from("profiles")
        .update({ display_name: "Hosted updated" })
        .eq("user_id", first.id)
    ).error,
  );
  const crossed = await a
    .from("profiles")
    .update({ display_name: "Unauthorized" })
    .eq("user_id", second.id)
    .select("user_id");
  assert.ifError(crossed.error);
  assert.deepEqual(crossed.data, []);
  assert.equal(
    (
      await b
        .from("profiles")
        .select("display_name")
        .eq("user_id", second.id)
        .single()
    ).data?.display_name,
    "Hosted verification",
  );
  assert.ok(
    (
      await a
        .from("profiles")
        .update({ created_at: new Date().toISOString() })
        .eq("user_id", first.id)
    ).error,
    "Protected columns must remain forbidden.",
  );
  assert.ok(
    (await client().from("profiles").select("user_id")).error,
    "Anonymous profile reads must remain forbidden.",
  );
  console.log(
    "Hosted API: password authentication, profile trigger/update and cross-account/anonymous access controls passed.",
  );

  browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${appUrl.origin}/fr/sign-in`);
  await page.getByLabel("Adresse e-mail").fill(first.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page.waitForURL(`${appUrl.origin}/fr/account`);
  assert.equal(
    await page.getByLabel("Nom d’affichage").inputValue(),
    "Hosted updated",
  );
  await page.getByLabel("Nom d’affichage").fill("Browser verified");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "nom a été enregistré" })
    .waitFor();
  await page.reload();
  assert.equal(
    await page.getByLabel("Nom d’affichage").inputValue(),
    "Browser verified",
  );
  assert.equal(
    (
      await a
        .from("profiles")
        .select("display_name")
        .eq("user_id", first.id)
        .single()
    ).data?.display_name,
    "Browser verified",
  );
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.waitForURL(`${appUrl.origin}/fr/sign-in`);
  await page.goto(`${appUrl.origin}/fr/account`);
  await page.waitForURL(`${appUrl.origin}/fr/sign-in`);
  console.log(
    "Local application with hosted Supabase: sign-in, durable profile edit/reload, sign-out and private-route protection passed.",
  );
} finally {
  await browser?.close();
  for (const instance of sessions)
    await instance.auth.signOut({ scope: "global" });
  for (const id of created) {
    const { error } = await admin.auth.admin.deleteUser(id);
    assert.ifError(error);
    const { data, error: profileError } = await admin
      .from("profiles")
      .select("user_id")
      .eq("user_id", id);
    assert.ifError(profileError);
    assert.deepEqual(data, []);
  }
  console.log(
    `Removed ${created.length} isolated verification accounts and their profiles. No email was sent.`,
  );
}
