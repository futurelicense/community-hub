import { createSupabaseAdminClient } from "./supabase/admin.server";

const HF_ENDPOINTS = [
  "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3",
  "https://api-inference.huggingface.co/models/openai/whisper-large-v3",
];

function getHuggingFaceKey() {
  return process.env.HUGGINGFACE_API_KEY ?? process.env.HUGGINGFACE_TOKEN ?? "";
}

async function transcribeAudio(audioBytes: Uint8Array, hfKey: string): Promise<string> {
  let lastError = "Hugging Face request failed";

  for (const endpoint of HF_ENDPOINTS) {
    try {
      const hfRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${hfKey}`,
          "Content-Type": "application/octet-stream",
        },
        body: audioBytes,
      });

      if (!hfRes.ok) {
        lastError = `Hugging Face error (${hfRes.status}): ${(await hfRes.text()).slice(0, 500)}`;
        continue;
      }

      const hfJson = (await hfRes.json()) as { text?: string };
      return hfJson.text?.trim() ?? "";
    } catch (e) {
      lastError = (e as Error).message ?? "fetch failed";
    }
  }

  throw new Error(lastError);
}

export async function runTranscriptionJob(input: {
  meetingId: string;
  storagePath: string;
}) {
  const hfKey = getHuggingFaceKey();
  if (!hfKey) {
    throw new Error(
      "HUGGINGFACE_API_KEY not configured on the app server. Add it in Vercel env vars.",
    );
  }

  const admin = createSupabaseAdminClient();

  const { data: fileData, error: downloadErr } = await admin.storage
    .from("meeting-recordings")
    .download(input.storagePath);
  if (downloadErr || !fileData) {
    throw downloadErr ?? new Error("Could not download audio from meeting-recordings bucket");
  }

  const audioBytes = new Uint8Array(await fileData.arrayBuffer());
  if (audioBytes.byteLength === 0) throw new Error("Downloaded audio file is empty");

  const transcript = await transcribeAudio(audioBytes, hfKey);

  const { error: updateErr } = await admin
    .from("estate_meetings")
    .update({
      transcript_text: transcript,
      transcript_status: transcript ? "draft" : "none",
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.meetingId);
  if (updateErr) throw updateErr;
}

export async function markTranscriptionFailed(meetingId: string) {
  const admin = createSupabaseAdminClient();
  await admin
    .from("estate_meetings")
    .update({ transcript_status: "none", updated_at: new Date().toISOString() })
    .eq("id", meetingId);
}
