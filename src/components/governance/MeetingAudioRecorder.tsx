import { useMeetingRecorder } from "@/hooks/useMeetingRecorder";
import { Button } from "@/components/AppShell";
import { Loader2, Mic, Pause, Play, RotateCcw, Square, Upload } from "lucide-react";

type Props = {
  meetingId: string;
  disclosed: boolean;
  onDisclosedChange: (v: boolean) => void;
  uploading?: boolean;
  onUpload: (file: File) => Promise<void>;
};

export function MeetingAudioRecorder({
  meetingId,
  disclosed,
  onDisclosedChange,
  uploading = false,
  onUpload,
}: Props) {
  const recorder = useMeetingRecorder();

  const startRecording = async () => {
    if (!disclosed) return;
    await recorder.start();
  };

  const submitRecording = async () => {
    const file = recorder.buildFile(meetingId);
    if (!file) return;
    await onUpload(file);
    recorder.reset();
  };

  const busy = uploading || recorder.isActive;

  return (
    <div className="mt-4 rounded-xl border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div
            className={
              "grid h-10 w-10 place-items-center rounded-xl " +
              (recorder.status === "recording" ? "bg-destructive/15 text-destructive animate-pulse" : "bg-primary/15 text-gold")
            }
          >
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-medium">Record on platform</div>
            <div className="text-xs text-muted-foreground">
              {recorder.status === "idle" && "Use your device microphone during the meeting"}
              {recorder.status === "recording" && `Recording · ${recorder.elapsedLabel}`}
              {recorder.status === "paused" && `Paused · ${recorder.elapsedLabel}`}
              {recorder.status === "stopped" && `Ready to transcribe · ${recorder.elapsedLabel}`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {recorder.status === "idle" && (
            <Button onClick={startRecording} disabled={!disclosed || busy}>
              <Mic className="h-4 w-4" /> Start recording
            </Button>
          )}
          {recorder.status === "recording" && (
            <>
              <Button variant="outline" onClick={recorder.pause}>
                <Pause className="h-4 w-4" /> Pause
              </Button>
              <Button variant="outline" onClick={recorder.stop}>
                <Square className="h-4 w-4" /> Stop
              </Button>
            </>
          )}
          {recorder.status === "paused" && (
            <>
              <Button onClick={recorder.resume}>
                <Play className="h-4 w-4" /> Resume
              </Button>
              <Button variant="outline" onClick={recorder.stop}>
                <Square className="h-4 w-4" /> Stop
              </Button>
            </>
          )}
          {recorder.status === "stopped" && (
            <>
              <Button variant="ghost" onClick={recorder.reset} disabled={uploading}>
                <RotateCcw className="h-4 w-4" /> Re-record
              </Button>
              <Button onClick={submitRecording} disabled={uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Transcribing…
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> Transcribe recording
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      <label className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={disclosed}
          onChange={(e) => onDisclosedChange(e.target.checked)}
          disabled={recorder.isActive || uploading}
        />
        <span>Residents were informed this meeting would be recorded (required before recording)</span>
      </label>

      {recorder.error && <p className="mt-3 text-sm text-destructive">{recorder.error}</p>}

      {recorder.previewUrl && recorder.status === "stopped" && (
        <audio src={recorder.previewUrl} controls className="mt-4 w-full" preload="metadata" />
      )}
    </div>
  );
}
