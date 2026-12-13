import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";

function edge({ user = { id: "manager" }, permitted = true, providerFails = false } = {}) {
  let handler;
  const calls = { downloads: 0, upstream: 0, completions: [] };
  const originalDeno = globalThis.Deno;
  const originalFetch = globalThis.fetch;
  globalThis.Deno = {
    env: { get: () => "test-value" },
    serve(fn) {
      handler = fn;
    },
  };
  globalThis.fetch = async () => {
    calls.upstream++;
    return {
      ok: !providerFails,
      status: providerFails ? 503 : 200,
      json: async () => ({ text: "Transcript" }),
    };
  };
  const client = {
    auth: { getUser: async () => ({ data: { user } }) },
    async rpc(name, args) {
      if (name === "claim_meeting_transcription")
        return permitted ? { data: "job-token" } : { error: new Error("Denied") };
      calls.completions.push(args);
      return {};
    },
    storage: {
      from: () => ({
        download: async () => {
          calls.downloads++;
          return { data: new Blob(["recording"]) };
        },
      }),
    },
  };
  loadTs("../supabase/functions/transcribe-meeting/index.ts", {
    "npm:@supabase/supabase-js@2": { createClient: () => client },
  });
  return {
    calls,
    invoke: () =>
      handler(
        new Request("https://example.com", {
          method: "POST",
          headers: { Authorization: "Bearer test" },
          body: JSON.stringify({
            meetingId: "meeting",
            storagePath: "estate/meeting/recording.webm",
          }),
        }),
      ),
    close: () => {
      globalThis.Deno = originalDeno;
      globalThis.fetch = originalFetch;
    },
  };
}

test("transcription rejects unauthenticated users before accessing recordings", async () => {
  const harness = edge({ user: null });
  try {
    assert.equal((await harness.invoke()).status, 401);
    assert.equal(harness.calls.downloads, 0);
  } finally {
    harness.close();
  }
});
test("transcription requires a successful permission and recording claim", async () => {
  const harness = edge({ permitted: false });
  try {
    assert.equal((await harness.invoke()).status, 403);
    assert.equal(harness.calls.downloads, 0);
    assert.equal(harness.calls.upstream, 0);
    assert.equal(harness.calls.completions.length, 0);
  } finally {
    harness.close();
  }
});
test("successful transcription finishes only the claimed job and recording", async () => {
  const harness = edge();
  try {
    assert.equal((await harness.invoke()).status, 200);
    assert.deepEqual(harness.calls.completions, [
      {
        p_meeting_id: "meeting",
        p_job_id: "job-token",
        p_storage_path: "estate/meeting/recording.webm",
        p_transcript: "Transcript",
      },
    ]);
  } finally {
    harness.close();
  }
});
test("provider failure releases only the claimed job", async () => {
  const harness = edge({ providerFails: true });
  try {
    assert.equal((await harness.invoke()).status, 500);
    assert.equal(harness.calls.completions[0].p_job_id, "job-token");
    assert.equal(harness.calls.completions[0].p_transcript, null);
  } finally {
    harness.close();
  }
});
