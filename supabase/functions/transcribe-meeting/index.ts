import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getHuggingFaceKey() {
  return Deno.env.get("HUGGINGFACE_API_KEY") ?? Deno.env.get("HUGGINGFACE_TOKEN") ?? "";
}

async function markTranscriptFailed(
  supabase: ReturnType<typeof createClient>,
  meetingId: string,
) {
  await supabase
    .from("estate_meetings")
    .update({ transcript_status: "none", updated_at: new Date().toISOString() })
    .eq("id", meetingId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let meetingId: string | undefined;

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return jsonResponse({ error: "Supabase env not configured on Edge Function" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    let body: { meetingId?: string; storagePath?: string };
    try {
      body = (await req.json()) as { meetingId?: string; storagePath?: string };
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    meetingId = body.meetingId;
    const storagePath = body.storagePath;

    if (!meetingId || !storagePath) {
      return jsonResponse({ error: "meetingId and storagePath required" }, 400);
    }

    const hfKey = getHuggingFaceKey();
    if (!hfKey) {
      await markTranscriptFailed(supabase, meetingId);
      return jsonResponse(
        {
          error:
            "HUGGINGFACE_API_KEY not configured. Set it via: supabase secrets set HUGGINGFACE_API_KEY=hf_...",
        },
        500,
      );
    }

    const { data: fileData, error: downloadErr } = await supabase.storage
      .from("meeting-recordings")
      .download(storagePath);
    if (downloadErr || !fileData) {
      throw downloadErr ?? new Error("Could not download audio from meeting-recordings bucket");
    }

    const audioBytes = new Uint8Array(await fileData.arrayBuffer());
    if (audioBytes.byteLength === 0) {
      throw new Error("Downloaded audio file is empty");
    }

    const hfRes = await fetch(
      "https://api-inference.huggingface.co/models/openai/whisper-large-v3",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${hfKey}`,
          "Content-Type": "application/octet-stream",
        },
        body: audioBytes,
      },
    );

    if (!hfRes.ok) {
      const errText = await hfRes.text();
      throw new Error(`Hugging Face error (${hfRes.status}): ${errText.slice(0, 500)}`);
    }

    const hfJson = (await hfRes.json()) as { text?: string };
    const transcript = hfJson.text?.trim() ?? "";

    const { error: updateErr } = await supabase
      .from("estate_meetings")
      .update({
        transcript_text: transcript,
        transcript_status: transcript ? "draft" : "none",
        updated_at: new Date().toISOString(),
      })
      .eq("id", meetingId);
    if (updateErr) throw updateErr;

    return jsonResponse({ ok: true, transcriptLength: transcript.length });
  } catch (e) {
    console.error("[transcribe-meeting]", e);

    if (meetingId) {
      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        if (supabaseUrl && serviceKey) {
          const supabase = createClient(supabaseUrl, serviceKey);
          await markTranscriptFailed(supabase, meetingId);
        }
      } catch (resetErr) {
        console.error("[transcribe-meeting] failed to reset status", resetErr);
      }
    }

    return jsonResponse({ error: (e as Error).message ?? "Transcription failed" }, 500);
  }
});
