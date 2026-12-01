import assert from "node:assert/strict";
import test from "node:test";
import { hostedProject, projectRef, projectUrl } from "./hosted-project.mjs";

async function isolatedEnvironment(work) {
  const names = [
    "UNSENT_HOSTED_TESTS",
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_TEST_PUBLISHABLE_KEY",
    "SUPABASE_TEST_SECRET_KEY",
  ];
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  );
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, {
    UNSENT_HOSTED_TESTS: projectRef,
    NEXT_PUBLIC_SUPABASE_URL: projectUrl,
    SUPABASE_TEST_PUBLISHABLE_KEY: "sb_publishable_offline_test",
    SUPABASE_TEST_SECRET_KEY: "sb_secret_offline_test",
  });
  try {
    await work();
  } finally {
    globalThis.fetch = originalFetch;
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}
const json = (value, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });

test("hosted fixture guards refuse missing opt-in or another target before network access", () =>
  isolatedEnvironment(async () => {
    let requests = 0;
    globalThis.fetch = async () => {
      requests++;
      throw new Error("No network is allowed in this test.");
    };
    delete process.env.UNSENT_HOSTED_TESTS;
    assert.throws(() => hostedProject(), /explicitly enable/);
    process.env.UNSENT_HOSTED_TESTS = projectRef;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:55321";
    assert.throws(() => hostedProject(), /different application backend/);
    assert.equal(requests, 0);
  }));

test("cleanup revokes known browser tokens first and preserves failed storage work while cleaning other fixtures", () =>
  isolatedEnvironment(async () => {
    const accounts = new Map(),
      requests = [];
    let firstId;
    globalThis.fetch = async (input, init = {}) => {
      const url = new URL(typeof input === "string" ? input : input.url),
        method = init.method || "GET";
      requests.push({ path: url.pathname, method, query: url.search });
      assert.equal(url.origin, projectUrl);
      if (method === "POST" && url.pathname === "/auth/v1/admin/users") {
        const account = JSON.parse(init.body);
        accounts.set(account.id, account);
        firstId ??= account.id;
        return json(account);
      }
      if (method === "GET" && url.pathname.startsWith("/auth/v1/admin/users/"))
        return json(accounts.get(url.pathname.split("/").at(-1)));
      if (method === "POST" && url.pathname === "/auth/v1/logout")
        return json({});
      if (method === "GET" && url.pathname === "/rest/v1/media_objects") {
        const id = url.searchParams.get("owner_id")?.slice(3);
        assert.ok(accounts.has(id));
        return json(
          id === firstId
            ? [
                {
                  storage_path: `${id}/asset/image.webp`,
                  thumbnail_path: `${id}/asset/thumbnail.webp`,
                },
              ]
            : [],
        );
      }
      if (
        method === "DELETE" &&
        url.pathname === "/storage/v1/object/story-images"
      )
        return json(
          {
            error: "temporarily unavailable",
            message: "temporarily unavailable",
          },
          503,
        );
      if (method === "DELETE" && url.pathname.startsWith("/rest/v1/")) {
        assert.ok(accounts.has(url.searchParams.get("owner_id")?.slice(3)));
        return json(null, 204);
      }
      if (
        method === "DELETE" &&
        url.pathname.startsWith("/auth/v1/admin/users/")
      )
        return json({});
      throw new Error(`Unexpected offline request ${method} ${url.pathname}`);
    };
    const project = hostedProject();
    const first = await project.createUser({
      email: "one@example.test",
      password: "Offline-fixture-only-1",
    });
    const second = await project.createUser({
      email: "two@example.test",
      password: "Offline-fixture-only-2",
    });
    assert.ifError(first.error);
    assert.ifError(second.error);
    const cookie = (user, domain) => {
      const token = [
        Buffer.from("{}").toString("base64url"),
        Buffer.from(JSON.stringify({ sub: user.id })).toString("base64url"),
        "offline-signature",
      ].join(".");
      return {
        name: `sb-${projectRef}-auth-token`,
        domain,
        path: "/",
        value: `base64-${Buffer.from(JSON.stringify({ access_token: token })).toString("base64url")}`,
      };
    };
    project.trackContext({
      cookies: async () => [
        cookie(first.data.user, "localhost"),
        cookie(second.data.user, "127.0.0.1"),
      ],
    });
    await assert.rejects(project.cleanup(), AggregateError);
    const revoked = requests.findIndex((r) => r.path === "/auth/v1/logout");
    const deleted = requests.findIndex((r) => r.method === "DELETE");
    assert.ok(revoked >= 0 && revoked < deleted);
    assert.equal(
      requests.slice(0, deleted).filter((r) => r.path === "/auth/v1/logout")
        .length,
      2,
    );
    assert.ok(
      requests.some(
        (r) =>
          r.method === "DELETE" &&
          r.path === `/auth/v1/admin/users/${second.data.user.id}`,
      ),
    );
    assert.ok(
      !requests.some(
        (r) =>
          r.method === "DELETE" &&
          r.path === `/auth/v1/admin/users/${first.data.user.id}`,
      ),
    );
    assert.ok(
      !requests.some(
        (r) => r.method === "GET" && r.path === "/auth/v1/admin/users",
      ),
    );
  }));

test("cleanup accepts an already revoked session but preserves unrelated 401/403 failures", () =>
  isolatedEnvironment(async () => {
    for (const [status, code, accepted] of [
      [403, "session_not_found", true],
      [401, "not_admin", false],
      [403, "not_admin", false],
    ]) {
      let account,
        deleted = false;
      globalThis.fetch = async (input, init = {}) => {
        const url = new URL(typeof input === "string" ? input : input.url),
          method = init.method || "GET";
        assert.equal(url.origin, projectUrl);
        if (method === "POST" && url.pathname === "/auth/v1/admin/users") {
          account = JSON.parse(init.body);
          return json(account);
        }
        if (method === "POST" && url.pathname === "/auth/v1/logout") {
          const response = json(
            { code, message: "Session state from hosted Auth" },
            status,
          );
          response.headers.set("X-Supabase-Api-Version", "2024-01-01");
          return response;
        }
        if (
          method === "GET" &&
          url.pathname.startsWith("/auth/v1/admin/users/")
        )
          return json(account);
        if (method === "GET" && url.pathname === "/rest/v1/media_objects")
          return json([]);
        if (method === "DELETE" && url.pathname.startsWith("/rest/v1/"))
          return json(null, 204);
        if (
          method === "DELETE" &&
          url.pathname === `/auth/v1/admin/users/${account.id}`
        ) {
          deleted = true;
          return json({});
        }
        throw new Error(`Unexpected offline request ${method} ${url.pathname}`);
      };
      const project = hostedProject();
      const created = await project.createUser({
        email: "revoked-session@example.test",
        password: "Offline-fixture-only-1",
      });
      assert.ifError(created.error);
      const token = [
        Buffer.from("{}").toString("base64url"),
        Buffer.from(JSON.stringify({ sub: created.data.user.id })).toString(
          "base64url",
        ),
        "offline-signature",
      ].join(".");
      project.trackContext({
        cookies: async () => [
          {
            name: `sb-${projectRef}-auth-token`,
            value: `base64-${Buffer.from(JSON.stringify({ access_token: token })).toString("base64url")}`,
          },
        ],
      });
      if (accepted) await project.cleanup();
      else await assert.rejects(project.cleanup(), AggregateError);
      assert.equal(
        deleted,
        true,
        "Account cleanup still runs after a revocation error.",
      );
    }
  }));
