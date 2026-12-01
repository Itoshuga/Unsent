import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { withHostedProject } from "../helpers/hosted-project.mjs";

test("private profiles enforce ownership, restricted columns and constraints through the real API", async () =>
  withHostedProject(async (stack) => {
    const password = `Test-${randomUUID()}-only`;
    const created = [];
    for (const displayName of ["Reader A", "Reader B"]) {
      const email = `rls-${randomUUID()}@example.test`;
      const result = await stack.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: displayName },
      });
      assert.ifError(result.error);
      assert.ok(result.data.user);
      created.push(result.data.user);
    }
    const [userA, userB] = created;
    const clientA = stack.client();
    const clientB = stack.client();
    assert.ifError(
      (await clientA.auth.signInWithPassword({ email: userA.email, password }))
        .error,
    );
    assert.ifError(
      (await clientB.auth.signInWithPassword({ email: userB.email, password }))
        .error,
    );
    const own = await clientA
      .from("profiles")
      .select("user_id,display_name")
      .in("user_id", [userA.id, userB.id]);
    assert.ifError(own.error);
    assert.deepEqual(own.data, [
      { user_id: userA.id, display_name: "Reader A" },
    ]);
    const other = await clientA
      .from("profiles")
      .select("user_id")
      .eq("user_id", userB.id);
    assert.ifError(other.error);
    assert.deepEqual(other.data, []);
    const crossUpdate = await clientA
      .from("profiles")
      .update({ display_name: "Changed by A" })
      .eq("user_id", userB.id)
      .select("user_id");
    assert.ifError(crossUpdate.error);
    assert.deepEqual(crossUpdate.data, []);
    const unchanged = await clientB
      .from("profiles")
      .select("display_name")
      .eq("user_id", userB.id)
      .single();
    assert.equal(unchanged.data.display_name, "Reader B");
    assert.equal(
      (
        await stack
          .client()
          .from("profiles")
          .select("user_id")
          .in("user_id", [userA.id, userB.id])
      ).error?.code,
      "42501",
    );
    assert.equal(
      (
        await clientA
          .from("profiles")
          .update({ user_id: userB.id })
          .eq("user_id", userA.id)
      ).error?.code,
      "42501",
    );
    assert.equal(
      (
        await clientA
          .from("profiles")
          .insert({ user_id: randomUUID(), display_name: "Injected" })
      ).error?.code,
      "42501",
    );
    assert.equal(
      (await clientA.from("profiles").delete().eq("user_id", userA.id)).error
        ?.code,
      "42501",
    );
    assert.equal(
      (
        await clientA
          .from("profiles")
          .update({ display_name: " " })
          .eq("user_id", userA.id)
      ).error?.code,
      "23514",
    );
    const validUpdate = await clientA
      .from("profiles")
      .update({ display_name: "Updated reader" })
      .eq("user_id", userA.id)
      .select("display_name")
      .single();
    assert.ifError(validUpdate.error);
    assert.equal(validUpdate.data.display_name, "Updated reader");
  }));
