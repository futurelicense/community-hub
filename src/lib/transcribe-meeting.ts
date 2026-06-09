import { createServerFn } from "@tanstack/react-start";

type TranscribeInput = {
  meetingId: string;
  storagePath: string;
};

function getHuggingFaceKey() {
  return process.env.HUGGINGFACE_API_KEY ?? process.env.HUGGINGFACE_TOKEN ?? "";
}

export const transcribeMeetingRecording = createServerFn({ method: "POST" })
  .inputValidator((data: TranscribeInput) => {
    if (!data?.meetingId || !data?.storagePath) {
      throw new Error("meetingId and storagePath required");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const { createSupabaseServerClient } = await import("./supabase/server.server");
    const { createSupabaseAdminClient } = await import("./supabase/admin.server");

    const userClient = createSupabaseServerClient();
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    const { data: meeting, error: meetingErr } = await userClient
      .from("estate_meetings")
      .select("id, estate_id")
      .eq("id", data.meetingId)
      .maybeSingle();
    if (meetingErr || !meeting) throw new Error("Meeting not found or access denied");
    if (!data.storagePath.startsWith(`${meeting.estate_id}/`)) {
      throw new Error("Invalid storage path for this meeting");
    }

    const hfKey = getHuggingFaceKey();
    if (!hfKey) {
      throw new Error(
        "HUGGINGFACE_API_KEY not configured on the app server. Add it in Vercel env vars.",
      );
    }

    const admin = createSupabaseAdminClient();

    const { data: fileData, error: downloadErr } = await admin.storage
      .from("meeting-recordings")
      .download(data.storagePath);
    if (downloadErr || !fileData) {
      throw downloadErr ?? new Error("Could not download audio from meeting-recordings bucket");
    }

    const audioBytes = new Uint8Array(await fileData.arrayBuffer());
    if (audioBytes.byteLength === 0) throw new Error("Downloaded audio file is empty");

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

    const { error: updateErr } = await admin
      .from("estate_meetings")
      .update({
        transcript_text: transcript,
        transcript_status: transcript ? "draft" : "none",
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.meetingId);
    if (updateErr) throw updateErr;

    return { ok: true as const, transcriptLength: transcript.length };
  });
