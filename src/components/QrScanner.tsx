import { useEffect, useId, useRef, useState } from "react";
import { Camera, CameraOff, ImageUp } from "lucide-react";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";

type QrScannerProps = {
  onCode: (code: string) => void;
  onScanRejected?: (raw: string) => void;
  paused?: boolean;
  className?: string;
};

export function QrScanner({ onCode, onScanRejected, paused = false, className = "" }: QrScannerProps) {
  const elementId = useId().replace(/:/g, "");
  const onCodeRef = useRef(onCode);
  const onRejectedRef = useRef(onScanRejected);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const lastScanRef = useRef("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "starting" | "active" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  onCodeRef.current = onCode;
  onRejectedRef.current = onScanRejected;

  const handleDecoded = (decodedText: string) => {
    const code = parseVisitorQrPayload(decodedText);
    if (!code) {
      onRejectedRef.current?.(decodedText);
      setHint("QR not recognized — use gate code below or upload a clearer image.");
      return;
    }
    if (code === lastScanRef.current) return;
    lastScanRef.current = code;
    setHint(null);
    onCodeRef.current(code);
    window.setTimeout(() => {
      if (lastScanRef.current === code) lastScanRef.current = "";
    }, 3000);
  };

  useEffect(() => {
    if (!paused) lastScanRef.current = "";
  }, [paused]);

  useEffect(() => {
    if (typeof window === "undefined" || paused) {
      setStatus("idle");
      return;
    }

    let cancelled = false;

    async function start() {
      setStatus("starting");
      setErrorMsg(null);
      setHint(null);

      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (cancelled) return;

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
              cameras.find((c) => /back|rear|environment/i.test(c.label)) ?? cameras[cameras.length - 1];
            cameraId = back.id;
          }
        } catch {
          // use facingMode fallback
        }

        await scanner.start(
          cameraId,
          {
            fps: 12,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const size = Math.min(viewfinderWidth, viewfinderHeight) * 0.85;
              return { width: Math.floor(size), height: Math.floor(size) };
            },
            disableFlip: false,
          },
          (decodedText) => handleDecoded(decodedText),
          () => {},
        );

        if (!cancelled) setStatus("active");
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Could not access camera";
        setErrorMsg(
          message.includes("NotAllowed") || message.includes("Permission")
            ? "Camera permission denied. Allow camera access, upload a QR image, or enter the code manually."
            : message.includes("NotFound") || message.includes("DevicesNotFound")
              ? "No camera found. Upload a QR image or enter the code manually."
              : message,
        );
        setStatus("error");
      }
    }

    void start();

    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        void scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, [paused, elementId]);

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    setHint(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = scannerRef.current ?? new Html5Qrcode(elementId, { verbose: false });
      const text = await scanner.scanFile(file, false);
      handleDecoded(text);
    } catch {
      setHint("Could not read that image. Try a screenshot of the QR or enter the code manually.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className={"relative overflow-hidden rounded-2xl border border-border bg-black " + className}>
      <div id={elementId} className="min-h-[300px] w-full [&_video]:!h-full [&_video]:!w-full [&_video]:!object-cover" />

      {status === "starting" && (
        <div className="absolute inset-0 grid place-items-center bg-background/80 backdrop-blur-sm">
          <div className="text-center text-sm text-muted-foreground">
            <Camera className="mx-auto mb-2 h-8 w-8 animate-pulse text-gold" />
            Starting camera…
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-background/95 p-6">
          <div className="text-center">
            <CameraOff className="mx-auto mb-3 h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-8">
        {status === "active" && (
          <p className="text-center text-xs text-white/90">Fill the frame with the visitor QR</p>
        )}
        {hint && <p className="text-center text-xs text-amber-200/90">{hint}</p>}
        <div className="flex justify-center">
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
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs text-white backdrop-blur hover:bg-white/25"
          >
            <ImageUp className="h-3.5 w-3.5" />
            Upload QR photo
          </button>
        </div>
      </div>
    </div>
  );
}
