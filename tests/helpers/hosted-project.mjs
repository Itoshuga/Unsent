import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient, isAuthSessionMissingError } from "@supabase/supabase-js";

export const projectRef = "iwuzsagrzmyxnpcsapzt";
export const projectUrl = `https://${projectRef}.supabase.co`;

export function assertHostedApplication() {
  assert.equal(
    process.env.UNSENT_HOSTED_TESTS,
    projectRef,
    "Use npm run test:hosted to explicitly enable tests against the designated hosted project.",
  );
  assert.equal(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    projectUrl,
    "Hosted tests refuse a different application backend.",
  );
}

function configuration() {
  assertHostedApplication();
  const publicKey = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_TEST_SECRET_KEY;
  assert.ok(
    publicKey?.startsWith("sb_publishable_"),
    "A hosted test publishable key is required.",
  );
  assert.ok(
    secret?.startsWith("sb_secret_"),
    "A server-only hosted test secret is required.",
  );
  return { publicKey, secret };
}
function jwtSubject(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString())
      .sub;
  } catch {
    return null;
  }
}
function cookieToken(cookies) {
  const prefix = `sb-${projectRef}-auth-token`;
  const direct = cookies.find((cookie) => cookie.name === prefix)?.value;
  const chunks = cookies
    .filter((cookie) => cookie.name.startsWith(`${prefix}.`))
    .sort(
      (a, b) =>
        Number(a.name.slice(prefix.length + 1)) -
        Number(b.name.slice(prefix.length + 1)),
    );
  const encoded = direct || chunks.map((cookie) => cookie.value).join("");
  if (!encoded) return null;
  try {
    const value = encoded.startsWith("base64-")
      ? Buffer.from(encoded.slice(7), "base64url").toString()
      : decodeURIComponent(encoded);
    const session = JSON.parse(value);
    return typeof session.access_token === "string"
      ? session.access_token
      : null;
  } catch {
    return null;
  }
}

function cookieTokens(cookies) {
  const groups = new Map();
  for (const cookie of cookies) {
    const group = `${cookie.domain || ""}:${cookie.path || "/"}`;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(cookie);
  }
  return [...groups.values()].map(cookieToken).filter(Boolean);
}

/** Each instance owns only UUIDs allocated by this run, never an existing account. */
export function hostedProject() {
  const { publicKey, secret } = configuration();
  const options = {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  };
  const admin = createClient(projectUrl, secret, options);
  const runId = randomUUID(),
    users = new Map(),
    tokens = new Set(),
    contexts = new Set();
  const client = () => {
    const instance = createClient(projectUrl, publicKey, options);
    instance.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) tokens.add(session.access_token);
    });
    return instance;
  };
  return {
    url: projectUrl,
    publicKey,
    admin,
    client,
    trackContext(context) {
      contexts.add(context);
    },
    async createUser(attributes) {
      assert.ok(
        typeof attributes.email === "string" &&
          /@[a-z0-9.-]+\.test$/i.test(attributes.email),
        "Fixtures require a synthetic .test address.",
      );
      assert.ok(
        !attributes.id,
        "Fixture IDs must be allocated by the test helper.",
      );
      assert.ok(
        !attributes.role || attributes.role === "authenticated",
        "Fixture accounts must use the ordinary authenticated role.",
      );
      const id = randomUUID();
      users.set(id, { email: attributes.email, password: attributes.password });
      const result = await admin.auth.admin.createUser({
        ...attributes,
        id,
        app_metadata: { ...attributes.app_metadata, unsent_test_run: runId },
      });
      if (result.data.user)
        assert.equal(
          result.data.user.id,
          id,
          "The fixture UUID must be preserved.",
        );
      return result;
    },
    async link(
      type,
      userId,
      origin = process.env.PLAYWRIGHT_BASE_URL || process.env.APP_URL,
      locale = "fr",
    ) {
      assert.ok(type === "signup" || type === "recovery");
      const user = users.get(userId);
      assert.ok(user, "Links are restricted to this run's fixture accounts.");
      const redirect = new URL(`/${locale}/auth/confirm`, origin);
      const params =
        type === "signup"
          ? {
              type,
              email: user.email,
              password: user.password,
              options: { redirectTo: redirect.toString() },
            }
          : {
              type,
              email: user.email,
              options: { redirectTo: redirect.toString() },
            };
      const result = await admin.auth.admin.generateLink(params);
      assert.ifError(result.error);
      assert.equal(result.data.user?.id, userId);
      assert.ok(
        result.data.properties?.hashed_token,
        "A real hosted verification token is required.",
      );
      redirect.searchParams.set(
        "token_hash",
        result.data.properties.hashed_token,
      );
      redirect.searchParams.set("type", type);
      return redirect.toString();
    },
    async cleanup() {
      const failures = [];
      const attempt = async (label, work) => {
        try {
          const result = await work();
          if (result?.error) throw result.error;
          return result;
        } catch (error) {
          failures.push(new Error(label, { cause: error }));
          return null;
        }
      };
      for (const context of contexts) {
        const cookies = await attempt("Read fixture browser session", () =>
          context.cookies(),
        );
        if (cookies)
          for (const token of cookieTokens(cookies)) tokens.add(token);
      }
      // Revocation precedes database and account cleanup. No token from another
      // account can reach the admin sign-out endpoint through this helper.
      for (const token of tokens) {
        if (!users.has(jwtSubject(token))) continue;
        await attempt("Revoke fixture sessions", async () => {
          const result = await admin.auth.admin.signOut(token, "global");
          if (
            result.error &&
            result.error.status !== 404 &&
            result.error.code !== "session_not_found" &&
            !isAuthSessionMissingError(result.error)
          )
            throw result.error;
        });
      }
      for (const [id, fixture] of users) {
        const account = await attempt(
          `Verify fixture identity ${id}`,
          async () => {
            const result = await admin.auth.admin.getUserById(id);
            return result.error?.status === 404
              ? { data: { user: null }, error: null }
              : result;
          },
        );
        if (!account?.data.user) continue;
        if (
          account.data.user.email !== fixture.email ||
          account.data.user.app_metadata?.unsent_test_run !== runId
        ) {
          failures.push(
            new Error(
              "Refused cleanup of an account not owned by this test run.",
            ),
          );
          continue;
        }
        const objects = await attempt("Read fixture image paths", () =>
          admin
            .from("media_objects")
            .select("storage_path,thumbnail_path")
            .eq("owner_id", id),
        );
        const paths = (objects?.data || []).flatMap((object) => [
          object.storage_path,
          object.thumbnail_path,
        ]);
        if (!objects) continue;
        if (
          !paths.every(
            (path) => typeof path === "string" && path.startsWith(`${id}/`),
          )
        ) {
          failures.push(
            new Error(`Refused cleanup of an image outside fixture ${id}.`),
          );
          continue;
        }
        if (paths.length) {
          const removed = await attempt(
            `Remove fixture image files ${id}`,
            () => admin.storage.from("story-images").remove(paths),
          );
          // Keep the reservation and owner for a later retry if storage cleanup
          // failed; still continue revoking/cleaning the other known fixtures.
          if (!removed) continue;
        }
        await attempt("Remove fixture stories", () =>
          admin.from("stories").delete().eq("owner_id", id),
        );
        await attempt("Remove fixture image reservations", () =>
          admin.from("media_objects").delete().eq("owner_id", id),
        );
        await attempt("Remove fixture write receipts", () =>
          admin.from("story_write_receipts").delete().eq("owner_id", id),
        );
        await attempt("Remove fixture account", () =>
          admin.auth.admin.deleteUser(id),
        );
      }
      if (failures.length)
        throw new AggregateError(
          failures,
          `Hosted fixture cleanup was incomplete for run ${runId}.`,
        );
    },
  };
}

export async function withHostedProject(work) {
  const project = hostedProject(),
    failures = [];
  try {
    await work(project);
  } catch (error) {
    failures.push(error);
  }
  try {
    await project.cleanup();
  } catch (error) {
    failures.push(error);
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length)
    throw new AggregateError(failures, "Hosted test and cleanup failed.");
}
