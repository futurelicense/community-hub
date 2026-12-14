import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const stripTypeScriptTypes = (source) =>
  ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
const routes = stripTypeScriptTypes(
  readFileSync(new URL("../src/lib/oyadrop-routes.ts", import.meta.url), "utf8"),
);
const { isAllowedOyaDropRequest, isOyaDropPublicPath } = await import(
  `data:text/javascript;base64,${Buffer.from(routes).toString("base64")}`
);

const source = stripTypeScriptTypes(
  readFileSync(new URL("../src/lib/oya-drop-proxy.ts", import.meta.url), "utf8"),
)
  .replace(/^import[\s\S]*?from "@tanstack\/react-start";\s*/, "")
  .replace(/^import[\s\S]*?from "@\/lib\/oyadrop-routes";\s*/, "")
  .replace(/^import[^;]+;\s*/, "")
  .replace("export const oyaDropProxy", "const oyaDropProxy")
  .replace(
    'await import("./supabase/server.server")',
    "({ createSupabaseServerClient: mockCreateSupabaseServerClient })",
  );
function makeProxy(user, serviceOk = true) {
  const calls = [];
  const chain = { inputValidator: () => chain, handler: (fn) => fn };
  const handler = new Function(
    "createServerFn",
    "isAllowedOyaDropRequest",
    "isOyaDropPublicPath",
    "fetchOyaDropUpstream",
    "parseOyaDropUpstreamJson",
    "mockCreateSupabaseServerClient",
    `${source}; return oyaDropProxy;`,
  )(
    () => chain,
    isAllowedOyaDropRequest,
    isOyaDropPublicPath,
    async (url, init) => {
      calls.push({ url, init });
      return { status: 200, body: "{}" };
    },
    JSON.parse,
    () => ({
      auth: { getUser: async () => ({ data: { user } }) },
      rpc: async (name) => {
        assert.equal(name, "member_service_ok");
        return { data: serviceOk, error: null };
      },
    }),
  );
  return { handler, calls };
}
test("allowlist rejects traversal, unknown routes, and catalog writes", () => {
  for (const path of [
    "/api/external/../admin",
    "/api/external/%2e%2e/admin",
    "/api/external/admin",
    "/api/external/beauty/public/secret",
  ]) {
    assert.equal(isAllowedOyaDropRequest(path, "GET"), false);
  }
  assert.equal(isAllowedOyaDropRequest("/api/external/supermarket/public", "POST"), false);
  assert.equal(isAllowedOyaDropRequest("/api/external/laundry/public/12/orders", "POST"), true);
});
test("client public flag cannot bypass authentication", async () => {
  const { handler, calls } = makeProxy(null);
  const result = await handler({
    data: { path: "/api/external/supermarket/cart", isPublic: true, clerkUserId: "victim" },
  });
  assert.equal(result.status, 401);
  assert.equal(calls.length, 0);
});
test("query aliases and body identity are replaced with authenticated identity", async () => {
  const { handler, calls } = makeProxy({ id: "real-user", email: "real@example.com" });
  const result = await handler({
    data: {
      path: "/api/external/supermarket/cart?clerkUserId=victim&userId=victim&clerkUserId=other",
      method: "POST",
      clerkUserId: "victim",
      bodyJson: JSON.stringify({ clerkUserId: "victim", userId: "victim", quantity: 2 }),
    },
  });
  assert.equal(result.ok, true);
  const url = new URL(calls[0].url);
  assert.deepEqual(url.searchParams.getAll("clerkUserId"), ["myvila_real-user"]);
  assert.equal(url.searchParams.has("userId"), false);
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    quantity: 2,
    clerkUserId: "myvila_real-user",
  });
});
test("sync-user cannot override verified email or role", async () => {
  const { handler, calls } = makeProxy({ id: "real-user", email: "real@example.com" });
  await handler({
    data: {
      path: "/api/external/oya-eat-provider/sync-user",
      method: "POST",
      bodyJson: '{"email":"victim@example.com","role":"admin"}',
    },
  });
  assert.equal(JSON.parse(calls[0].init.body).email, "real@example.com");
  assert.equal(JSON.parse(calls[0].init.body).role, "client");
});
test("public catalog remains available without authentication", async () => {
  const { handler, calls } = makeProxy(null);
  assert.equal((await handler({ data: { path: "/api/external/supermarket/public" } })).ok, true);
  assert.equal(calls.length, 1);
});
test("levy-suspended residents cannot use the marketplace", async () => {
  const { handler, calls } = makeProxy({ id: "real-user", email: "real@example.com" }, false);
  const result = await handler({ data: { path: "/api/external/supermarket/cart" } });
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
  assert.equal(calls.length, 0);
});
