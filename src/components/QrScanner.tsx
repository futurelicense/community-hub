import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Camera, CameraOff, ImageUp, Loader2, RefreshCw } from "lucide-react";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";

export type QrScannerStatus = "idle" | "starting" | "active" | "error";

type QrScannerProps = {
  onCode: (code: string) => void;
  onScanRejected?: (raw: string) => void;
  onStatusChange?: (status: QrScannerStatus) => void;
  /** When true, ignores new scans but keeps the camera running */
  paused?: boolean;
  processing?: boolean;
  className?: string;
};

export function QrScanner({
  onCode,
  onScanRejected,
  onStatusChange,
  paused = false,
  processing = false,
  className = "",
}: QrScannerProps) {
  const elementId = useId().replace(/:/g, "");
  const onCodeRef = useRef(onCode);
  const onRejectedRef = useRef(onScanRejected);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const lastScanRef = useRef("");
  const pausedRef = useRef(paused);
  const processingRef = useRef(processing);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<QrScannerStatus>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  onCodeRef.current = onCode;
  onRejectedRef.current = onScanRejected;
  pausedRef.current = paused;
  processingRef.current = processing;

  const setScannerStatus = useCallback(
    (next: QrScannerStatus) => {
      setStatus(next);
      onStatusChange?.(next);
    },
    [onStatusChange],
  );

  const handleDecoded = useCallback((decodedText: string) => {
    if (pausedRef.current || processingRef.current) return;
    const code = parseVisitorQrPayload(decodedText);
    if (!code) {
      onRejectedRef.current?.(decodedText);
      setHint("Unrecognized QR — try manual code or upload a clearer photo.");
      return;
    }
    if (code === lastScanRef.current) return;
    lastScanRef.current = code;
    setHint(null);
    onCodeRef.current(code);
    window.setTimeout(() => {
      if (lastScanRef.current === code) lastScanRef.current = "";
    }, 2500);
  }, []);

  useEffect(() => {
    if (!paused) lastScanRef.current = "";
  }, [paused]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    let cancelled = false;

    async function stopScanner() {
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (!scanner) return;
      try {
        await scanner.stop();
      } catch {
        // already stopped
      }
      try {
        scanner.clear();
      } catch {
        // ignore
      }
    }

    async function start() {
      if (startingRef.current) return;
      startingRef.current = true;
      setScannerStatus("starting");
      setErrorMsg(null);
      setHint(null);

      await stopScanner();
      if (cancelled) {
        startingRef.current = false;
        return;
      }

      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (cancelled) {
          startingRef.current = false;
          return;
        }

        const scanner = new Html5Qrcode(elementId, {
          verbose: false,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          useBarCodeDetectorIfSupported: true,
        });
        scannerRef.current = scanner;

        let cameraId: string | { facingMode: string } = { facingMode: "environment" };
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (cameras.length > 0) {
            const back =
              cameras.find((c) => /back|rear|environment/i.test(c.label)) ??
              cameras[cameras.length - 1];
            cameraId = back.id;
          }
        } catch {
          // facingMode fallback
        }

        await scanner.start(
          cameraId,
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const size = Math.min(viewfinderWidth, viewfinderHeight) * 0.7;
              return { width: Math.floor(size), height: Math.floor(size) };
            },
            disableFlip: false,
            aspectRatio: 1,
          },
          (decodedText) => handleDecoded(decodedText),
          () => {},
        );

        if (!cancelled) setScannerStatus("active");
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Could not access camera";
          setErrorMsg(
            message.includes("NotAllowed") || message.includes("Permission")
              ? "Camera blocked — allow permission in browser settings, then tap Retry."
              : message.includes("NotFound") || message.includes("DevicesNotFound")
                ? "No camera detected on this device."
                : message.includes("already") || message.includes("in use")
                  ? "Camera is busy — close other tabs using the camera, then tap Retry."
                  : message,
          );
          setScannerStatus("error");
        }
      } finally {
        startingRef.current = false;
      }
    }

    void start();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, [mounted, elementId, retryKey, handleDecoded, setScannerStatus]);

  const onUpload = async (file: File | undefined) => {
    if (!file || processingRef.current) return;
    setHint(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const uploadId = `${elementId}-upload`;
      let uploadHost = document.getElementById(uploadId);
      if (!uploadHost) {
        uploadHost = document.createElement("div");
        uploadHost.id = uploadId;
        uploadHost.className = "sr-only";
        document.body.appendChild(uploadHost);
      }
      const uploader = new Html5Qrcode(uploadId, { verbose: false });
      const text = await uploader.scanFile(file, false);
      try {
        uploader.clear();
      } catch {
        // ignore
      }
      handleDecoded(text);
    } catch {
      setHint("Could not read image — try a screenshot of the QR or enter the code manually.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const isLive = status === "active" && !processing;

  if (!mounted) {
    return (
      <div className={"relative min-h-[280px] overflow-hidden bg-zinc-950 " + className}>
        <div className="absolute inset-0 grid place-items-center">
          <Loader2 className="h-8 w-8 animate-spin text-gold" />
        </div>
      </div>
    );
  }

  return (
    <div className={"relative min-h-[280px] overflow-hidden bg-zinc-950 " + className}>
      <div
        id={elementId}
        className="absolute inset-0 min-h-[280px] [&_video]:!h-full [&_video]:!w-full [&_video]:!object-cover"
      />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_42%,rgba(0,0,0,0.55)_100%)]" />

      <div className="pointer-events-none absolute inset-0 grid place-items-center p-8">
        <div className="relative aspect-square w-full max-w-[min(100%,280px)]">
          <span className="absolute left-0 top-0 h-10 w-10 rounded-tl-lg border-l-[3px] border-t-[3px] border-gold shadow-[0_0_12px_rgba(217,164,65,0.5)]" />
          <span className="absolute right-0 top-0 h-10 w-10 rounded-tr-lg border-r-[3px] border-t-[3px] border-gold shadow-[0_0_12px_rgba(217,164,65,0.5)]" />
          <span className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-lg border-b-[3px] border-l-[3px] border-gold shadow-[0_0_12px_rgba(217,164,65,0.5)]" />
          <span className="absolute bottom-0 right-0 h-10 w-10 rounded-br-lg border-b-[3px] border-r-[3px] border-gold shadow-[0_0_12px_rgba(217,164,65,0.5)]" />
          {isLive && (
            <div className="scanline absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-gold/90 to-transparent" />
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 to-transparent px-4 pb-8 pt-4">
        <div className="flex items-center gap-2">
          <span
            className={
              "h-2 w-2 rounded-full " +
              (processing
                ? "animate-pulse bg-gold"
                : paused
                  ? "bg-amber-400"
                  : status === "active"
                    ? "animate-pulse bg-success shadow-[0_0_8px_rgba(34,197,94,0.8)]"
                    : status === "error"
                      ? "bg-destructive"
                      : "bg-muted-foreground")
            }
          />
          <span className="text-xs font-medium uppercase tracking-wider text-white/90">
            {processing
              ? "Verifying…"
              : paused
                ? "Hold — result shown"
                : status === "active"
                  ? "Live scan"
                  : status === "starting"
                    ? "Starting…"
                    : status === "error"
                      ? "Camera off"
                      : "Standby"}
          </span>
        </div>
        {isLive && (
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70 backdrop-blur">
            Align QR in frame
          </span>
        )}
      </div>

      {status === "starting" && (
        <div className="absolute inset-0 grid place-items-center bg-black/60 backdrop-blur-sm">
          <div className="text-center">
            <Camera className="mx-auto mb-3 h-10 w-10 animate-pulse text-gold" />
            <p className="text-sm text-white/80">Starting camera…</p>
            <p className="mt-1 text-xs text-white/50">Allow camera access if prompted</p>
          </div>
        </div>
      )}

      {processing && (
        <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-black/70 px-8 py-6 backdrop-blur-md">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
            <p className="text-sm font-medium text-white">Checking invite…</p>
          </div>
        </div>
      )}

      {status === "error" && !processing && (
        <div className="absolute inset-0 grid place-items-center bg-black/85 p-6">
          <div className="max-w-xs text-center">
            <CameraOff className="mx-auto mb-3 h-10 w-10 text-destructive" />
            <p className="text-sm text-white/80">{errorMsg}</p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry camera
            </button>
            <p className="mt-3 text-xs text-white/50">
              Or use manual entry / upload a QR photo below.
            </p>
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-4 pt-12">
        {hint && <p className="text-center text-xs text-amber-200/95">{hint}</p>}
        <div className="flex justify-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void onUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={processing}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-50"
          >
            <ImageUp className="h-4 w-4" />
            Upload photo
          </button>
        </div>
      </div>
    </div>
  );
}
