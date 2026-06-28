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
    const { runTranscriptionJob, markTranscriptionFailed } = await import(
      "./transcribe-meeting-core.server"
    );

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

    const job = runTranscriptionJob(data).catch(async (err) => {
      console.error("[transcribe-meeting]", err);
      try {
        await markTranscriptionFailed(data.meetingId);
      } catch (resetErr) {
        console.error("[transcribe-meeting] failed to reset status", resetErr);
      }
    });

    await scheduleBackground(job);

    return { started: true as const };
  });
