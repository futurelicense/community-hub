import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";

/** Turn Supabase Edge Function invoke errors into a user-visible message. */
export async function formatFunctionsInvokeError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const payload = await error.context.json();
      if (payload && typeof payload === "object" && "error" in payload && payload.error) {
        return String(payload.error);
      }
    } catch {
      // fall through
    }
    return `Edge function error (HTTP ${error.context.status}). Check Supabase function logs.`;
  }

  if (error instanceof FunctionsRelayError) {
    return "Supabase could not reach the Edge Function. Redeploy transcribe-meeting and try again.";
  }

  if (error instanceof FunctionsFetchError) {
    return (
      "Could not reach transcribe-meeting (network/CORS). " +
      "Redeploy the Edge Function — a broken function blocks browser requests before transcription starts."
    );
  }

  if (error instanceof Error) return error.message;
  return "Transcription request failed";
}
