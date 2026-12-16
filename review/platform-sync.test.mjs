import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";

test("membership uses the exact database-selected member and scopes it to the signed-in user", async () => {
  const row = { id: "selected", role: "guard", estates: { status: "active" } };
  const calls = [];
  const query = {
    select() {
      return this;
    },
    eq(...args) {
      calls.push(args);
      return this;
    },
    async maybeSingle() {
      return { data: row, error: null };
    },
  };
  const { fetchUsableMembership } = loadTs("../src/lib/membership.ts", {
    "@/lib/session-cache": { cached: (_key, _ttl, load) => load() },
  });
  const client = {
    rpc: async (name) => {
      assert.equal(name, "current_member_id");
      return { data: "selected", error: null };
    },
    from: () => query,
  };
  assert.equal(await fetchUsableMembership(client, "signed-in-user"), row);
  assert.deepEqual(calls, [
    ["id", "selected"],
    ["user_id", "signed-in-user"],
    ["status", "active"],
  ]);
});
test("no usable membership does not fetch an arbitrary estate", async () => {
  const { fetchUsableMembership } = loadTs("../src/lib/membership.ts", {
    "@/lib/session-cache": { cached: (_key, _ttl, load) => load() },
  });
  assert.equal(
    await fetchUsableMembership(
      {
        rpc: async () => ({ data: null, error: null }),
        from: () => assert.fail("must not query arbitrary memberships"),
      },
      "user",
    ),
    null,
  );
});
test("collection failure is surfaced rather than displayed as zero", async () => {
  let options;
  const { useManagedLevies } = loadTs("../src/hooks/useEstateSetup.ts", {
    "@tanstack/react-query": {
      useQuery: (value) => {
        options = value;
        return value;
      },
    },
    "@/contexts/AuthContext": {
      useAuth: () => ({ membership: { estate_id: "estate" }, role: "manager" }),
    },
    "@/lib/supabase/client": {
      supabase: {
        from: () => ({
          select() {
            return this;
          },
          eq() {
            return this;
          },
          order: async () => ({ data: [], error: null }),
        }),
        rpc: async () => ({ data: null, error: new Error("Summary unavailable") }),
      },
    },
  });
  useManagedLevies();
  await assert.rejects(options.queryFn, /Summary unavailable/);
});
