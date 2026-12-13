import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let claimed: { meetingId: string; storagePath: string; jobId: string } | undefined;
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Unauthorized" }, 401);
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: authorization } },
      },
    );
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "Unauthorized" }, 401);
    const { meetingId, storagePath } = await req.json();
    if (typeof meetingId !== "string" || typeof storagePath !== "string") {
      return json({ error: "meetingId and storagePath required" }, 400);
    }
    const hfKey = Deno.env.get("HUGGINGFACE_API_KEY") ?? Deno.env.get("HUGGINGFACE_TOKEN");
    if (!hfKey) return json({ error: "Transcription is not configured" }, 503);
    const { data: jobId, error: claimError } = await userClient.rpc("claim_meeting_transcription", {
      p_meeting_id: meetingId,
      p_storage_path: storagePath,
    });
    if (claimError || !jobId)
      return json({ error: "Meeting unavailable, unauthorized, or already processing" }, 403);
    claimed = { meetingId, storagePath, jobId };
    const { data: file, error: fileError } = await admin.storage
      .from("meeting-recordings")
      .download(storagePath);
    if (fileError || !file || !file.size) throw fileError ?? new Error("Empty recording");
    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${hfKey}`, "Content-Type": "application/octet-stream" },
        body: await file.arrayBuffer(),
        signal: AbortSignal.timeout(120_000),
      },
    );
    if (!response.ok) throw new Error(`Transcription provider returned ${response.status}`);
    const payload = await response.json();
    const transcript = typeof payload.text === "string" ? payload.text.trim() : "";
    const { error } = await admin.rpc("finish_meeting_transcription", {
      p_meeting_id: meetingId,
      p_job_id: jobId,
      p_storage_path: storagePath,
      p_transcript: transcript,
    });
    if (error) throw error;
    return json({ ok: true, transcriptLength: transcript.length });
  } catch (error) {
    console.error("[transcribe-meeting]", error);
    if (claimed) {
      const { error: resetError } = await admin.rpc("finish_meeting_transcription", {
        p_meeting_id: claimed.meetingId,
        p_job_id: claimed.jobId,
        p_storage_path: claimed.storagePath,
        p_transcript: null,
      });
      if (resetError) console.error("[transcribe-meeting] reset failed", resetError);
    }
    return json({ error: "Transcription failed. Please try again." }, 500);
  }
});
