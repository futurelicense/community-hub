import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderStatus = "idle" | "recording" | "paused" | "stopped";

function pickMimeType(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function useMeetingRecorder() {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);

  const previewUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);
  const pausedAccumRef = useRef(0);
  const pauseStartedRef = useRef<number | null>(null);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const clearPreview = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
    setPreviewBlob(null);
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    const rec = mediaRecorderRef.current;
    if (rec) {
      rec.onstop = null;
      rec.ondataavailable = null;
      rec.onerror = null;
      if (rec.state !== "inactive") rec.stop();
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    stopTracks();
    clearPreview();
    setStatus("idle");
    setElapsedSec(0);
    setError(null);
    startedAtRef.current = 0;
    pausedAccumRef.current = 0;
    pauseStartedRef.current = null;
  }, [stopTracks, clearPreview]);

  const tickElapsed = useCallback(() => {
    if (!startedAtRef.current) return;
    const pauseExtra = pauseStartedRef.current != null ? Date.now() - pauseStartedRef.current : 0;
    const ms = Date.now() - startedAtRef.current - pausedAccumRef.current - pauseExtra;
    setElapsedSec(Math.max(0, Math.floor(ms / 1000)));
  }, []);

  const start = useCallback(async () => {
    setError(null);
    clearPreview();
    chunksRef.current = [];

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording is not supported on this device.");
      return;
    }

    const mimeType = pickMimeType();
    if (!mimeType) {
      setError("This browser cannot record audio in a supported format.");
      return;
    }
    mimeTypeRef.current = mimeType;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewBlob(blob);
        setPreviewUrl(url);
        setStatus("stopped");
        stopTracks();
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
      };

      recorder.onerror = () => {
        reset();
        setError("Recording failed. Try again.");
      };

      recorder.start(1000);
      startedAtRef.current = Date.now();
      pausedAccumRef.current = 0;
      pauseStartedRef.current = null;
      setElapsedSec(0);
      setStatus("recording");
      timerRef.current = setInterval(tickElapsed, 500);
    } catch (e) {
      stopTracks();
      const msg = (e as Error).message || "Microphone permission denied.";
      setError(msg.includes("Permission") ? "Allow microphone access to record the meeting." : msg);
    }
  }, [clearPreview, reset, stopTracks, tickElapsed]);

  const pause = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state !== "recording") return;
    rec.pause();
    pauseStartedRef.current = Date.now();
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state !== "paused" || pauseStartedRef.current == null) return;
    pausedAccumRef.current += Date.now() - pauseStartedRef.current;
    pauseStartedRef.current = null;
    rec.resume();
    setStatus("recording");
  }, []);

  const stop = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state === "inactive") return;
    if (rec.state === "paused") {
      if (pauseStartedRef.current != null) {
        pausedAccumRef.current += Date.now() - pauseStartedRef.current;
        pauseStartedRef.current = null;
      }
    }
    rec.stop();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      reset();
    };
  }, [reset]);

  const buildFile = useCallback(
    (meetingId: string): File | null => {
      if (!previewBlob) return null;
      const ext = mimeTypeRef.current.includes("mp4") ? "m4a" : "webm";
      return new File([previewBlob], `meeting-${meetingId}-${Date.now()}.${ext}`, {
        type: previewBlob.type || mimeTypeRef.current,
      });
    },
    [previewBlob],
  );

  return {
    status,
    elapsedLabel: formatElapsed(elapsedSec),
    error,
    previewUrl,
    previewBlob,
    start,
    pause,
    resume,
    stop,
    reset,
    buildFile,
    isActive: status === "recording" || status === "paused",
  };
}
