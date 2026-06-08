import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function markTranscriptFailed(supabase: ReturnType<typeof createClient>, meetingId: string) {
  await supabase
    .from("estate_meetings")
    .update({ transcript_status: "none", updated_at: new Date().toISOString() })
    .eq("id", meetingId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  let meetingId: string | undefined;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as {
      meetingId?: string;
      storagePath?: string;
    };
    meetingId = body.meetingId;
    const storagePath = body.storagePath;

    if (!meetingId || !storagePath) {
      return new Response(JSON.stringify({ error: "meetingId and storagePath required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const hfKey = Deno.env.get("HUGGINGFACE_API_KEY");
    if (!hfKey) {
      await markTranscriptFailed(supabase, meetingId);
      return new Response(
        JSON.stringify({
          error: "HUGGINGFACE_API_KEY not configured. Set it in Supabase Edge Function secrets.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const { data: fileData, error: downloadErr } = await supabase.storage
      .from("meeting-recordings")
      .download(storagePath);
    if (downloadErr || !fileData) throw downloadErr ?? new Error("Could not download audio");

    const audioBytes = new Uint8Array(await fileData.arrayBuffer());
    const hfRes = await fetch("https://api-inference.huggingface.co/models/openai/whisper-large-v3", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfKey}`,
        "Content-Type": "application/octet-stream",
      },
      body: audioBytes,
    });

    if (!hfRes.ok) {
      const errText = await hfRes.text();
      throw new Error(`Hugging Face error: ${errText}`);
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

    return new Response(JSON.stringify({ ok: true, transcriptLength: transcript.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    if (meetingId) {
      await markTranscriptFailed(supabase, meetingId);
    }
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
