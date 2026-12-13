import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { loadTs } from "./load-ts.mjs";
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { membership: { id: "member", estate_id: "estate", role: "resident" } };
const { queryKeys } = loadTs("../src/lib/query-keys.ts");
const sleep = () => new Promise((resolve) => setTimeout(resolve, 20));

function database() {
  const requests = [];
  const supabase = {
    from(table) {
      const request = { table, filters: {}, range: null, limit: null };
      requests.push(request);
      const query = {
        select() {
          return this;
        },
        eq(key, value) {
          request.filters[key] = value;
          return this;
        },
        order() {
          return this;
        },
        in() {
          return this;
        },
        range(start, end) {
          request.range = [start, end];
          return this;
        },
        limit(value) {
          request.limit = value;
          return this;
        },
        async single() {
          return { data: { id: "wallet", balance: 500 } };
        },
        then(resolve, reject) {
          let data;
          if (table === "estate_members") data = [{ id: "member", unit_label: "A1" }];
          else if (table === "entry_logs")
            data = Array.from({ length: request.limit ?? 20 }, (_, index) => ({
              id: index,
              at: new Date().toISOString(),
            }));
          else
            data = Array.from({ length: request.range?.[0] === 50 ? 1 : 50 }, (_, index) => ({
              id: `${request.range?.[0] ?? 0}-${index}`,
              host_member_id: "member",
              created_at: new Date().toISOString(),
              at: new Date().toISOString(),
              amount: 1,
            }));
          return Promise.resolve({ data }).then(resolve, reject);
        },
      };
      return query;
    },
    channel() {
      return {
        on() {
          return this;
        },
        subscribe() {
          return this;
        },
      };
    },
    removeChannel() {},
  };
  return { supabase, requests };
}

async function mount(hook) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  let latest, tree;
  function Harness() {
    latest = hook();
    return null;
  }
  await act(async () => {
    tree = create(
      React.createElement(QueryClientProvider, { client }, React.createElement(Harness)),
    );
  });
  for (let i = 0; i < 10 && !latest.data; i++) await act(sleep);
  return {
    get latest() {
      return latest;
    },
    async close() {
      await act(async () => tree.unmount());
      client.clear();
    },
  };
}

test("visitor pages are bounded, scoped to the resident, and can load older history", async () => {
  const { supabase, requests } = database();
  const { useVisitors } = loadTs("../src/hooks/useVisitors.ts", {
    "@/lib/supabase/client": { supabase },
    "@/lib/query-keys": { queryKeys },
    "@/contexts/AuthContext": { useAuth: () => auth },
    "@/lib/format": { genCode: () => "ABCDEF" },
  });
  const harness = await mount(useVisitors);
  try {
    assert.equal(harness.latest.data.length, 50);
    assert.equal(requests.find((r) => r.table === "visitors").filters.host_member_id, "member");
    await act(async () => {
      await harness.latest.fetchNextPage();
    });
    await act(sleep);
    assert.equal(harness.latest.data.length, 51);
    assert.equal(harness.latest.hasNextPage, false);
    assert.deepEqual(
      requests.filter((r) => r.table === "visitors").map((r) => r.range),
      [
        [0, 49],
        [50, 99],
      ],
    );
  } finally {
    await harness.close();
  }
});

test("wallet history can load a second page without fetching all transactions", async () => {
  const { supabase, requests } = database();
  const { useWallet } = loadTs("../src/hooks/useWallet.ts", {
    "@/lib/supabase/client": { supabase },
    "@/lib/query-keys": { queryKeys },
    "@/contexts/AuthContext": { useAuth: () => auth },
  });
  const harness = await mount(useWallet);
  try {
    for (let i = 0; i < 10 && harness.latest.data.transactions.length === 0; i++) await act(sleep);
    assert.equal(harness.latest.data.transactions.length, 50);
    await act(async () => {
      await harness.latest.fetchNextPage();
    });
    await act(sleep);
    assert.equal(harness.latest.data.transactions.length, 51);
    assert.deepEqual(
      requests.filter((r) => r.table === "wallet_transactions").map((r) => r.range),
      [
        [0, 49],
        [50, 99],
      ],
    );
  } finally {
    await harness.close();
  }
});

test("limited dashboard entries do not replace the full security log cache", async () => {
  const { supabase } = database();
  const { useEntries } = loadTs("../src/hooks/useEntries.ts", {
    "@/lib/supabase/client": { supabase },
    "@/lib/query-keys": { queryKeys },
    "@/contexts/AuthContext": { useAuth: () => auth },
  });
  const harness = await mount(() => ({ short: useEntries(6), full: useEntries() }));
  try {
    for (let i = 0; i < 10 && !harness.latest.full.data; i++) await act(sleep);
    assert.equal(harness.latest.short.data.length, 6);
    assert.equal(harness.latest.full.data.length, 20);
  } finally {
    await harness.close();
  }
});
