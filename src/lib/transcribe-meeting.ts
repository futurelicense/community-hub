import { createServerFn } from "@tanstack/react-start";

type TranscribeInput = {
  meetingId: string;
  storagePath: string;
};

async function scheduleBackground(work: Promise<void>) {
  if (process.env.VERCEL === "1") {
    try {
      const { waitUntil } = await import("@vercel/functions");
      waitUntil(work);
      return;
    } catch {
      // fall through to await in case @vercel/functions is unavailable
    }
  }
  await work;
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
    const { runTranscriptionJob, markTranscriptionFailed } =
      await import("./transcribe-meeting-core.server");

    const userClient = createSupabaseServerClient();
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    const { data: jobId, error: claimError } = await userClient.rpc("claim_meeting_transcription", {
      p_meeting_id: data.meetingId,
      p_storage_path: data.storagePath,
    });
    if (claimError || !jobId) throw claimError ?? new Error("Transcription could not start");
    const claimed = { ...data, jobId };
    const job = runTranscriptionJob(claimed).catch(async (err) => {
      console.error("[transcribe-meeting]", err);
      await markTranscriptionFailed(claimed);
      if (process.env.VERCEL !== "1") throw err;
    });

    await scheduleBackground(job);

    return { started: true as const };
  });
