import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = ts
  .transpileModule(
    readFileSync(
      new URL("../supabase/functions/verify-paystack-topup/index.ts", import.meta.url),
      "utf8",
    ),
    {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    },
  )
  .outputText.replace(/^import[^;]+;\s*/, "")
  .replace(/export \{\};?/, "");
function setup({
  owner = "user-1",
  amount = 50000,
  rpcError = null,
  reference = `myvila_${"a".repeat(32)}`,
} = {}) {
  let handler;
  const calls = { credits: 0, upstream: 0, intents: [] };
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1", email: "owner@example.com" } } }),
    },
    from(table) {
      const filters = {};
      const query = {
        select() {
          return this;
        },
        eq(key, value) {
          filters[key] = value;
          return this;
        },
        order() {
          return this;
        },
        limit() {
          return this;
        },
        async maybeSingle() {
          return {
            data:
              table === "wallet_topup_intents"
                ? { member_id: "member-1", amount_kobo: 50000 }
                : filters.user_id === owner
                  ? { id: "member-1" }
                  : null,
          };
        },
        async insert(row) {
          calls.intents.push(row);
          return {};
        },
      };
      return query;
    },
    async rpc(name) {
      if (name === "current_member_id") return { data: "member-1", error: null };
      calls.credits++;
      return { data: { ok: true, balance: 500 }, error: rpcError };
    },
  };
  new Function("createClient", "Deno", "fetch", source)(
    () => client,
    {
      env: { get: () => "test-key" },
      serve: (fn) => {
        handler = fn;
      },
    },
    async () => {
      calls.upstream++;
      return {
        ok: true,
        json: async () => ({
          status: true,
          data: {
            status: "success",
            currency: "NGN",
            reference,
            amount,
          },
        }),
      };
    },
  );
  return {
    calls,
    invoke: async (body) =>
      handler(
        new Request("https://example.com", {
          method: "POST",
          headers: { Authorization: "Bearer test" },
          body: JSON.stringify(body),
        }),
      ),
  };
}
test("initialization uses a server reference and verified email", async () => {
  const { invoke, calls } = setup();
  const response = await invoke({
    action: "initialize",
    amountKobo: 50000,
    reference: "client-reference",
  });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.match(data.reference, /^myvila_[a-f0-9]{32}$/);
  assert.equal(data.email, "owner@example.com");
  assert.equal(calls.intents[0].member_id, "member-1");
});
test("another user cannot claim a reference", async () => {
  const { invoke, calls } = setup({ owner: "victim" });
  assert.equal((await invoke({ reference: `myvila_${"a".repeat(32)}` })).status, 403);
  assert.equal(calls.upstream, 0);
  assert.equal(calls.credits, 0);
});
test("wrong payment amount is rejected", async () => {
  const { invoke, calls } = setup({ amount: 1 });
  assert.equal((await invoke({ reference: `myvila_${"a".repeat(32)}` })).status, 400);
  assert.equal(calls.credits, 0);
});
test("verified payment uses transactional credit RPC", async () => {
  const { invoke, calls } = setup();
  assert.equal((await invoke({ reference: `myvila_${"a".repeat(32)}` })).status, 200);
  assert.equal(calls.credits, 1);
});
test("credit failure is returned as an error", async () => {
  const { invoke } = setup({ rpcError: new Error("database unavailable") });
  assert.equal((await invoke({ reference: `myvila_${"a".repeat(32)}` })).status, 500);
});
